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
import { seeded } from './seed.ts';
import { FENCE, stoopOf } from './stoop.ts';
import { roadAt, streetAxes } from './streetPlan.ts';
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
  'ash-can',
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
/** Pumps and ash cans stand by the building, this far out from its line. */
const BY_WALL: Partial<Record<StreetItem['type'], number>> = {
  'gas-pump': 0.75,
  'ash-can': 0.4,
};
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
  offset: number,
  /** Set for what stands by the building instead: how far out from it. */
  fromWall?: number
) => {
  const options = streets.flatMap(
    ({ name, left, right, normal, width, sidewalk }) => {
      const along = directionOf({ left, right });
      const size = Math.hypot(right[0] - left[0], right[1] - left[1]);
      const from: PlanPoint = [at[0] - left[0], at[1] - left[1]];
      const [across, out] = [dot(from, along), dot(from, normal)];
      if (across < -8 || across > size + 8) return [];
      return [
        {
          curb: sidewalk,
          wanted: fromWall ?? sidewalk + offset,
          side: 'near' as const,
        },
        {
          curb: width - sidewalk,
          wanted:
            fromWall === undefined
              ? width - sidewalk - offset
              : width - fromWall,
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
  // By a corner, a place beside one street can be in the road of the other.
  return (
    options
      .filter((option) => offset > 0 || !roadAt(option.at, streets))
      .toSorted((a, b) => a.miss - b.miss)[0] ?? null
  );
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
      : toCurb(
          at,
          streets,
          isVehicle ? FROM_CURB.vehicle : FROM_CURB.fixed,
          BY_WALL[type]
        );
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

/** A very wide street is lit more closely, along both curbs. */
const WIDE = { width: 40, spacing: 18 };
const LAMP = {
  spacing: 38,
  apart: 24,
  wideApart: 12,
  fromDoor: 1.6,
  nudge: 1.5,
};
/** Nothing on the sidewalk stands closer to a wall than this. */
const CLEAR_OF_WALL = 0.3;
/** How far a moved thing may go to get out of a wall. */
const MOVES = [0.5, 1, 1.5, 2, 2.5];
/** A corner post stands this far inside both curbs. */
const CORNER_IN = 0.9;
/** A lamp this near a corner carries the street names itself. */
const SIGNS_ON_LAMP = 6;
/** The share of house fronts with ash cans out. */
const CAN_SHARE = 0.2;

const apartFrom = (a: PlanPoint, b: PlanPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

const isWithin = ([x, y]: PlanPoint, ring: PlanPoint[]) => {
  let inside = false;
  ring.forEach(([ax, ay], index) => {
    const [bx, by] = ring[(index + 1) % ring.length]!;
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) {
      inside = !inside;
    }
  });
  return inside;
};

/**
 * Moves a thing that stands in a wall or a road, or gives null if there is no
 * room.
 */
const outOfWalls = (
  at: PlanPoint,
  rings: PlanPoint[][],
  streets: SceneStreet[]
): PlanPoint | null => {
  const around: PlanPoint[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const isClear = (spot: PlanPoint) =>
    !roadAt(spot, streets) &&
    !rings.some((ring) =>
      [[0, 0] as PlanPoint, ...around].some(([x, y]) =>
        isWithin(
          [spot[0] + x * CLEAR_OF_WALL, spot[1] + y * CLEAR_OF_WALL],
          ring
        )
      )
    );
  if (isClear(at)) return at;
  for (const far of MOVES) {
    for (const [x, y] of around) {
      const spot: PlanPoint = [at[0] + x * far, at[1] + y * far];
      if (isClear(spot)) return spot;
    }
  }
  return null;
};

/** Street name posts, a mailbox and fire alarm boxes at the block's corners. */
const addCorners = (items: SceneItem[], streets: SceneStreet[]) => {
  let corners = 0;
  for (const street of streets) {
    // The street that ends where this one starts meets it in a corner.
    const other = streets.find(
      (next) => apartFrom(next.right, street.left) < 2.5
    );
    if (!other) continue;
    const { at, along } = streetAxes(street);
    const out = street.sidewalk - CORNER_IN;
    const spot = at(CORNER_IN - other.sidewalk, out);
    const what = `corner: ${street.name} | ${other.name}`;
    const stand = { along, side: 'near' as const, lots: [] };
    const lamp = items.find(
      (item) => item.type === 'lamp' && apartFrom(item.at, spot) < SIGNS_ON_LAMP
    );
    if (lamp) lamp.what = what;
    else items.push({ type: 'street-sign', what, at: spot, ...stand });
    const extra = ['mailbox', 'fire alarm box', null, 'fire alarm box'][
      corners % 4
    ];
    if (extra) {
      items.push({ type: 'other', what: extra, at: at(2.5, out), ...stand });
    }
    corners += 1;
  }
};

/** Ash cans before some of the houses, by the areaway rail. */
const addAshCans = (items: SceneItem[], buildings: SceneBuilding[]) => {
  for (const { fronts, look } of buildings) {
    for (const front of fronts) {
      const { layout } = front.photo ?? front;
      const isShop = layout.groundFloor.some(
        ({ kind }) => kind === 'show-window' || kind === 'garage-door'
      );
      const seed = `cans-${front.id}`;
      if (!front.street || isShop || seeded(seed) > CAN_SHARE) continue;
      const stoop = stoopOf(layout);
      const taken = [
        ...layout.groundFloor
          .filter(({ kind }) => kind.endsWith('door'))
          .map(({ box: [left, , right] }) => [left, right] as const),
        ...(stoop ? [[stoop.left, stoop.right] as const] : []),
      ];
      const width = apartFrom(front.left, front.right);
      const across = [0.6, width - 1, width / 2].find((x) =>
        taken.every(([left, right]) => x + 0.9 < left || x - 0.5 > right)
      );
      if (across === undefined) continue;
      const along = directionOf(front);
      const out = look.fence || stoop ? FENCE.out + 0.35 : 0.4;
      items.push({
        type: 'ash-can',
        what: 'by the areaway',
        at: [0, 1].map(
          (axis) =>
            front.left[axis]! +
            along[axis]! * across +
            front.normal[axis]! * out
        ) as PlanPoint,
        along,
        side: 'near',
        lots: [],
      });
    }
  }
};

/**
 * Fills in street lamps where no photo shows the curb, clear of doors, then
 * the other things that every block had.
 */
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
      const spacing = width > WIDE.width ? WIDE.spacing : LAMP.spacing;
      const first = isFar ? spacing : spacing / 2;
      for (let x = first; x < length - 4; x += spacing) {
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
            Math.hypot(item.at[0] - spot[0], item.at[1] - spot[1]) <
              (width > WIDE.width ? LAMP.wideApart : LAMP.apart)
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
  addCorners(all, streets);
  addAshCans(all, buildings);
  const rings = buildings.flatMap((building) => building.rings);
  return all.flatMap((item) => {
    // Covers and drains lie flat, so a wall does not crowd them.
    if (item.type === 'manhole' || item.type === 'grate') return [item];
    const at = outOfWalls(item.at, rings, streets);
    return at ? [{ ...item, at }] : [];
  });
};
