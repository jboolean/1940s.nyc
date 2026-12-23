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
import { readCorrections, type OpenLot } from './corrections.ts';
import { projectFront, type Quad } from './frontPose.ts';
import { openCornerLot } from './openLot.ts';
import { savedFrontMarks, type Lettering } from './frontMarks.ts';
import { drawFront, wallGrey } from './drawFront.ts';
import { dressMass } from './dressMass.ts';
import {
  blankLayout,
  estimateHeight,
  kitLayout,
  pickBays,
} from './kitLayout.ts';
import {
  clearOfRoads,
  continueStreet,
  inventRow,
  readFacingFootprints,
} from './masses.ts';
import {
  correctEdges,
  normalizeLayout,
  photographedFront,
  readMeasuredFront,
  settledPose,
  type MeasuredFront,
} from './measuredFront.ts';
import { agedColors, pickColors, type FrontColors } from './palette.ts';
import { blockDir, frontImageFile, photosFile, sceneFile } from './paths.ts';
import { planToMap } from './plan.ts';
import type { Photo } from './types.ts';
import {
  drawPhotoRegions,
  facePixelsPerMeter,
  photoFace,
  photoFront,
  pixelsPerMeter,
  type PhotoFront,
  type Projections,
  withRoofLine,
} from './photoFront.ts';
import { rowTones, type HouseInRow } from './rowTone.ts';
import { clearCameras } from './photoCamera.ts';
import { secondFaces, turnsAway } from './secondFace.ts';
import { directionOf, dot, inside, type PlanPoint } from './planMath.ts';
import { isSameSign } from './signText.ts';
import {
  type Look,
  type Scene,
  type SceneBuilding,
  type SceneFront,
  type SceneStreet,
} from './scene.ts';
import {
  addLamps,
  placeItems,
  sightItems,
  toSightings,
  type Sighting,
} from './streetItems.ts';
import { savedDecisions, saveObjects } from './saveObjects.ts';
import { readThings } from './photoThings.ts';
import { RAIL_METERS, stoopOf, type Stoop } from './stoop.ts';
import { tint } from './tint.ts';
import { dressLikeTwins } from './twinFront.ts';
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  type FrontPose,
} from './camera.ts';
import { readGreyPhoto } from './flattenFront.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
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
/** Where a photo has fewer pixels than this for a metre, it is a blur. */
const MIN_PIXELS_PER_METER = 34;
/**
 * A fire escape stands out from the wall, so a slanted view smears it over
 * more of the wall than can be made good.
 */
const MIN_PIXELS_WITH_FIRE_ESCAPE = 60;
/** For a front taken from a neighbour's photo, which is never quite in line. */
const MIN_PIXELS_BORROWED = 40;
/**
 * For a face that was not laid out. Fences, stoops and iron before it are
 * never taken out, so a slanted view of them would stay as smears.
 */
const MIN_PIXELS_UNMEASURED = 50;
/** A photo that shows less of a front than this is not worth its seams. */
const MIN_SEEN = 0.55;
/**
 * The same for a face that was not laid out, as a second street front or a
 * front in a neighbour's photo: nothing is known to fill its holes with.
 */
const MIN_SEEN_UNMEASURED = 0.8;
/** A stoop that a car hides by more than this is drawn. */
const MAX_STOOP_HIDDEN = 0.35;
/** A stoop smaller than this in the photo has nothing to show. */
const MIN_STOOP_GRID = 60;
const FEET_TO_METERS = 0.3048;
const JPEG_QUALITY = 82;

const block = blockFromArgs();
/** Lots to build again; the others are kept as they were built last. */
const only = process.argv.slice(3).map(Number);
const { project, parts, middle } = await readBuildings(block);
const { streets: streetData } = await readJson<{ streets: StreetData[] }>(
  path.join(blockDir(block), 'streets.json')
);

const saveFront = async (
  id: string,
  version: 'photo' | 'stoop',
  grey: Uint8Array,
  regions: Uint8Array,
  width: number,
  height: number
) => {
  const file = frontImageFile(id, version);
  await mkdir(path.dirname(file), { recursive: true });
  await sharp(tint(grey, regions), {
    raw: { width, height, channels: 3 },
  })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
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

/** Lots under one roof take the height of the one that was measured best. */
const sharedHeight = async (block: number, lot: number) => {
  const { sameHeight = [] } = await readCorrections(block);
  const leader = sameHeight.find(({ lots }) => lots.includes(lot))?.lots[0];
  return leader
    ? ((await readMeasuredFront(block, leader))?.height ?? null)
    : null;
};

/** The record settles whether a stoop is the house's own or a neighbour's. */
const readFront = async (building: Building, block: number) => {
  const lot = building.lots[0]!;
  const own = await readMeasuredFront(block, lot);
  const height = await sharedHeight(block, lot);
  const measured =
    own && height
      ? {
          ...own,
          height,
          layout: normalizeLayout(
            own.layout,
            own.layout.wall,
            own.width,
            height
          ),
        }
      : own;
  return measured && correctEdges(withoutForeignStoop(building, measured));
};

const withoutForeignStoop = (
  building: Building,
  measured: MeasuredFront
): MeasuredFront => {
  const { value } = building.record.reading.building.stoop;
  if (!measured.layout.stoop || value !== false) return measured;
  const { stoop, obstacles } = measured.layout;
  return {
    ...measured,
    layout: {
      ...measured.layout,
      stoop: null,
      obstacles: [
        ...obstacles,
        { what: "a neighbour's stoop", box: stoop.box },
      ],
    },
  };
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
  colors: agedColors(colors, wallGrey(reading)),
  lettering,
  material: reading.wallMaterial.value ?? 'brick',
  painted: reading.wallPainted.value ?? false,
  windowHead: reading.windowHead.value ?? 'flat',
  panes: Number(reading.windowPanes.value?.[0]) || 1,
  cornice: reading.cornice.value ?? 'simple',
  shopfront: reading.groundFloor.value === 'storefront',
  fence: hasArea(reading),
});

/** Railings that a photo shows before the houses, in grid units. */
const railingsIn = async (identifier: string) =>
  ((await savedFrontMarks(READER, identifier))?.street?.items ?? [])
    .filter(({ type, side }) => type === 'railing' && side !== 'near')
    .map(({ box }) => box);

/** Everything a photo shows before the houses of any lot, in grid units. */
const IN_THE_WAY = ['car', 'taxi', 'truck', 'bus', 'cart', 'person'];
const obstaclesIn = async (identifier: string) => {
  const marks = await savedFrontMarks(READER, identifier);
  return [
    ...(marks?.obstacles ?? []),
    ...(marks?.street?.items ?? [])
      .filter(({ type }) => IN_THE_WAY.includes(type))
      .map(({ box }) => box),
  ];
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
  if (!front || !shown || !turnsAway(shown))
    return { faces: building.fronts, second: null };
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

/** A filling station: low wings along the party lines, the corner open. */
const drawOpenLot = async (
  building: Building,
  open: OpenLot,
  drawn: SceneBuilding,
  block: number
): Promise<SceneBuilding> => {
  const { record } = building;
  const reading = record.reading.building;
  const key = `${block}-${building.lots[0]!}`;
  const { colors } = pickColors(reading, key);
  const { ring, wings, ends } = openCornerLot(building, open);
  const measured = await readFront(building, block);
  const fronts = await Promise.all(
    wings.map(async (wing, index): Promise<SceneFront> => {
      const id = `${key}-wing-${index}`;
      const signs = index === 0 ? reading.signs.slice(0, 2) : [];
      const layout = blankLayout(wing.width, drawn.height, signs);
      const front = { id, ...wing, layout };
      if (!measured) return { ...front, photo: null };
      const bare = blankLayout(wing.width, drawn.height, []);
      const photo = await drawFaceFromPhoto(
        measured.identifier,
        {
          end: 'right',
          street: null,
          pose: measured.pose,
          corners: open.faces[index]!,
          obstacles: open.obstacles,
        },
        bare,
        reading,
        colors,
        id,
        open.faces[index]
      );
      const { own, drawn: share } = photo;
      return {
        ...front,
        photo: { layout: bare, stoop: null, own, drawn: share },
      };
    })
  );
  const plainEnds = ends.map((end, index): SceneFront => ({
    id: `${key}-end-${index}`,
    ...end,
    layout: blankLayout(end.width, drawn.height, []),
    photo: null,
  }));
  return { ...drawn, rings: [ring], fronts: [...fronts, ...plainEnds] };
};

/** The front's plane may differ this much from its neighbour's. */
const SAME_LINE_METERS = 1;
/** A camera's place is only sure enough this far beside its own front. */
const BORROW_REACH_METERS = 12;

/**
 * The best photo of a front that stands beside it in a neighbour's photo:
 * one photo often shows three houses. The camera is known from the
 * neighbour's front, and both stand in one line.
 */
const neighbourView = async (
  face: Face,
  building: Building,
  neighbours: Building[],
  block: number,
  height: number
) => {
  const along = directionOf(face);
  let best: { identifier: string; pose: FrontPose; pixels: number } | null =
    null;
  for (const other of neighbours) {
    if (other === building) continue;
    const at = photographedFront(other);
    if (!at || at.street !== face.street) continue;
    const from: PlanPoint = [
      face.left[0] - at.left[0],
      face.left[1] - at.left[1],
    ];
    const shift = dot(from, along);
    const gap = Math.max(shift - at.width, -shift - face.width);
    if (
      dot(at.normal, face.normal) < 0.99 ||
      Math.abs(dot(from, face.normal)) > SAME_LINE_METERS ||
      gap + face.width > BORROW_REACH_METERS
    )
      continue;
    const measured = await readFront(other, block);
    if (!measured) continue;
    const own = settledPose(measured);
    const pose = { ...own, across: own.across - shift, height };
    const pixels = await pixelsPerMeter(measured.identifier, pose, face.width);
    if (pixels >= MIN_PIXELS_BORROWED && pixels > (best?.pixels ?? 0))
      best = { identifier: measured.identifier, pose, pixels };
  }
  return best;
};

/** Where an outline comes this far out before its front's line, it has a bay. */
const BAY = { min: 0.3, max: 1.5, step: 0.05 };

/**
 * A front is one flat plane between its two ends. Where the outline has a bay,
 * the body would stand before it as a blank wall, so the front moves out just
 * far enough to cover the bay.
 */
const beforeBays = (face: Face, rings: PlanPoint[][]): Face => {
  const along = directionOf(face);
  const [x, z]: PlanPoint = [-along[1], along[0]];
  const out: PlanPoint = dot([x, z], face.normal) < 0 ? [-x, -z] : [x, z];
  const points = rings.flat().flatMap((point) => {
    const from: PlanPoint = [point[0] - face.left[0], point[1] - face.left[1]];
    const [at, by] = [dot(from, along) / face.width, dot(from, out)];
    return at > -0.02 && at < 1.02 && by > 0 && by < BAY.max
      ? [{ at, by }]
      : [];
  });
  const isInner = ({ at, by }: { at: number; by: number }) =>
    by > BAY.min && at > 0.05 && at < 0.95;
  if (!points.some(isInner)) return face;
  let [left, right] = [Infinity, Infinity];
  for (let a = 0; a <= BAY.max; a += BAY.step) {
    const b = Math.max(
      0,
      ...points
        .filter(({ at }) => at > 0.05)
        .map(({ at, by }) => (by - a * (1 - at)) / at)
    );
    const covers = points.every(({ at, by }) => by <= a + (b - a) * at + 0.01);
    if (covers && a + b < left + right) [left, right] = [a, b];
  }
  const moved = ([px, pz]: PlanPoint, by: number): PlanPoint => [
    px + out[0] * by,
    pz + out[1] * by,
  ];
  return {
    ...face,
    left: moved(face.left, left),
    right: moved(face.right, right),
  };
};

const drawBuilding = async (
  building: Building,
  neighbours: Building[],
  block: number
): Promise<SceneBuilding> => {
  const lot = building.lots[0]!;
  const { record, outline } = building;
  const key = `${block}-${lot}`;
  const row = tones.get(key);
  const reading = { ...record.reading.building, ...row?.wall };
  const { colors, basis } = pickColors(reading, row?.key ?? key);
  const seen = await readFront(building, block);
  // Too coarse a view gives neither a picture nor a height.
  const pixels =
    seen &&
    (await pixelsPerMeter(seen.identifier, settledPose(seen), seen.width));
  const { openLots = [], roofLines = [] } = await readCorrections(block);
  const measured =
    seen && pixels! >= MIN_PIXELS_PER_METER
      ? await withRoofLine(
          seen,
          roofLines.find((roof) => roof.lot === lot)?.drop
        )
      : null;
  // Iron that the record knows nothing of is a neighbour's, and only a strip.
  const hasIron = Boolean(
    measured?.layout.fireEscape && reading.fireEscape.value !== false
  );
  const isSmeared = hasIron && pixels! < MIN_PIXELS_WITH_FIRE_ESCAPE;
  const { faces, second } = facesOf(building, seen, neighbours);
  // A photo may look along one street and straight at the other.
  const besidePixels =
    seen?.second &&
    second &&
    (await facePixelsPerMeter(seen.identifier, seen.second, second.width));
  const beside =
    besidePixels && besidePixels >= MIN_PIXELS_UNMEASURED
      ? { identifier: seen!.identifier, face: seen!.second! }
      : null;
  if (besidePixels)
    console.log(
      `lot ${lot}: ${besidePixels.toFixed()} pixels for a metre of its second face`
    );
  if (seen && !measured) {
    console.log(
      `lot ${lot}: drawn, its photo shows the front too sharply from the side`
    );
  }
  const height =
    (await sharedHeight(block, lot)) ??
    (measured ?? (beside && seen))?.height ??
    (outline.roofHeightFeet
      ? outline.roofHeightFeet * FEET_TO_METERS
      : estimateHeight(reading));
  const heightBasis = outline.roofHeightFeet
    ? 'city building footprints'
    : measured
      ? 'measured on the flattened photo'
      : 'inferred from the number of floors';

  const mainFront = photographedFront(building) ?? building.fronts[0];
  const isOnFront = ({ text }: { text: string }) =>
    !measured ||
    !second ||
    measured.layout.signs.some((sign) => isSameSign(sign.text ?? '', text));
  let mainBays = { count: 1, inferred: true };
  const fronts: SceneFront[] = [];
  // The main front comes first, because the second one is toned after it.
  let mainWall: number | undefined;
  for (const face of faces.toSorted(
    (a, b) => Number(b === mainFront) - Number(a === mainFront)
  )) {
    const id = `${key}-${face.street ? slug(face.street) : 'side-wall'}`;
    const isMain = face === mainFront;
    const bays = pickBays(
      isMain ? reading.bays.value : reading.sideBays.value,
      face.width
    );
    if (isMain) mainBays = bays;
    let minSeen = MIN_SEEN;
    const own = {
      ...reading,
      signs: reading.signs.filter((sign) =>
        isMain ? isOnFront(sign) : face === second && !isOnFront(sign)
      ),
    };
    let plain = face.street
      ? kitLayout(own, face.width, height, bays.count, isMain, id)
      : blankLayout(face.width, height, own.signs);

    let photo: PhotoFront | null = null;
    let photoLayout = plain;
    if (measured && isMain) {
      const layout = {
        ...measured.layout,
        fireEscape: hasIron ? measured.layout.fireEscape : null,
      };
      photoLayout = layout;
      photo = await drawFromPhoto(measured, reading, colors, id, {
        stoops: await stoopsBefore(building, neighbours, block),
        hasArea: hasArea(reading),
        railings:
          reading.groundFloor.value === 'residential'
            ? await railingsIn(measured.identifier)
            : [],
      });
      mainWall = photo.wall;
      // The photo still tells where the windows and doors are.
      const needsDrawing =
        isSmeared ||
        // Without a bare window to copy, little but a shop is left to keep.
        (photo.cleared?.copied === 0 &&
          photo.cleared.fromStock > 0 &&
          reading.groundFloor.value !== 'storefront');
      if (photo.own < MIN_SEEN) plain = layout;
      else if (needsDrawing) {
        // Its marks near the ground are as unsure as the photo is, but the
        // number of window columns is not.
        const { length } = layout.columns;
        if (length > 0)
          plain = kitLayout(own, face.width, height, length, true, id);
        console.log(`${id}: drawn, its fire escape hides too much of the wall`);
        photo = null;
      }
    } else if (beside && face === second) {
      minSeen = MIN_SEEN_UNMEASURED;
      photoLayout = blankLayout(face.width, height, []);
      photo = await drawFaceFromPhoto(
        beside.identifier,
        {
          ...beside.face,
          obstacles: [
            ...beside.face.obstacles,
            ...(await obstaclesIn(beside.identifier)),
          ],
        },
        photoLayout,
        reading,
        colors,
        id,
        undefined,
        mainWall
      );
    } else if (face.street && !(isMain && seen)) {
      const view = await neighbourView(
        face,
        building,
        neighbours,
        block,
        height
      );
      const obstacles = view ? await obstaclesIn(view.identifier) : [];
      if (view && !hasArea(reading)) {
        minSeen = MIN_SEEN_UNMEASURED;
        photoLayout = blankLayout(face.width, height, []);
        photo = await drawFaceFromPhoto(
          view.identifier,
          {
            end: 'left',
            street: face.street,
            pose: view.pose,
            corners: projectFront(view.pose, face.width),
            obstacles,
          },
          photoLayout,
          reading,
          colors,
          id
        );
      }
      if (view && photo) {
        console.log(
          `${id}: taken from a neighbour's photo, ${view.pixels.toFixed()} pixels for a metre`
        );
      }
    }
    if (photo && photo.own < minSeen) {
      console.log(
        `${id}: drawn, its photo shows ${Math.round(photo.own * 100)}% of it`
      );
      photo = null;
    }
    const { left, right } = face.street
      ? beforeBays(face, building.rings)
      : face;
    fronts.push({
      id,
      street: face.street,
      left,
      right,
      normal: face.normal,
      layout: plain,
      photo: photo && {
        layout: photoLayout,
        stoop:
          isMain && measured
            ? await saveStoop(id, measured, photo.curve, colors)
            : null,
        own: photo.own,
        drawn: photo.drawn,
      },
    });
  }
  const drawn: SceneBuilding = {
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
  const open = openLots.find((entry) => entry.lot === lot);
  return open ? drawOpenLot(building, open, drawn, block) : drawn;
};

/**
 * What fills the holes in a photo has no bricks of its own: drawn ones look
 * pasted on, and over a shop they are wrong. The viewer adds the grain.
 */
const plainWall = (reading: Reading['building']): Reading['building'] => ({
  ...reading,
  wallMaterial: { ...reading.wallMaterial, value: 'stucco' },
});

/** A face beside the front, from the front's own photo. */
const drawFaceFromPhoto = async (
  identifier: string,
  face: NonNullable<MeasuredFront['second']>,
  layout: FrontLayout,
  reading: Reading['building'],
  colors: FrontColors,
  id: string,
  quad?: Quad,
  otherWall?: number
) => {
  const backing = await drawFront(layout, plainWall(reading), colors, id, true);
  const photo = await photoFace(
    identifier,
    face,
    backing,
    backing.regions,
    reading,
    quad,
    otherWall
  );
  await saveFront(
    id,
    'photo',
    photo.grey,
    photo.regions,
    backing.width,
    backing.height
  );
  return photo;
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
    plainWall(reading),
    colors,
    id,
    true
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
    projections,
    id
  );
  await saveFront(
    id,
    'photo',
    result.grey,
    result.regions,
    backing.width,
    backing.height
  );
  return result;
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

/** The houses that a photo of their own shows, for comparing neighbours. */
const housesIn = async (buildings: Building[], fromBlock: number) => {
  const houses: HouseInRow[] = [];
  for (const building of buildings) {
    const front = photographedFront(building);
    const measured = front && (await readFront(building, fromBlock));
    if (measured)
      houses.push({
        key: `${fromBlock}-${building.lots[0]!}`,
        building,
        front,
        measured,
      });
  }
  return houses;
};
const tones: Awaited<ReturnType<typeof rowTones>> = new Map();
const findTones = async (buildings: Building[], fromBlock: number) => {
  const houses = await housesIn(buildings, fromBlock);
  const found = await rowTones(houses);
  for (const [key, tone] of found) tones.set(key, tone);
  return houses;
};
/** A house without a good photo looks like its twin next door. */
const dressRow = (houses: HouseInRow[], fromBlock: number) =>
  dressLikeTwins(
    houses.flatMap((house) => {
      const built = scene.buildings.find(
        ({ block: other, lots }) =>
          other === fromBlock && lots[0] === house.building.lots[0]
      );
      return built ? [{ house, scene: built }] : [];
    })
  );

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
  const houses = await findTones(buildings, block);
  for (const building of buildings) {
    scene.buildings.push(await buildOrKeep(building, buildings, block));
  }
  await dressRow(houses, block);
}
const acrossBlocks = streetData.flatMap(({ acrossBlock }) => acrossBlock ?? []);
for (const other of acrossBlocks) {
  const { parts: across } = await readBuildings(other, project);
  for (const { buildings } of across) {
    const houses = await findTones(buildings, other);
    for (const building of buildings) {
      if (building.fronts.length === 0) continue;
      scene.buildings.push(await buildOrKeep(building, buildings, other));
    }
    await dressRow(houses, other);
  }
}

const built = scene.buildings.flatMap(({ rings }) => rings);
const footprints = faced.some(({ facing }) => facing === 'footprints')
  ? await readFacingFootprints(block, project)
  : [];
const real = [...built, ...footprints.map(({ ring }) => ring)];
const plain = clearOfRoads(
  [
    ...faced.flatMap((street) =>
      street.facing === 'footprints'
        ? // Many houses of 1940 are gone, and so are their footprints.
          inventRow(street, 'row', true).filter(
            ({ ring }) => !touchesAny(ring, real)
          )
        : inventRow(street, street.facing)
    ),
    ...footprints,
  ],
  scene.streets
).filter(({ ring }) => !built.some((other) => sharesMiddle(ring, other)));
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
scene.masses = plain.map((mass) =>
  dressMass(mass, solids, examples, scene.streets, lookOf)
);

const sightings: Sighting[] = [];
const cameras = new Map<string, { measured: MeasuredFront; front: Front }>();
const lookFor = async (building: Building, fromBlock: number) => {
  const lot = building.lots[0]!;
  const measured = await readMeasuredFront(fromBlock, lot);
  const front = photographedFront(building);
  if (measured && front) cameras.set(measured.identifier, { measured, front });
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
// Every photo counts, also those of lots that got no front of their own.
const unread: string[] = [];
for (const from of new Set([block, ...acrossBlocks])) {
  for (const { identifier, lot } of await readJson<Photo[]>(photosFile(from))) {
    const items =
      (await readThings(identifier)) ??
      (await savedFrontMarks(READER, identifier))?.street?.items;
    if (!items) {
      unread.push(identifier);
      continue;
    }
    const seen = toSightings(items, { block: from, lot, identifier });
    const camera = cameras.get(identifier);
    sightings.push(
      ...(camera
        ? sightItems(seen, settledPose(camera.measured), camera.front)
        : seen.map((sighting) =>
            sighting.outcome === 'waiting'
              ? { ...sighting, reason: 'the camera of this photo is not known' }
              : sighting
          ))
    );
  }
}
const decisions = await savedDecisions(block, project, scene.streets);
const { items: fromPhotos, seen } = placeItems(
  sightings,
  scene.streets,
  decisions.placed,
  decisions.leftOut
);
scene.items = await saveObjects({
  block,
  blocks: [block, ...acrossBlocks],
  toMap: planToMap(middle),
  sightings,
  seen,
  items: addLamps(fromPhotos, scene.streets, scene.buildings),
  kept: decisions.records,
  streets: scene.streets,
});
if (unread.length)
  console.warn(
    `${unread.length} photos were not read for objects: ${unread.join(', ')}`
  );
console.log(`${clearCameras(scene)} photo cameras moved into the open`);
await writeJson(sceneFile(block), scene);
console.log(
  Object.entries(Object.groupBy(scene.items, ({ type }) => type))
    .map(([type, group]) => `${group!.length} ${type}`)
    .join(', ')
);

/** Two fronts in one place flicker through each other in the viewer. */
const MAX_OVERLAP_METERS = 0.5;
const streetFronts = scene.buildings.flatMap(({ fronts }) =>
  fronts.filter(({ street }) => street)
);
for (const [index, front] of streetFronts.entries()) {
  const along = directionOf(front);
  const from = ([x, z]: PlanPoint): PlanPoint => [
    x - front.left[0],
    z - front.left[1],
  ];
  for (const other of streetFronts.slice(index + 1)) {
    if (
      other.street !== front.street ||
      Math.abs(dot(from(other.left), front.normal)) > 1
    )
      continue;
    const shared =
      Math.min(dot(from(front.right), along), dot(from(other.right), along)) -
      Math.max(0, dot(from(other.left), along));
    if (shared > MAX_OVERLAP_METERS)
      console.warn(
        `CHECK ${front.id} and ${other.id} share ${shared.toFixed(1)} m of street`
      );
  }
}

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
