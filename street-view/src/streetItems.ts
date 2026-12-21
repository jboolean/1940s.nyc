import {
  FOCAL_LENGTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  type FrontPose,
} from './camera.ts';
import type { Front } from './buildings.ts';
import type { StreetItem } from './frontMarks.ts';
import type { PlanPoint } from './planMath.ts';
import { directionOf, dot } from './planMath.ts';
import { streetAxes } from './streetPlan.ts';
import type { SceneBuilding, SceneItem, SceneStreet } from './scene.ts';

/** Things that stay where they are, so several photos can agree on one. */
export const FIXED = [
  'lamp',
  'hydrant',
  'tree',
  'street-sign',
  'police-post',
  'manhole',
  'grate',
  'gas-pump',
] as const;
const VEHICLES = ['car', 'taxi', 'truck', 'bus'] as const;

/** Ground points further off than this are too uncertain to use. */
const MAX_REACH_METERS = 45;
/** Two sightings of one thing can lie this far apart, more with distance. */
const SAME_THING_METERS = 3;
const SAME_THING_SHARE = 0.12;
/** Photos of many days are joined, so the curb would fill up otherwise. */
const MAX_PARKED = 4;
const CURB_SNAP_METERS = 4;
const FROM_CURB = { fixed: -0.45, vehicle: 1.15 };
const FRAME_EDGE = 25;

/** Where a point on the ground lies, from its place in the photo. */
export const groundPoint = (
  pose: FrontPose,
  [x, y]: [number, number]
): { across: number; out: number } | null => {
  // The ground is flat, so three known points give the whole mapping. It is
  // solved step by step instead, which needs no second camera model.
  let [across, out] = [pose.across + Math.tan(pose.yaw) * 8, pose.away - 8];
  const STEPS = 40;
  const NUDGE = 0.01;
  for (let step = 0; step < STEPS; step += 1) {
    const [u, v] = projectToPhoto(pose, [across, 0], out);
    const [ua, va] = projectToPhoto(pose, [across + NUDGE, 0], out);
    const [uo, vo] = projectToPhoto(pose, [across, 0], out + NUDGE);
    const [a, b, c, d] = [
      (ua - u) / NUDGE,
      (uo - u) / NUDGE,
      (va - v) / NUDGE,
      (vo - v) / NUDGE,
    ];
    const determinant = a * d - b * c;
    if (Math.abs(determinant) < 1e-9) return null;
    const LIMIT = 4;
    const limit = (value: number) => Math.max(-LIMIT, Math.min(LIMIT, value));
    across += limit((d * (x - u) - b * (y - v)) / determinant);
    out += limit((a * (y - v) - c * (x - u)) / determinant);
  }
  const [u, v] = projectToPhoto(pose, [across, 0], out);
  const isFound = Math.hypot(u - x, v - y) < 2 && Number.isFinite(across);
  return isFound ? { across, out } : null;
};

export type Sighting = {
  type: StreetItem['type'];
  what: string;
  at: PlanPoint;
  reach: number;
  lot: number;
};

/** Puts the things in one photo on the map, from its solved camera. */
export const sightItems = (
  items: StreetItem[],
  pose: FrontPose,
  front: Pick<Front, 'left' | 'right' | 'normal'>,
  lot: number
): Sighting[] => {
  const along = directionOf(front);
  const horizon = GRID_HEIGHT / 2 + Math.tan(pose.pitch) * FOCAL_LENGTH;
  return items.flatMap(({ type, what, box: [left, , right, bottom] }) => {
    const isCut =
      bottom > GRID_HEIGHT - FRAME_EDGE ||
      right < FRAME_EDGE ||
      left > GRID_WIDTH - FRAME_EDGE;
    if (type === 'board' || isCut || bottom < horizon + 10) return [];
    const ground = groundPoint(pose, [(left + right) / 2, bottom]);
    if (!ground) return [];
    const reach = Math.hypot(
      ground.across - pose.across,
      ground.out - pose.away
    );
    if (reach > MAX_REACH_METERS) return [];
    return [
      {
        type,
        what,
        reach,
        lot,
        at: [0, 1].map(
          (axis) =>
            front.left[axis]! +
            along[axis]! * ground.across +
            front.normal[axis]! * ground.out
        ) as PlanPoint,
      },
    ];
  });
};

const isOneOf = (types: readonly string[], type: string) =>
  types.includes(type);

/** Moves a point to the nearest curb, or gives null if none is near. */
const toCurb = (
  at: PlanPoint,
  streets: SceneStreet[],
  /** How far into the road, from the curb. */
  offset: number
) => {
  const options = streets.flatMap(
    ({ name, left, right, normal, width, sidewalk }) => {
      const along = directionOf({ left, right });
      const size = Math.hypot(right[0] - left[0], right[1] - left[1]);
      const from: PlanPoint = [at[0] - left[0], at[1] - left[1]];
      const [across, out] = [dot(from, along), dot(from, normal)];
      if (across < -8 || across > size + 8) return [];
      return [
        { curb: sidewalk, wanted: sidewalk + offset, side: 'near' as const },
        {
          curb: width - sidewalk,
          wanted: width - sidewalk - offset,
          side: 'far' as const,
        },
      ].map(({ curb, wanted, side }) => ({
        street: name,
        side,
        miss: Math.abs(out - curb),
        along,
        normal,
        at: [0, 1].map(
          (axis) => left[axis]! + along[axis]! * across + normal[axis]! * wanted
        ) as PlanPoint,
      }));
    }
  );
  return options.toSorted((a, b) => a.miss - b.miss)[0] ?? null;
};

/**
 * Joins sightings of the same thing and puts them at the curb. Parked cars
 * were gone the next minute, but they show how full the curb was, so a car is
 * kept where one was seen, one for each place.
 */
export const placeItems = (
  sightings: Sighting[],
  streets: SceneStreet[]
): SceneItem[] => {
  const placed: SceneItem[] = [];
  const parked = new Map<string, number>();
  for (const sighting of sightings.toSorted((a, b) => a.reach - b.reach)) {
    const { type, what, at, reach, lot } = sighting;
    const isVehicle = isOneOf(VEHICLES, type);
    if (!isVehicle && !isOneOf(FIXED, type)) continue;
    const onGround = type === 'manhole' || type === 'grate';
    const curb = onGround
      ? null
      : toCurb(at, streets, isVehicle ? FROM_CURB.vehicle : FROM_CURB.fixed);
    if (!onGround && (!curb || curb.miss > CURB_SNAP_METERS)) continue;
    const spot = curb?.at ?? at;
    const apart = isVehicle
      ? 6.2
      : SAME_THING_METERS + reach * SAME_THING_SHARE;
    const known = placed.find(
      (other) =>
        (isVehicle ? isOneOf(VEHICLES, other.type) : other.type === type) &&
        Math.hypot(other.at[0] - spot[0], other.at[1] - spot[1]) < apart
    );
    if (known) {
      if (!known.lots.includes(lot)) known.lots.push(lot);
      continue;
    }
    if (isVehicle) {
      const row = `${curb!.street} ${curb!.side}`;
      const count = parked.get(row) ?? 0;
      if (count === MAX_PARKED) continue;
      parked.set(row, count + 1);
    }
    placed.push({
      type,
      what,
      at: spot,
      along: curb?.along ?? [1, 0],
      side: curb?.side ?? null,
      lots: [lot],
    });
  }
  return placed;
};

const LAMP = { spacing: 38, apart: 24, fromDoor: 1.6, nudge: 1.5 };

/** Fills in street lamps where no photo shows the curb, clear of doors. */
export const addLamps = (
  items: SceneItem[],
  streets: SceneStreet[],
  buildings: SceneBuilding[]
) => {
  const all = [...items];
  const doors = buildings
    .flatMap(({ fronts }) => fronts)
    .flatMap((front) => {
      const { layout } = front.photo ?? front;
      const along = directionOf(front);
      return layout.groundFloor
        .filter(({ kind }) => kind.endsWith('door'))
        .map(({ box: [left, , right] }) => ({
          half: (right - left) / 2,
          at: [0, 1].map(
            (axis) => front.left[axis]! + (along[axis]! * (left + right)) / 2
          ) as PlanPoint,
        }));
    });
  for (const street of streets) {
    const { length, along, at } = streetAxes(street);
    const { width, sidewalk, name } = street;
    for (const side of ['near', 'far'] as const) {
      const isFar = side === 'far';
      const facesBlock = streets.some(
        (other) =>
          other !== street &&
          other.name === name &&
          dot(other.normal, street.normal) < 0
      );
      if (isFar && facesBlock) continue;
      const out = isFar
        ? width - sidewalk - FROM_CURB.fixed
        : sidewalk + FROM_CURB.fixed;
      const first = isFar ? LAMP.spacing : LAMP.spacing / 2;
      for (let x = first; x < length - 4; x += LAMP.spacing) {
        const isClear = (across: number) =>
          doors.every(
            ({ at: door, half }) =>
              Math.abs(
                dot(
                  [door[0] - at(across, 0)[0], door[1] - at(across, 0)[1]],
                  along
                )
              ) >
                half + LAMP.fromDoor ||
              Math.hypot(
                door[0] - at(across, out)[0],
                door[1] - at(across, out)[1]
              ) >
                sidewalk + 2
          );
        const across = Array.from(
          { length: 8 },
          (_, step) => x + step * LAMP.nudge
        ).find(isClear);
        if (across === undefined) continue;
        const spot = at(across, out);
        const isNear = all.some(
          (item) =>
            item.type === 'lamp' &&
            Math.hypot(item.at[0] - spot[0], item.at[1] - spot[1]) < LAMP.apart
        );
        if (!isNear) {
          all.push({
            type: 'lamp',
            what: 'usual spacing',
            at: spot,
            along,
            side,
            lots: [],
          });
        }
      }
    }
  }
  return all;
};
