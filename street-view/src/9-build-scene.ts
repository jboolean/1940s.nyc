/**
 * Puts one block's streets, ground, buildings and objects into scene.json.
 * A building is its outline, its height, its lots and its address.
 * Usage: node src/9-build-scene.ts <block>
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import {
  readBuildings,
  type Building,
  type Front,
  type StreetSide,
} from './buildings.ts';
import { readCorrections } from './corrections.ts';
import { layGround } from './layGround.ts';
import {
  clearOfRoads,
  continueStreet,
  inventRow,
  readFacingFootprints,
} from './masses.ts';
import { openCornerLot } from './openLot.ts';
import { wallColor, type ColorBasis } from './palette.ts';
import { blockDir, lotsFile, sceneFile } from './paths.ts';
import { readPaving } from './paving.ts';
import { placeObjects } from './placeObjects.ts';
import { directionOf, dot, inside, type PlanPoint } from './planMath.ts';
import type { Scene, SceneBuilding, SceneStreet } from './scene.ts';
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

/** What is already known of a lot, so that a rebuild keeps its model's size. */
type KnownLot = {
  height: number;
  heightBasis: string;
  color: string;
  colorBasis: ColorBasis;
};

const FEET_TO_METERS = 0.3048;
const STOREY_METERS = 3.3;
const SHOP_STOREY_METERS = 4;
const BASEMENT_METERS = 1.5;
const CORNICE_METERS = { none: 0.35, simple: 0.6, bracketed: 1.1 };

const block = blockFromArgs();
const { project, parts } = await readBuildings(block);
const { streets: streetData } = await readJson<{ streets: StreetData[] }>(
  path.join(blockDir(block), 'streets.json')
);
const { openLots = [] } = await readCorrections(block);
const known = existsSync(lotsFile(block))
  ? await readJson<Record<string, KnownLot>>(lotsFile(block))
  : {};

const slug = (street: string) =>
  street.toLowerCase().replace(' street', '').replaceAll(' ', '-');

const estimateHeight = ({
  floors,
  raisedBasement,
  cornice,
  groundFloor,
}: Reading['building']) => {
  const count = Math.max(floors.value ?? 3, 1);
  const shop =
    groundFloor.value === 'residential' ? STOREY_METERS : SHOP_STOREY_METERS;
  return (
    shop +
    (count - 1) * STOREY_METERS +
    (raisedBasement.value ? BASEMENT_METERS : 0) +
    CORNICE_METERS[cornice.value ?? 'simple']
  );
};

const factsOf = (
  { record }: Building,
  heightBasis: string,
  height: number
): SceneBuilding['facts'] => {
  const { building } = record.reading;
  const stated = (confidence: string) =>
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
      basis: stated(building.floors.confidence),
    },
    {
      label: 'Wall',
      value: `${building.wallPainted.value ? 'painted ' : ''}${building.wallMaterial.value ?? 'brick'}`,
      basis: stated(building.wallMaterial.confidence),
    },
    {
      label: 'Cornice',
      value: building.cornice.value ?? 'simple',
      basis: stated(building.cornice.confidence),
    },
    {
      label: 'Ground floor',
      value: building.groundFloor.value ?? 'storefront',
      basis: stated(building.groundFloor.confidence),
    },
    {
      label: 'Fire escape',
      value: yesNo(building.fireEscape.value),
      basis: stated(building.fireEscape.confidence),
    },
    {
      label: 'Stoop',
      value: yesNo(building.stoop.value),
      basis: stated(building.stoop.confidence),
    },
    ...(building.signs.length > 0
      ? [
          {
            label: 'Signs',
            value: building.signs.map(({ text }) => text).join('; '),
            basis: stated('medium'),
          },
        ]
      : []),
  ];
};

/** Where an outline comes this far out before its front's line, it has a bay. */
const BAY = { min: 0.3, max: 1.5, step: 0.05 };

/**
 * A front is one straight line between its two ends. Where the outline has a
 * bay, the line moves out just far enough to cover it.
 */
const beforeBays = (front: Front, rings: PlanPoint[][]): Front => {
  const along = directionOf(front);
  const [x, z]: PlanPoint = [-along[1], along[0]];
  const out: PlanPoint = dot([x, z], front.normal) < 0 ? [-x, -z] : [x, z];
  const points = rings.flat().flatMap((point) => {
    const from: PlanPoint = [
      point[0] - front.left[0],
      point[1] - front.left[1],
    ];
    const [at, by] = [dot(from, along) / front.width, dot(from, out)];
    return at > -0.02 && at < 1.02 && by > 0 && by < BAY.max
      ? [{ at, by }]
      : [];
  });
  const isInner = ({ at, by }: { at: number; by: number }) =>
    by > BAY.min && at > 0.05 && at < 0.95;
  if (!points.some(isInner)) return front;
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
    ...front,
    left: moved(front.left, left),
    right: moved(front.right, right),
  };
};

const toBuilding = (building: Building, fromBlock: number): SceneBuilding => {
  const { record, outline, lots, rings } = building;
  const reading = record.reading.building;
  const key = `${fromBlock}-${lots[0]!}`;
  const before = known[key];
  const footprint = outline.roofHeightFeet
    ? outline.roofHeightFeet * FEET_TO_METERS
    : null;
  const height = before?.height ?? footprint ?? estimateHeight(reading);
  const picked = wallColor(reading, key);
  const open = openLots.find((entry) => entry.lot === lots[0]);
  return {
    block: fromBlock,
    lots,
    address: record.address,
    status: record.status,
    photo: record.sources.photo,
    height,
    rings: open ? [openCornerLot(building, open)] : rings,
    color: before?.color ?? picked.color,
    colorBasis: before?.colorBasis ?? picked.basis,
    facts: factsOf(
      building,
      before?.heightBasis ??
        (footprint
          ? 'city building footprints'
          : 'inferred from the number of floors'),
      height
    ),
    // Nothing stands on the street line of an open lot.
    fronts: open
      ? []
      : building.fronts.map((front) => {
          const { left, right, normal } = beforeBays(front, rings);
          const id = `${key}-${slug(front.street)}`;
          return { id, street: front.street, left, right, normal };
        }),
  };
};

/** What the photos show counts for more than what `streets.json` supposes. */
const MIN_PAVING_PHOTOS = 2;
const paved = await readPaving(block);
for (const [name, { paving, for: yes, against }] of paved)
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
  scene.buildings.push(
    ...buildings.map((building) => toBuilding(building, block))
  );
}
for (const other of streetData.flatMap(
  ({ acrossBlock }) => acrossBlock ?? []
)) {
  const { parts: across } = await readBuildings(other, project);
  scene.buildings.push(
    ...across
      .flatMap(({ buildings }) => buildings)
      .filter(({ fronts }) => fronts.length > 0)
      .map((building) => toBuilding(building, other))
  );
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
scene.masses = plain;

await placeObjects(scene);
await writeJson(sceneFile(block), scene);
console.log(
  Object.entries(Object.groupBy(scene.items, ({ type }) => type))
    .map(([type, group]) => `${group!.length} ${type}`)
    .join(', ')
);
console.log(
  `${scene.buildings.length} buildings, ${scene.masses.length} across the streets`
);
