import type { Building } from './buildings.ts';
import { estimateHeight } from './kitLayout.ts';
import {
  photographedFront,
  readMeasuredFront,
  settledPose,
} from './measuredFront.ts';
import { directionOf, dot, inside, type PlanPoint } from './planMath.ts';
import type { KnownCamera, MapFace } from './wallViews.ts';

const FEET_TO_METERS = 0.3048;
/** A wall shorter than this is a corner of the outline, not a wall. */
const MIN_WALL_METERS = 4;
/** Walls that turn less than this at a corner are one wall. */
const STRAIGHT = Math.cos((8 * Math.PI) / 180);
/** This far from a front's line, a wall belongs to the front. */
const ON_FRONT_METERS = 1.6;
/** A bare wall has to stand this far clear of its neighbour to show. */
const MIN_CLEAR_METERS = 1.5;
/** How far outside a wall its neighbour is looked for. */
const TO_NEIGHBOUR = 0.8;
const SAMPLES = 7;

export type BlockBuilding = { block: number; building: Building };

const slug = (street: string) =>
  street.toLowerCase().replace(' street', '').replaceAll(' ', '-');

export const buildingKey = ({ block, building }: BlockBuilding) =>
  `${block}-${building.lots[0]!}`;

export const frontKey = (of: BlockBuilding, street: string) =>
  `${buildingKey(of)}-${slug(street)}`;

/** A height measured in one photo that is this far off the floors is wrong. */
const MAX_OFF_FLOORS = 1.5;

/** The height of a building before its photo is flattened. */
export const likelyHeight = async ({ block, building }: BlockBuilding) => {
  if (building.outline.roofHeightFeet)
    return building.outline.roofHeightFeet * FEET_TO_METERS;
  const byFloors = estimateHeight(building.record.reading.building);
  const measured = (await readMeasuredFront(block, building.lots[0]!))?.height;
  return measured &&
    Math.max(measured / byFloors, byFloors / measured) < MAX_OFF_FLOORS
    ? measured
    : byFloors;
};

const minus = (a: PlanPoint, b: PlanPoint): PlanPoint => [
  a[0] - b[0],
  a[1] - b[1],
];

/** The straight walls of an outline, each seen from outside. */
const wallsOf = (ring: PlanPoint[]) => {
  const corners = ring.slice(1);
  const area = corners.reduce((sum, [x, z], index) => {
    const [px, pz] = corners.at(index - 1)!;
    return sum + px * z - x * pz;
  }, 0);
  const walls: { from: PlanPoint; to: PlanPoint }[] = [];
  corners.forEach((to, index) => {
    const from = corners.at(index - 1)!;
    if (Math.hypot(...minus(to, from)) < 0.05) return;
    const last = walls.at(-1);
    const way = directionOf({ left: from, right: to });
    if (
      last &&
      dot(directionOf({ left: last.from, right: last.to }), way) > STRAIGHT
    )
      last.to = to;
    else walls.push({ from, to });
  });
  return walls.map(({ from, to }) => {
    // With x east and z south, a positive area runs clockwise as seen from
    // above, so that outside lies on the left of the way.
    const [left, right] = area > 0 ? [to, from] : [from, to];
    const [x, z] = directionOf({ left, right });
    return { left, right, normal: [-z, x] satisfies PlanPoint };
  });
};

export const mapFaces = async (all: BlockBuilding[]) => {
  const heights = new Map<Building, number>();
  const isHeightKnown = ({ outline }: Building) =>
    Boolean(outline.roofHeightFeet);
  for (const one of all) heights.set(one.building, await likelyHeight(one));
  const faces: MapFace[] = [];
  for (const one of all) {
    const { building } = one;
    const height = heights.get(building)!;
    for (const { street, left, right, normal, width } of building.fronts)
      faces.push({
        key: frontKey(one, street),
        building,
        street,
        left,
        right,
        normal,
        width,
        height,
        isHeightKnown: isHeightKnown(building),
        foot: 0,
      });
    let number = 0;
    for (const { left, right, normal } of building.rings.flatMap(wallsOf)) {
      const width = Math.hypot(...minus(right, left));
      if (width < MIN_WALL_METERS) continue;
      const isFront = building.fronts.some(
        (front) =>
          dot(front.normal, normal) > 0.8 &&
          [left, right].every(
            (end) =>
              Math.abs(dot(minus(end, front.left), front.normal)) <
              ON_FRONT_METERS
          )
      );
      if (isFront) continue;
      const beside = Array.from({ length: SAMPLES }, (_, index) => {
        const share = (index + 0.5) / SAMPLES;
        const point: PlanPoint = [
          left[0] + (right[0] - left[0]) * share + normal[0] * TO_NEIGHBOUR,
          left[1] + (right[1] - left[1]) * share + normal[1] * TO_NEIGHBOUR,
        ];
        return Math.max(
          0,
          ...all.map(({ building: other }) =>
            other !== building &&
            other.rings.some((ring) => inside(point, ring))
              ? heights.get(other)!
              : 0
          )
        );
      }).toSorted((a, b) => a - b);
      const foot = beside[1]!;
      if (height - foot < MIN_CLEAR_METERS) continue;
      number += 1;
      faces.push({
        key: `${buildingKey(one)}-wall-${number}`,
        building,
        street: null,
        left,
        right,
        normal,
        width,
        height,
        isHeightKnown: isHeightKnown(building),
        foot,
      });
    }
  }
  return faces;
};

/** Every photo whose own front was measured gives a camera. */
export const knownCameras = async (all: BlockBuilding[]) => {
  const cameras: KnownCamera[] = [];
  for (const one of all) {
    const front = photographedFront(one.building);
    const measured = await readMeasuredFront(one.block, one.building.lots[0]!);
    if (front && measured)
      cameras.push({
        identifier: measured.identifier,
        pose: settledPose(measured),
        front,
        main: frontKey(one, front.street),
        isMeasured: true,
      });
  }
  return cameras;
};
