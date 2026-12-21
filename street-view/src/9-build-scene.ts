import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import {
  readBuildings,
  type Building,
  type Front,
  type StreetSide,
} from './buildings.ts';
import { savedFrontMarks, type Lettering } from './frontMarks.ts';
import { fireEscapeOf } from './fireEscape.ts';
import { drawFront } from './drawFront.ts';
import {
  blankLayout,
  estimateHeight,
  kitLayout,
  pickBays,
} from './kitLayout.ts';
import {
  continueStreet,
  inventRow,
  readFacingFootprints,
  type Mass,
} from './masses.ts';
import {
  photographedFront,
  readMeasuredFront,
  settledPose,
  type MeasuredFront,
} from './measuredFront.ts';
import { pickColors, type FrontColors } from './palette.ts';
import { blockDir, frontImageFile, sceneFile } from './paths.ts';
import {
  drawPhotoRegions,
  photoFace,
  photoFront,
  type PhotoFront,
  type Projections,
} from './photoFront.ts';
import { secondFaces } from './secondFace.ts';
import { directionOf, inside, type PlanPoint } from './planMath.ts';
import { isSameSign } from './signText.ts';
import {
  type Look,
  type Scene,
  type SceneBuilding,
  type SceneFront,
  type SceneMass,
  type SceneStreet,
} from './scene.ts';
import {
  addLamps,
  placeItems,
  sightItems,
  type Sighting,
} from './streetItems.ts';
import { RAIL_METERS, stoopOf, type Stoop } from './stoop.ts';
import { tint } from './tint.ts';
import { GRID_HEIGHT, GRID_WIDTH, projectToPhoto } from './camera.ts';
import { readGreyPhoto } from './flattenFront.ts';
import type { Box } from './frontLayout.ts';
import { seeded } from './seed.ts';
import type { Reading } from './schema.ts';

type StreetData = {
  name: string;
  width: number;
  sidewalk: number;
  paving: SceneStreet['paving'];
  facing: 'row' | 'pier' | 'footprints';
  elevatedRailway?: boolean;
  /** Another street that this stretch meets, where the width changes. */
  beside?: string;
  /** A block whose photographed lots line the other side. */
  acrossBlock?: number;
};

const READER = { model: 'sonnet', effort: 'low' };
/** Seen more sharply from the side than this, a front is drawn instead. */
const MIN_PIXELS_ACROSS = 45;
/** Below this, the wall is from the photo and the windows are drawn. */
const SHARP_PIXELS_ACROSS = 72;
/** A stoop that a car hides by more than this is drawn. */
const MAX_STOOP_HIDDEN = 0.35;
/** A stoop smaller than this in the photo has nothing to show. */
const MIN_STOOP_GRID = 60;
const FEET_TO_METERS = 0.3048;
/** Parts this much brighter than the wall are white paint, not brick. */
const WHITE_PAINT = 1.2;
const JPEG_QUALITY = 82;

const block = blockFromArgs();
/** Lots to build again; the others are kept as they were built last. */
const only = process.argv.slice(3).map(Number);
const { project, parts } = await readBuildings(block);
const { streets: streetData } = await readJson<{ streets: StreetData[] }>(
  path.join(blockDir(block), 'streets.json')
);

const saveFront = async (
  id: string,
  version: 'photo' | 'stoop',
  grey: Uint8Array,
  regions: Uint8Array,
  width: number,
  height: number,
  fadeFrom?: number
) => {
  const file = frontImageFile(id, version);
  await mkdir(path.dirname(file), { recursive: true });
  await sharp(tint(grey, regions, fadeFrom), {
    raw: { width, height, channels: 3 },
  })
    .jpeg({ quality: JPEG_QUALITY })
    .toFile(file);
};

const slug = (street: string) =>
  street.toLowerCase().replace(' street', '').replaceAll(' ', '-');

const cameraOf = (measured: MeasuredFront, front: Front) => {
  const { width } = measured;
  const pose = settledPose(measured);
  const { across, away } = pose;
  const direction: PlanPoint = [
    (front.right[0] - front.left[0]) / width,
    (front.right[1] - front.left[1]) / width,
  ];
  const at = (position: number, out: number): PlanPoint => [
    front.left[0] + direction[0] * position + front.normal[0] * out,
    front.left[1] + direction[1] * position + front.normal[1] * out,
  ];
  const [cosPitch, sinPitch] = [Math.cos(pose.pitch), Math.sin(pose.pitch)];
  const alongFront = Math.sin(pose.yaw) * cosPitch;
  const toFront = Math.cos(pose.yaw) * cosPitch;
  const [x, z] = at(across, away);
  return {
    position: [x, pose.eyeHeight, z] satisfies [number, number, number],
    direction: [
      direction[0] * alongFront - front.normal[0] * toFront,
      sinPitch,
      direction[1] * alongFront - front.normal[1] * toFront,
    ] satisfies [number, number, number],
  };
};

/** Houses here stand behind an iron fence, as nearly every photo shows. */
const hasArea = ({
  groundFloor,
  raisedBasement,
  stoop,
}: Building['record']['reading']['building']) =>
  groundFloor.value === 'residential' &&
  Boolean(raisedBasement.value || stoop.value);

/** The record settles whether a stoop is the house's own or a neighbour's. */
const readFront = async (building: Building, block: number) => {
  const measured = await readMeasuredFront(block, building.lots[0]!);
  const { value } = building.record.reading.building.stoop;
  return measured && value === false
    ? { ...measured, layout: { ...measured.layout, stoop: null } }
    : measured;
};

const NEIGHBOUR_REACH_METERS = 14;

/** The stoops that the photo of a front shows before its wall. */
const stoopsBefore = async (
  building: Building,
  neighbours: Building[],
  block: number
): Promise<Stoop[]> => {
  const front = photographedFront(building);
  if (!front) return [];
  const along = directionOf(front);
  const stoops: Stoop[] = [];
  for (const other of neighbours) {
    const measured = await readFront(other, block);
    const stoop = measured && stoopOf(measured.layout);
    const at = photographedFront(other);
    if (!stoop || at?.street !== front.street) continue;
    const shift =
      (at.left[0] - front.left[0]) * along[0] +
      (at.left[1] - front.left[1]) * along[1];
    if (Math.abs(shift) > NEIGHBOUR_REACH_METERS) continue;
    stoops.push({
      ...stoop,
      left: stoop.left + shift,
      right: stoop.right + shift,
    });
  }
  return stoops;
};

const lookOf = (
  reading: Building['record']['reading']['building'],
  colors: FrontColors,
  lettering: Lettering[] = []
): Look => ({
  colors,
  lettering,
  material: reading.wallMaterial.value ?? 'brick',
  painted: reading.wallPainted.value ?? false,
  windowHead: reading.windowHead.value ?? 'flat',
  panes: Number(reading.windowPanes.value?.[0]) || 1,
  cornice: reading.cornice.value ?? 'simple',
  shopfront: reading.groundFloor.value === 'storefront',
  fence: hasArea(reading),
});

/** How many pixels the photo has for each metre of the front's width. */
const pixelsAcross = async ({
  identifier,
  pose,
  wall,
  width,
}: MeasuredFront) => {
  const [left, top, right, bottom] = wall;
  const middle = pose.height - (top + bottom) / 2;
  const [a, b] = [left, right].map((x) => projectToPhoto(pose, [x, middle]));
  const photo = await readGreyPhoto(identifier);
  return (
    (Math.hypot(b![0] - a![0], b![1] - a![1]) * photo.width) /
    GRID_WIDTH /
    width
  );
};

/** The outside steps cut from the photo, to be laid on the 3D ones. */
const saveStoop = async (
  id: string,
  measured: MeasuredFront,
  curve: Uint8Array,
  colors: FrontColors
) => {
  const stoop = stoopOf(measured.layout);
  if (!stoop) return null;
  const pose = settledPose(measured);
  const points = [stoop.left, stoop.right].flatMap((x) =>
    [0, stoop.out].flatMap((out) =>
      [0, stoop.rise + RAIL_METERS].map((y) =>
        projectToPhoto(pose, [x, y], out)
      )
    )
  );
  const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis]!));
  const crop: Box = [
    Math.max(0, Math.floor(Math.min(...xs!))),
    Math.max(0, Math.floor(Math.min(...ys!))),
    Math.min(GRID_WIDTH, Math.ceil(Math.max(...xs!))),
    Math.min(GRID_HEIGHT, Math.ceil(Math.max(...ys!))),
  ];
  const [left, top, right, bottom] = crop;
  const isHidden = measured.layout.obstacles.some(
    ({ box: [a, b, c, d] }) =>
      a < stoop.right &&
      c > stoop.left &&
      d > measured.height - stoop.rise &&
      (Math.min(c, stoop.right) - Math.max(a, stoop.left)) * (d - b) >
        MAX_STOOP_HIDDEN * (stoop.right - stoop.left) * stoop.rise
  );
  if (
    isHidden ||
    right - left < MIN_STOOP_GRID ||
    bottom - top < MIN_STOOP_GRID
  )
    return null;
  const { data, width, height } = await readGreyPhoto(measured.identifier);
  const scale = width / GRID_WIDTH;
  const { data: grey, info } = await sharp(data, {
    raw: { width, height, channels: 1 },
  })
    .extract({
      left: Math.floor(left * scale),
      top: Math.floor(top * scale),
      width: Math.floor((right - left) * scale),
      height: Math.floor((bottom - top) * scale),
    })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const stone = [1, 3, 5].map((at) =>
    parseInt(colors.stone.slice(at, at + 2), 16)
  );
  const toned = Uint8Array.from(grey, (value) => curve[value]!);
  await saveFront(
    id,
    'stoop',
    toned,
    Uint8Array.from(
      { length: grey.length * 3 },
      (_, index) => stone[index % 3]!
    ),
    info.width,
    info.height
  );
  return { pose, crop };
};

const factsOf = (
  { record }: Building,
  bays: { count: number; inferred: boolean },
  measured: MeasuredFront | null,
  heightBasis: string,
  height: number
): SceneBuilding['facts'] => {
  const { building } = record.reading;
  const known = (confidence: string) =>
    record.status === 'invented'
      ? 'invented'
      : confidence === 'not-visible'
        ? 'invented, not visible in the photo'
        : `read from the photo, ${confidence} confidence`;
  const yesNo = (value: boolean | null) => (value ? 'yes' : 'no');
  return [
    { label: 'Height', value: `${height.toFixed(1)} m`, basis: heightBasis },
    {
      label: 'Floors',
      value: String(building.floors.value ?? 'unknown'),
      basis: known(building.floors.confidence),
    },
    {
      label: 'Window columns',
      value: String(measured?.layout.columns.length ?? bays.count),
      basis: measured
        ? 'measured on the flattened photo'
        : bays.inferred
          ? 'inferred from the width of the front'
          : known(building.bays.confidence),
    },
    {
      label: 'Wall',
      value: `${building.wallPainted.value ? 'painted ' : ''}${building.wallMaterial.value ?? 'brick'}`,
      basis: known(building.wallMaterial.confidence),
    },
    {
      label: 'Cornice',
      value: building.cornice.value ?? 'simple',
      basis: known(building.cornice.confidence),
    },
    {
      label: 'Ground floor',
      value: building.groundFloor.value ?? 'storefront',
      basis: known(building.groundFloor.confidence),
    },
    {
      label: 'Fire escape',
      value: yesNo(building.fireEscape.value),
      basis: known(building.fireEscape.confidence),
    },
    {
      label: 'Stoop',
      value: yesNo(building.stoop.value),
      basis: known(building.stoop.confidence),
    },
    ...(building.signs.length > 0
      ? [
          {
            label: 'Signs',
            value: building.signs.map(({ text }) => text).join('; '),
            basis: known('medium'),
          },
        ]
      : []),
  ];
};

type Face = Pick<Front, 'left' | 'right' | 'normal' | 'width'> & {
  /** Null for a bare side wall. */
  street: string | null;
};

/** The street fronts, and the side wall if the photo shows it. */
const facesOf = (
  building: Building,
  measured: MeasuredFront | null,
  neighbours: Building[]
): { faces: Face[]; second: Face | null } => {
  const front = photographedFront(building);
  const shown = measured?.second;
  if (!front || !shown) return { faces: building.fronts, second: null };
  if (shown.street) {
    const second =
      building.fronts.find(({ street }) => street === shown.street) ?? null;
    return { faces: building.fronts, second };
  }
  const second =
    secondFaces(building, front, neighbours).find(
      ({ end }) => end === shown.end
    ) ?? null;
  return {
    faces: second ? [...building.fronts, second] : building.fronts,
    second,
  };
};

const drawBuilding = async (
  building: Building,
  neighbours: Building[],
  block: number
): Promise<SceneBuilding> => {
  const lot = building.lots[0]!;
  const { record, outline } = building;
  const reading = record.reading.building;
  const key = `${block}-${lot}`;
  const { colors, basis } = pickColors(reading, key);
  const seen = await readFront(building, block);
  const sharpness = seen ? await pixelsAcross(seen) : 0;
  // Too coarse a view gives neither a picture nor a height.
  const measured = sharpness >= MIN_PIXELS_ACROSS ? seen : null;
  if (seen && !measured) {
    console.log(
      `lot ${lot}: drawn, its photo shows the front too sharply from the side`
    );
  }
  const height =
    measured?.height ??
    (outline.roofHeightFeet
      ? outline.roofHeightFeet * FEET_TO_METERS
      : estimateHeight(reading));
  const heightBasis = outline.roofHeightFeet
    ? 'city building footprints'
    : measured
      ? 'measured on the flattened photo'
      : 'inferred from the number of floors';

  const mainFront = photographedFront(building) ?? building.fronts[0];
  const { faces, second } = facesOf(building, measured, neighbours);
  const isOnFront = ({ text }: { text: string }) =>
    !measured ||
    !second ||
    measured.layout.signs.some((sign) => isSameSign(sign.text ?? '', text));
  let mainBays = { count: 1, inferred: true };
  const fronts: SceneFront[] = [];
  for (const face of faces) {
    const id = `${key}-${face.street ? slug(face.street) : 'side-wall'}`;
    const isMain = face === mainFront;
    const bays = pickBays(
      isMain ? reading.bays.value : reading.sideBays.value,
      face.width
    );
    if (isMain) mainBays = bays;
    const own = {
      ...reading,
      signs: reading.signs.filter((sign) =>
        isMain ? isOnFront(sign) : face === second && !isOnFront(sign)
      ),
    };
    const plain = face.street
      ? kitLayout(own, face.width, height, bays.count, isMain)
      : blankLayout(face.width, height, own.signs);

    let photo: PhotoFront | null = null;
    let photoLayout = plain;
    if (measured && isMain) {
      photoLayout = measured.layout;
      photo = await drawFromPhoto(measured, reading, colors, id, {
        stoops: await stoopsBefore(building, neighbours, block),
        hasArea: hasArea(reading),
        fireEscape: fireEscapeOf(measured.layout),
      });
    } else if (measured?.second && face === second) {
      photoLayout = blankLayout(face.width, height, []);
      const kit = await drawFront(plain, own, colors, id);
      const regions = await drawPhotoRegions(
        photoLayout,
        reading,
        colors,
        kit.width,
        kit.height
      );
      photo = await photoFace(
        measured.identifier,
        measured.second,
        kit,
        regions,
        reading
      );
      await saveFront(
        id,
        'photo',
        photo.grey,
        photo.regions,
        kit.width,
        kit.height,
        photo.wallGrey * WHITE_PAINT
      );
    }
    fronts.push({
      id,
      street: face.street,
      left: face.left,
      right: face.right,
      normal: face.normal,
      layout: plain,
      photo: photo && {
        layout: photoLayout,
        isSoft: isMain && sharpness < SHARP_PIXELS_ACROSS,
        stoop:
          isMain && measured
            ? await saveStoop(id, measured, photo.curve, colors)
            : null,
        own: photo.own,
        drawn: photo.drawn,
      },
    });
  }
  return {
    block,
    lots: building.lots,
    address: record.address,
    status: record.status,
    photo: record.sources.photo,
    height,
    rings: building.rings,
    look: lookOf(
      reading,
      colors,
      record.sources.photo
        ? (await savedFrontMarks(READER, record.sources.photo))?.street?.facade
            .lettering
        : []
    ),
    colorBasis: basis,
    facts: factsOf(building, mainBays, measured, heightBasis, height),
    camera: measured && mainFront ? cameraOf(measured, mainFront) : null,
    fronts,
  };
};

const drawFromPhoto = async (
  measured: MeasuredFront,
  reading: Building['record']['reading']['building'],
  colors: FrontColors,
  id: string,
  projections: Projections
) => {
  // Lettering that something hid is left out: it could only be misplaced.
  const signs = measured.layout.signs.map((sign) => ({ ...sign, text: '' }));
  const backing = await drawFront(
    { ...measured.layout, signs },
    reading,
    colors,
    id
  );
  const regions = await drawPhotoRegions(
    measured.layout,
    reading,
    colors,
    backing.width,
    backing.height
  );
  const result = await photoFront(
    measured,
    backing,
    regions,
    reading,
    projections
  );
  await saveFront(
    id,
    'photo',
    result.grey,
    result.regions,
    backing.width,
    backing.height,
    result.wallGrey * WHITE_PAINT
  );
  return result;
};

const MIN_MASS_FRONT_METERS = 4;
const STOREY_METERS = 3.4;

/** Dresses a plain building in the manner of one of the photographed ones. */
const dressMass = (
  { key, ring, height }: Mass,
  others: PlanPoint[][],
  examples: Reading['building'][]
): SceneMass => {
  const example = examples[Math.floor(seeded(key) * examples.length)]!;
  const isShed = height < 2 * STOREY_METERS && ring.length === 5;
  const reading: Reading['building'] = {
    ...example,
    floors: {
      value: Math.max(1, Math.round((height - 1) / STOREY_METERS)),
      confidence: 'low',
    },
    bays: { value: null, confidence: 'not-visible' },
    ...(isShed && { groundFloor: { value: 'garage', confidence: 'low' } }),
    signs: [],
  };
  const { colors } = pickColors(reading, key);
  const fronts = ring.slice(1).flatMap((end, index): SceneFront[] => {
    const start = ring[index]!;
    const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
    const width = Math.hypot(dx, dz);
    if (width < MIN_MASS_FRONT_METERS) return [];
    let normal: PlanPoint = [dz / width, -dx / width];
    const outside = (out: number): PlanPoint => [
      (start[0] + end[0]) / 2 + normal[0] * out,
      (start[1] + end[1]) / 2 + normal[1] * out,
    ];
    if (inside(outside(0.2), ring)) normal = [-normal[0], -normal[1]];
    // Party walls and walls on a yard stay bare.
    if (
      [1, 5, 9].some((out) =>
        others.some((other) => other !== ring && inside(outside(out), other))
      )
    ) {
      return [];
    }
    const startIsLeft = dx * normal[1] - dz * normal[0] > 0;
    return [
      {
        id: `${key}-${index}`,
        street: null,
        left: startIsLeft ? start : end,
        right: startIsLeft ? end : start,
        normal,
        layout: kitLayout(
          reading,
          width,
          height,
          pickBays(null, width).count,
          true
        ),
        photo: null,
      },
    ];
  });
  return { ring, height, look: lookOf(reading, colors), fronts };
};

const toStreet = (
  side: StreetSide,
  /** The other streets around the same part of the block. */
  besides: string[]
): SceneStreet & { facing: StreetData['facing'] } => {
  const named = streetData.filter(({ name }) => name === side.street);
  const data =
    named.find(({ beside }) => beside && besides.includes(beside)) ??
    named.find(({ beside }) => !beside);
  if (!data) throw new Error(`streets.json does not describe ${side.street}`);
  return {
    name: side.street,
    left: side.left,
    right: side.right,
    normal: side.normal,
    width: data.width,
    sidewalk: data.sidewalk,
    paving: data.paving,
    elevatedRailway: data.elevatedRailway ?? false,
    facing: data.facing,
  };
};

/** Whether two outlines are of the same building. */
const sharesMiddle = (ring: PlanPoint[], other: PlanPoint[]) => {
  const middle = [0, 1].map(
    (axis) => ring.reduce((sum, point) => sum + point[axis]!, 0) / ring.length
  );
  return inside(middle, other);
};

/** Neighbours share a wall, so outlines are compared a little smaller. */
const INNER = 0.92;
const shrunk = (ring: PlanPoint[]) => {
  const corners = ring.slice(1);
  const [x, z] = [0, 1].map(
    (axis) =>
      corners.reduce((sum, corner) => sum + corner[axis]!, 0) / corners.length
  );
  return ring.map((corner): PlanPoint => [
    x! + (corner[0] - x!) * INNER,
    z! + (corner[1] - z!) * INNER,
  ]);
};

/** Whether an outline runs into any of the others. */
const touchesAny = (outline: PlanPoint[], others: PlanPoint[][]) => {
  const ring = shrunk(outline);
  const samples = ring.slice(1).flatMap((end, index) => {
    const start = ring[index]!;
    return [0, 0.25, 0.5, 0.75].map((share): PlanPoint => [
      start[0] + (end[0] - start[0]) * share,
      start[1] + (end[1] - start[1]) * share,
    ]);
  });
  return others.some(
    (other) =>
      samples.some((point) => inside(point, other)) ||
      shrunk(other).some((point) => inside(point, ring))
  );
};

const last = only.length > 0 ? await readJson<Scene>(sceneFile(block)) : null;
const buildOrKeep = async (
  building: Building,
  neighbours: Building[],
  fromBlock: number
) => {
  const kept = last?.buildings.find(
    ({ block: other, lots }) =>
      other === fromBlock && lots[0] === building.lots[0]
  );
  return kept && !only.includes(building.lots[0]!)
    ? kept
    : drawBuilding(building, neighbours, fromBlock);
};

const scene: Scene = {
  block,
  parts: [],
  streets: [],
  buildings: [],
  masses: [],
  items: [],
};
const faced: ReturnType<typeof toStreet>[] = [];
for (const { sides, buildings } of parts) {
  const streets = sides.map((side) =>
    toStreet(
      side,
      sides.map(({ street }) => street)
    )
  );
  scene.parts.push(
    streets
      .toSorted(
        (a, b) =>
          Math.atan2(a.normal[1], a.normal[0]) -
          Math.atan2(b.normal[1], b.normal[0])
      )
      .flatMap(({ left, right }) => [right, left])
  );
  scene.streets.push(...streets);
  // A street between two parts of the block faces modelled buildings.
  const isInner = ({ name }: SceneStreet) =>
    parts.every((part) => part.sides.some(({ street }) => street === name)) &&
    parts.length > 1 &&
    parts.some((part) =>
      part.sides.some(
        ({ street, normal }) =>
          street === name &&
          sides.some(
            (side) =>
              side.street === name &&
              side.normal[0] * normal[0] + side.normal[1] * normal[1] < 0
          )
      )
    );
  faced.push(...streets.filter((street) => !isInner(street)));
  for (const building of buildings) {
    scene.buildings.push(await buildOrKeep(building, buildings, block));
  }
}
const acrossBlocks = streetData.flatMap(({ acrossBlock }) => acrossBlock ?? []);
for (const other of acrossBlocks) {
  const { parts: across } = await readBuildings(other, project);
  for (const { buildings } of across) {
    for (const building of buildings) {
      if (building.fronts.length === 0) continue;
      scene.buildings.push(await buildOrKeep(building, buildings, other));
    }
  }
}

const built = scene.buildings.flatMap(({ rings }) => rings);
const plain = [
  ...faced.flatMap((street) =>
    street.facing === 'footprints' ? [] : inventRow(street, street.facing)
  ),
  ...(faced.some(({ facing }) => facing === 'footprints')
    ? await readFacingFootprints(block, project)
    : []),
].filter(({ ring }) => !built.some((other) => sharesMiddle(ring, other)));
const beyond = scene.streets
  .flatMap((street) => continueStreet(street, scene.streets))
  .filter(
    ({ ring }) =>
      !touchesAny(ring, [...built, ...plain.map((mass) => mass.ring)])
  );
plain.push(
  ...beyond.filter(
    ({ ring }, index) =>
      !touchesAny(
        ring,
        beyond.slice(0, index).map((mass) => mass.ring)
      )
  )
);
const solids = [...built, ...plain.map(({ ring }) => ring)];
const examples = parts.flatMap(({ buildings }) =>
  buildings
    .filter(({ record }) => record.status === 'observed')
    .map(({ record }) => record.reading.building)
    .filter(({ groundFloor }) => groundFloor.value !== 'open-lot')
);
scene.masses = plain.map((mass) => dressMass(mass, solids, examples));

const sightings: Sighting[] = [];
const lookFor = async (building: Building, fromBlock: number) => {
  const lot = building.lots[0]!;
  const measured = await readMeasuredFront(fromBlock, lot);
  const front = photographedFront(building);
  const marks =
    measured && (await savedFrontMarks(READER, measured.identifier));
  if (!measured || !front || !marks?.street) return;
  sightings.push(
    ...sightItems(marks.street.items, settledPose(measured), front, lot)
  );
};
for (const { buildings } of parts) {
  for (const building of buildings) await lookFor(building, block);
}
for (const other of acrossBlocks) {
  const { parts: across } = await readBuildings(other, project);
  for (const building of across.flatMap(({ buildings }) => buildings)) {
    await lookFor(building, other);
  }
}
scene.items = addLamps(
  placeItems(sightings, scene.streets),
  scene.streets,
  scene.buildings
);
await writeJson(sceneFile(block), scene);
console.log(
  Object.entries(Object.groupBy(scene.items, ({ type }) => type))
    .map(([type, group]) => `${group.length} ${type}`)
    .join(', ')
);

const withPhoto = scene.buildings.flatMap(({ lots, fronts }) =>
  fronts.flatMap(({ photo }) => (photo ? [{ lot: lots[0]!, ...photo }] : []))
);
for (const { lot, own, drawn } of withPhoto) {
  const percent = (share: number) => `${Math.round(share * 100)}%`;
  console.log(`lot ${lot}: ${percent(own)} own photo, ${percent(drawn)} drawn`);
}
console.log(
  `${scene.buildings.length} buildings, ${withPhoto.length} with a photo front, ${scene.masses.length} plain ones across the streets`
);
// OpenCV keeps the process alive.
process.exit();
