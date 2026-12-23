import { execFile } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import {
  readBuildings,
  type Building,
  type Front,
  type StreetSide,
} from './buildings.ts';
import { readCorrections, type OpenLot } from './corrections.ts';
import { type Quad } from './frontPose.ts';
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
import { blockDir, drawnFile, frontImageFile, sceneFile } from './paths.ts';
import {
  drawPhotoRegions,
  finishFace,
  photoFace,
  photoFront,
  readLayer,
  pixelsPerMeter,
  type PhotoFront,
  type Projections,
  withRoofLine,
} from './photoFront.ts';
import { layGround } from './layGround.ts';
import { rowTones, type HouseInRow } from './rowTone.ts';
import { clearCameras } from './photoCamera.ts';
import {
  readFaces,
  worthOf,
  type FaceRecord,
  type FaceView,
} from './faceViews.ts';
import { hangSign } from './hangingSigns.ts';
import { align, MIN_ALIKE } from './alignLayers.ts';
import { carryOn, mendLayer } from './mendLayer.ts';
import { readWalls } from './wallReading.ts';
import {
  crownOf,
  fillFrom,
  freeMask,
  layerOf,
  roofIn,
  type Fit,
  type Layer,
} from './wallLayers.ts';
import { directionOf, dot, inside, type PlanPoint } from './planMath.ts';
import {
  type Look,
  type Scene,
  type SceneBuilding,
  type SceneFront,
  type SceneSign,
  type SceneStreet,
} from './scene.ts';
import { placeObjects } from './placeObjects.ts';
import { RAIL_METERS, stoopOf, type Stoop } from './stoop.ts';
import { tint } from './tint.ts';
import { dressLikeTwins } from './twinFront.ts';
import { GRID_HEIGHT, GRID_WIDTH, projectToPhoto } from './camera.ts';
import {
  flattenFront,
  PIXELS_PER_METER,
  readGreyPhoto,
  warp,
} from './flattenFront.ts';
import { readPaving } from './paving.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import type { Reading } from './schema.ts';

type StreetData = {
  name: string;
  width: number;
  sidewalk: number;
  paving: SceneStreet['paving'];
  /** What lines the other side; nothing on an open square. */
  facing: 'row' | 'pier' | 'footprints' | 'open';
  elevatedRailway?: boolean;
  /** Another street that this stretch meets, where the width changes. */
  beside?: string;
  /** A block whose photographed lots line the other side. */
  acrossBlock?: number;
};

const READER = { model: 'sonnet', effort: 'low' };
/**
 * Below these, a view adds nothing to a face: no pixel shows, or hardly any of
 * the wall. Every better one is used, however coarse. A face is drawn only if
 * no photo shows it, or if in the best one (pixels a metre) windows run into
 * streaks.
 */
const LEAST = {
  best: 16,
  pixels: 9,
  share: 0.12,
  bareShare: 0.3,
  bareShown: 0.4,
};
/** A front laid out in its own photo is kept, unless another is so much better. */
const MUCH_BETTER = 2.2;
/** More views than this of one face only add seams. */
const MOST_VIEWS = 4;
/**
 * A fire escape stands out from the wall, so a slanted view smears it over
 * more of the wall than can be made good. It then stays in the photo.
 */
const MIN_PIXELS_WITH_FIRE_ESCAPE = 60;
/** A stoop that a car hides by more than this is drawn. */
const MAX_STOOP_HIDDEN = 0.35;
/** A stoop smaller than this in the photo has nothing to show. */
const MIN_STOOP_GRID = 60;
const FEET_TO_METERS = 0.3048;
const JPEG_QUALITY = 82;

const block = blockFromArgs();
/** Lots to build again; the others are kept as they were built last. */
/** Which share of the houses a helper draws; null for the program itself. */
const share = process.env.STREET_VIEW_SHARE
  ? Number(process.env.STREET_VIEW_SHARE)
  : null;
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
  id: string;
  /** Null for a bare side wall. */
  street: string | null;
  /** What step 8b knows of it. */
  record: FaceRecord | null;
  /** The photos that show it, the best one first. */
  views: FaceView[];
};

const faceRecords = new Map(
  (await readFaces(block)).map((face) => [face.key, face])
);
if (faceRecords.size === 0)
  throw new Error(`Run step 8b first: node src/8b-find-walls.ts ${block}`);

const isClear = (record: FaceRecord | undefined) =>
  record?.views.some(({ pixels }) => pixels >= LEAST.best) ?? false;

const usefulViews = (record: FaceRecord | undefined) =>
  (isClear(record) ? record!.views : [])
    .filter(
      ({ pixels, share }) =>
        pixels >= LEAST.pixels &&
        share >= (record!.street ? LEAST.share : LEAST.bareShare)
    )
    .toSorted((a, b) => worthOf(b) - worthOf(a))
    .slice(0, MOST_VIEWS);

/** The street fronts, and every bare wall that a photo shows. */
const facesOf = (building: Building, key: string): Face[] => [
  ...building.fronts.map((front) => {
    const id = `${key}-${slug(front.street)}`;
    const record = faceRecords.get(id);
    return { ...front, id, record: record ?? null, views: usefulViews(record) };
  }),
  ...[...faceRecords.values()].flatMap((record): Face[] => {
    const views = usefulViews(record);
    return !record.street &&
      record.key.startsWith(`${key}-wall-`) &&
      views.length > 0
      ? [{ ...record, id: record.key, street: null, record, views }]
      : [];
  }),
];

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

/**
 * The front as step 8 measured it is used only if step 8b, which looks at all
 * the walls of the photo, finds the same wall at the same place.
 */
const SAME_PLACE = { grid: 45, height: 0.15 };
const agrees = (measured: MeasuredFront, face: Face) => {
  const view = face.record?.views.find(
    ({ identifier }) => identifier === measured.identifier
  );
  if (!view || !face.record) return false;
  const [own, found] = [settledPose(measured), view.pose].map((pose) =>
    [0, face.width].map((x) => projectToPhoto(pose, [x, measured.height / 2]))
  );
  const gaps = own!.map(([x, y], end) =>
    Math.hypot(x - found![end]![0], y - found![end]![1])
  );
  return (
    Math.max(...gaps) < SAME_PLACE.grid &&
    (!face.record.isHeightMeasured ||
      Math.abs(measured.height / face.record.height - 1) < SAME_PLACE.height)
  );
};

/** What the number of floors says counts as much as one middling photo. */
const FLOORS_WEIGHT = 14;
/** Photos of a wall further off than this from the floors are mistaken. */
const MAX_OFF_FLOORS = 1.75;

/** The height that most of the photos of a building agree on. */
const heightIn = (faces: Face[], reading: Reading['building']) => {
  const byFloors = estimateHeight(reading);
  const votes = faces
    .filter(({ street }) => street)
    .flatMap((face) =>
      face.views.flatMap((view) => {
        const roof = roofIn(view, face.width);
        const off = roof ? Math.max(roof / byFloors, byFloors / roof) : 9;
        return roof && off < MAX_OFF_FLOORS
          ? [{ roof, weight: worthOf(view) }]
          : [];
      })
    );
  if (votes.length === 0) return null;
  votes.push({ roof: byFloors, weight: FLOORS_WEIGHT });
  votes.sort((a, b) => a.roof - b.roof);
  const whole = votes.reduce((sum, { weight }) => sum + weight, 0);
  let sum = 0;
  return votes.find(({ weight }) => (sum += weight) >= whole / 2)!.roof;
};

const sizeOf = (width: number, height: number): [number, number] => [
  Math.round(width * PIXELS_PER_METER),
  Math.round(height * PIXELS_PER_METER),
];

/** Makes room above a front for what stands up from its roof line. */
const raisedTop = (measured: MeasuredFront, by: number): MeasuredFront => {
  const { wall, height, layout } = measured;
  const down = (wall[3] - wall[1]) / height;
  const at = (y: number) => y + by;
  const box = ([a, b, c, d]: Box): Box => [a, at(b), c, at(d)];
  const span = ([a, b]: [number, number]): [number, number] => [at(a), at(b)];
  return {
    ...measured,
    height: height + by,
    wall: [wall[0], wall[1] - by * down, wall[2], wall[3]],
    layout: {
      ...layout,
      wall: [0, 0, layout.wall[2], height + by],
      rows: layout.rows.map(span),
      cornice: null,
      groundFloor: layout.groundFloor.map((part) => ({
        ...part,
        box: box(part.box),
      })),
      signs: layout.signs.map((sign) => ({ ...sign, box: box(sign.box) })),
      fireEscape: layout.fireEscape && {
        box: box(layout.fireEscape.box),
        platforms: layout.fireEscape.platforms.map(at),
      },
      stoop: layout.stoop && { box: box(layout.stoop.box) },
      obstacles: layout.obstacles.map((one) => ({ ...one, box: box(one.box) })),
    },
  };
};

/** Pictures of the signs that hang out before a face, from its best photo. */
const saveSigns = async (
  id: string,
  [view]: FaceView[],
  face: Face,
  height: number,
  curve: Uint8Array,
  colors: FrontColors
): Promise<SceneSign[]> => {
  const reading = view && (await readWalls(view.identifier));
  if (!reading) return [];
  const photo = await readGreyPhoto(view.identifier);
  const signs: SceneSign[] = [];
  const paint = [1, 3, 5].map((at) =>
    parseInt(colors.sign.slice(at, at + 2), 16)
  );
  for (const thing of reading.attached) {
    if (
      thing.wall !== view.wall ||
      thing.facing !== 'along' ||
      !/sign/.test(thing.type)
    )
      continue;
    const sign = hangSign(thing, view.pose, face.width);
    if (!sign || sign.bottom > height) continue;
    const { corners, x, from, to, bottom, top, outline } = sign;
    const [width, tall] = [sign.to - sign.from, sign.top - sign.bottom].map(
      (meters) => Math.max(8, Math.round(meters * PIXELS_PER_METER))
    );
    const { data } = warp(photo, corners, width!, tall!);
    const name = `${id}-sign-${signs.length + 1}`;
    await saveFront(
      name,
      'photo',
      data.map((value) => curve[value]!),
      Uint8Array.from({ length: data.length * 3 }, (_, at) => paint[at % 3]!),
      width!,
      tall!
    );
    signs.push({ id: name, x, from, to, bottom, top, outline });
  }
  return signs;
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
  const {
    openLots = [],
    roofLines = [],
    floors: countedFloors = [],
  } = await readCorrections(block);
  const faces = facesOf(building, key);
  const mainStreet = photographedFront(building)?.street;
  const main =
    faces.find(({ street }) => street && street === mainStreet) ??
    faces.find(({ street }) => street);
  const ownPixels =
    seen &&
    (await pixelsPerMeter(seen.identifier, settledPose(seen), seen.width));
  const isTrusted = Boolean(
    seen &&
    main &&
    agrees(seen, main) &&
    !main.views.some(
      (view) => view.pixels * view.share > ownPixels! * MUCH_BETTER
    )
  );
  const measured = isTrusted
    ? await withRoofLine(
        seen!,
        roofLines.find((roof) => roof.lot === lot)?.drop
      )
    : null;
  if (seen && !measured)
    console.log(`lot ${lot}: put together from all its photos`);
  const counted = countedFloors.some((entry) => entry.lot === lot);
  const seenHeight = counted
    ? estimateHeight(reading)
    : heightIn(faces, reading);
  const height =
    (await sharedHeight(block, lot)) ??
    measured?.height ??
    (outline.roofHeightFeet
      ? outline.roofHeightFeet * FEET_TO_METERS
      : seenHeight) ??
    estimateHeight(reading);
  const heightBasis = outline.roofHeightFeet
    ? 'city building footprints'
    : measured || seenHeight
      ? 'measured in the photos'
      : 'inferred from the number of floors';

  let mainBays = { count: 1, inferred: true };
  const fronts: SceneFront[] = [];
  // The main front comes first, because the others are toned after it.
  let mainWall: number | undefined;
  for (const face of faces.toSorted(
    (a, b) => Number(b === main) - Number(a === main)
  )) {
    const { id, views } = face;
    const isMain = face === main;
    const bays = pickBays(
      isMain ? reading.bays.value : reading.sideBays.value,
      face.width
    );
    if (isMain) mainBays = bays;
    // Nothing shows what a drawn front was lettered with, so it has no signs.
    const silent = { ...reading, signs: [] };
    let plain = face.street
      ? kitLayout(silent, face.width, height, bays.count, isMain, id)
      : blankLayout(face.width, height, []);
    const crown = await crownOf(
      views,
      face.width,
      height,
      Boolean(face.street)
    );
    const top = Math.max(height, ...(crown ?? []).map(([, y]) => y));

    let photo: PhotoFront | null = null;
    let photoLayout = plain;
    let stoop: Awaited<ReturnType<typeof saveStoop>> = null;
    if (measured && isMain) {
      // Iron that the record knows nothing of is a neighbour's, and only a
      // strip. Iron seen from the side stays in the photo.
      const isClear =
        reading.fireEscape.value !== false &&
        ownPixels! >= MIN_PIXELS_WITH_FIRE_ESCAPE;
      const raised = crown ? raisedTop(measured, top - height) : measured;
      const layout = {
        ...raised.layout,
        fireEscape: isClear ? raised.layout.fireEscape : null,
      };
      photoLayout = layout;
      const own = views.filter(
        ({ identifier }) => identifier !== measured.identifier
      );
      photo = await drawFromPhoto(
        { ...raised, layout },
        reading,
        colors,
        id,
        {
          stoops: await stoopsBefore(building, neighbours, block),
          hasArea: hasArea(reading),
          railings:
            reading.groundFloor.value === 'residential'
              ? await railingsIn(measured.identifier)
              : [],
        },
        await layersOf(
          own,
          face,
          height,
          top,
          await readLayer(raised, ...sizeOf(face.width, top))
        )
      );
      const { length } = layout.columns;
      plain =
        length > 0
          ? kitLayout(silent, face.width, height, length, true, id)
          : plain;
      stoop = await saveStoop(id, measured, photo.curve, colors);
    } else if (views.length > 0) {
      photoLayout = blankLayout(face.width, top, []);
      photo = await drawFromViews(
        await layersOf(views, face, height, top, null),
        photoLayout,
        reading,
        colors,
        id,
        !face.street && (await isLettered(views)),
        mainWall,
        face.street ? movedDown(plain, top - height) : undefined
      );
    }
    if (isMain) mainWall = photo?.wall;
    if (!photo) console.log(`${id}: drawn, no photo shows it`);
    const { left, right } = face.street
      ? beforeBays(face, building.rings)
      : face;
    const from = [
      ...new Set([
        ...(measured && isMain ? [measured.identifier] : []),
        ...views.map(({ identifier }) => identifier),
      ]),
    ];
    const shown =
      (measured &&
        isMain &&
        views.find(({ identifier }) => identifier === measured.identifier)) ||
      views[0];
    fronts.push({
      id,
      street: face.street,
      left,
      right,
      normal: face.normal,
      layout: plain,
      photo: photo && {
        layout: photoLayout,
        stoop,
        own: photo.own,
        drawn: photo.drawn,
        crown,
        from,
      },
      hanging:
        photo && shown
          ? await saveSigns(id, [shown], face, height, photo.curve, colors)
          : [],
    });
  }
  const mainFront = photographedFront(building);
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

const isLettered = async (views: FaceView[]) => {
  for (const { identifier, wall } of views) {
    const reading = await readWalls(identifier);
    if (reading?.walls.find(({ id }) => id === wall)?.lettering) return true;
  }
  return false;
};

/** The walls that step 8b gave to some face. */
const taken = new Set(
  [...faceRecords.values()].flatMap(({ views }) =>
    views.map(({ identifier, wall }) => `${identifier} ${wall}`)
  )
);

/**
 * Lays more photos of a face over the first one, if there is one. A photo that
 * shows the wall elsewhere is moved onto the first; one that shows something
 * else there is left out.
 */
const layersOf = async (
  views: FaceView[],
  face: Face,
  height: number,
  top: number,
  first: Layer | null
): Promise<Layer[]> => {
  const [width, tall] = [face.width, top].map((meters) =>
    Math.round(meters * PIXELS_PER_METER)
  );
  const flatten = (view: FaceView, fit?: Fit) =>
    layerOf(view, face, height, top, taken, fit);
  let base = first;
  const layers: Layer[] = [];
  const isEmpty = ({ usable }: Layer) =>
    !face.street &&
    usable.reduce((sum, value) => sum + (value === 255 ? 1 : 0), 0) <
      usable.length * LEAST.bareShown;
  let shown = views;
  if (!base) {
    const [best, second] = views;
    base = best ? await flatten(best) : null;
    if (!base || isEmpty(base)) return [];
    shown = views.slice(1);
    // A photo that cuts off the roof cannot tell how high the wall is.
    if (best!.cut.includes('top') && second && !second.cut.includes('top')) {
      const other = await flatten(second);
      const fit = other && (await align(other, base, width!, tall!));
      if (fit && fit.alike > MIN_ALIKE) base = (await flatten(best!, fit))!;
      else if (other && second.share > 0.5) {
        base = other;
        shown = views.filter((view) => view !== second);
      }
    }
    layers.push(base);
  }
  for (const view of shown) {
    const other = await flatten(view);
    if (!other) continue;
    const fit = await align(base, other, width!, tall!);
    if (fit && fit.alike < MIN_ALIKE) {
      console.log(
        `${face.id}: ${view.identifier} is left out, ${fit.alike.toFixed(2)} alike`
      );
      continue;
    }
    const moved = fit ? await flatten(view, fit) : other;
    if (moved) layers.push(moved);
  }
  return layers;
};

/** These the wall mends best itself, in the light of its own photo. */
const SMALL_HOLES = { rounds: 1, maxOff: 20, maxSquareMeters: 7 };

/** Even a poor likeness is better than a blank. */
const LAST_HOLES = { rounds: 2, maxOff: 58, maxSquareMeters: 25 };

/** The same windows, on a picture that starts so much higher. */
const movedDown = ({ rows, columns }: FrontLayout, by: number) => ({
  columns,
  rows: rows.map(([top, bottom]): [number, number] => [top + by, bottom + by]),
});

/** A face put together from every photo that shows it, the best one first. */
const drawFromViews = async (
  [own, ...others]: Layer[],
  layout: FrontLayout,
  reading: Reading['building'],
  colors: FrontColors,
  id: string,
  /** A painted wall, whose words must not appear twice. */
  isLettered: boolean,
  otherWall?: number,
  storeys?: Pick<FrontLayout, 'rows' | 'columns'>
) => {
  if (!own) return null;
  const backing = await drawFront(layout, plainWall(reading), colors, id, true);
  const { width, height } = backing;
  if (!isLettered) await mendLayer(own, width, height, SMALL_HOLES);
  for (const other of others) await fillFrom(own, other, width, height);
  if (!isLettered) {
    await carryOn(own, width, height);
    await mendLayer(own, width, height);
    await mendLayer(own, width, height, LAST_HOLES);
  }
  const photo = await finishFace(
    own,
    backing,
    backing.regions,
    reading,
    otherWall,
    storeys
  );
  await saveFront(id, 'photo', photo.grey, photo.regions, width, height);
  return photo;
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
  projections: Projections,
  others: Layer[]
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
  const mask = await freeMask(measured.identifier);
  const free =
    mask &&
    flattenFront(
      mask,
      measured.pose,
      measured.wall,
      backing.width,
      backing.height
    ).data.map((value) => (value > 200 ? 255 : 0));
  const result = await photoFront(
    // True outlines take the place of the loose boxes.
    free
      ? { ...measured, layout: { ...measured.layout, obstacles: [] } }
      : measured,
    backing,
    regions,
    reading,
    projections,
    id,
    free,
    others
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

/** What the photos show counts for more than what `streets.json` supposes. */
const MIN_PAVING_PHOTOS = 2;
const paved = await readPaving(block);
for (const [name, { paving, for: yes, against }] of paved)
  if (share === null)
    console.log(`${name}: ${paving} in ${yes} photos, not in ${against}`);
const pavingOf = ({ name, paving }: StreetData) => {
  const seen = paved.get(name);
  return seen && seen.for >= MIN_PAVING_PHOTOS ? seen.paving : paving;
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
    paving: pavingOf(data),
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

/**
 * Drawing the houses is nearly all the work, and no house needs another one.
 * So helpers, which are this same program, each draw a share of them first.
 */
const HELPERS = Math.min(4, availableParallelism());
const drawnBefore = new Map<string, SceneBuilding>();
const own: Record<string, SceneBuilding> = {};
if (share === null && only.length === 0) {
  const shares = Array.from({ length: HELPERS }, (_, index) => index);
  await Promise.all(
    shares.map((index) =>
      promisify(execFile)(
        process.execPath,
        [import.meta.filename, String(block)],
        { env: { ...process.env, STREET_VIEW_SHARE: String(index) } }
      ).then(({ stdout }) => process.stdout.write(stdout))
    )
  );
  for (const index of shares) {
    const drawn = await readJson<Record<string, SceneBuilding>>(
      drawnFile(block, index)
    );
    Object.entries(drawn).forEach((entry) => drawnBefore.set(...entry));
    await rm(drawnFile(block, index));
  }
}
let turn = 0;

const last = only.length > 0 ? await readJson<Scene>(sceneFile(block)) : null;
const buildOrKeep = async (
  building: Building,
  neighbours: Building[],
  fromBlock: number
) => {
  const key = `${fromBlock}-${building.lots[0]!}`;
  if (share !== null) {
    turn += 1;
    if (turn % HELPERS === share)
      own[key] = await drawBuilding(building, neighbours, fromBlock);
    return null;
  }
  const before = drawnBefore.get(key);
  if (before) return before;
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
  ground: await layGround(block),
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
    const drawn = await buildOrKeep(building, buildings, block);
    if (drawn) scene.buildings.push(drawn);
  }
  if (share === null) await dressRow(houses, block);
}
const acrossBlocks = streetData.flatMap(({ acrossBlock }) => acrossBlock ?? []);
for (const other of acrossBlocks) {
  const { parts: across } = await readBuildings(other, project);
  for (const { buildings } of across) {
    const houses = await findTones(buildings, other);
    for (const building of buildings) {
      if (building.fronts.length === 0) continue;
      const drawn = await buildOrKeep(building, buildings, other);
      if (drawn) scene.buildings.push(drawn);
    }
    if (share === null) await dressRow(houses, other);
  }
}

if (share !== null) {
  await mkdir(path.dirname(drawnFile(block, share)), { recursive: true });
  await writeJson(drawnFile(block, share), own);
  process.exit();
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
        : street.facing === 'open'
          ? []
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

await placeObjects(scene);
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
