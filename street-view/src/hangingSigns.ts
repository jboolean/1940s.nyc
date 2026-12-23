import {
  FOCAL_LENGTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  toCamera,
  type FrontPose,
  type Point,
} from './camera.ts';
import type { Quad } from './frontPose.ts';
import type { Attached } from './wallReading.ts';

/** A sign that hangs at a right angle to its wall, in the wall's metres. */
export type HangingSign = {
  /** Where along the wall it hangs. */
  x: number;
  /** From its edge at the wall to its far edge. */
  from: number;
  to: number;
  bottom: number;
  top: number;
  /** Its silhouette: metres out from the wall, and up. */
  outline: Point[];
  /** Whether the wall is at the left of the picture of it. */
  isWallLeft: boolean;
  /** The corners of the picture in the photo, clockwise from the top left. */
  corners: Quad;
};

/** Signs hung on brackets, this far off the wall. */
const BRACKET = 0.15;
const REACH = { min: 0.35, max: 3.6 };
const MIN_HEIGHT = 0.35;
/** A sign seen narrower than this from its edge has no picture to show. */
const MIN_GRID = 14;
const STEP = 0.05;
const BESIDE = 0.6;

/** Where a ray of the photo meets the upright plane at `x`: out and up. */
const onPlane = (pose: FrontPose, x: number, [u, v]: Point): Point | null => {
  const seen = [
    (u - GRID_WIDTH / 2) / FOCAL_LENGTH,
    (GRID_HEIGHT / 2 - v) / FOCAL_LENGTH,
    1,
  ] as const;
  const along = (right: number, up: number, away: number) => {
    const axis = toCamera(pose, right, up, away);
    return axis.x * seen[0] + axis.y * seen[1] + axis.z * seen[2];
  };
  const distance = (x - pose.across) / along(1, 0, 0);
  if (!Number.isFinite(distance) || distance < 0.5) return null;
  return [
    pose.away - along(0, 0, 1) * distance,
    pose.eyeHeight + along(0, 1, 0) * distance,
  ];
};

/**
 * Finds the one place along the wall where the sign, as the photo shows it,
 * would just touch its bracket. Null where the photo looks along its edge.
 */
export const hangSign = (
  { outline, out }: Attached,
  pose: FrontPose,
  width: number
): HangingSign | null => {
  const xs = outline.map(([x]) => x);
  if (Math.max(...xs) - Math.min(...xs) < MIN_GRID) return null;
  let best: { x: number; shape: Point[]; error: number } | null = null;
  for (let x = -BESIDE; x < width + BESIDE; x += STEP) {
    const shape = outline.flatMap((point) => {
      const at = onPlane(pose, x, point);
      return at ? [at] : [];
    });
    if (shape.length < outline.length) continue;
    const reach = shape.map(([away]) => away);
    const [from, to] = [Math.min(...reach), Math.max(...reach)];
    if (to - from < REACH.min || to > REACH.max) continue;
    const error =
      Math.abs(from - BRACKET) * 3 + Math.abs(to - (out ?? 1.2)) * 0.2;
    if (!best || error < best.error) best = { x, shape, error };
  }
  if (!best || best.error > 1) return null;
  const { x, shape } = best;
  const [from, to] = [0, 1].map((end) =>
    (end ? Math.max : Math.min)(...shape.map(([away]) => away))
  );
  const [bottom, top] = [0, 1].map((end) =>
    (end ? Math.max : Math.min)(...shape.map(([, up]) => up))
  );
  if (top! - bottom! < MIN_HEIGHT || bottom! < 1.8) return null;
  const middle = (top! + bottom!) / 2;
  const at = (away: number, up: number) => projectToPhoto(pose, [x, up], away);
  const isWallLeft = at(from!, middle)[0] < at(to!, middle)[0];
  const [left, right] = isWallLeft ? [from!, to!] : [to!, from!];
  return {
    x: Math.min(width - 0.1, Math.max(0.1, x)),
    from: from!,
    to: to!,
    bottom: bottom!,
    top: top!,
    outline: shape,
    isWallLeft,
    corners: [
      at(left, top!),
      at(right, top!),
      at(right, bottom!),
      at(left, bottom!),
    ],
  };
};

/** One photo of a wall, as far as its signs go. */
export type SignView = { attached: Attached[]; pose: FrontPose; wall: number };

/** A sign before a wall, and the picture that shows it best. */
export type FoundSign = HangingSign & { view: number };

/** Two readings this close along the wall are one sign. */
const SAME_SIGN = 1.5;
/** A sign read in another photo covers this much of where it should be. */
const SAME_SPOT = 0.3;

const isSignOn = ({ type, wall }: Attached, view: SignView) =>
  wall === view.wall && /sign/.test(type);

const boxOf = (points: Point[]) => {
  const [us, vs] = [0, 1].map((at) => points.map((point) => point[at]!));
  return [
    Math.min(...us!),
    Math.min(...vs!),
    Math.max(...us!),
    Math.max(...vs!),
  ] as const;
};

/** How much of both boxes together is in each of them. */
const overlapOf = (a: Point[], b: Point[]) => {
  const [p, q] = [boxOf(a), boxOf(b)];
  const area = (r: readonly number[]) => (r[2]! - r[0]!) * (r[3]! - r[1]!);
  const both =
    Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) *
    Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
  return both / (area(p) + area(q) - both);
};

/**
 * Whether a sign that was read lies where one should show: much of the smaller
 * of the two is in the other, and neither is far the larger. The place of a
 * sign is only known to some metres, so this asks less than `SAME_SPOT`.
 */
const isThere = (a: Point[], b: Point[]) => {
  const [p, q] = [boxOf(a), boxOf(b)];
  const area = (r: readonly number[]) => (r[2]! - r[0]!) * (r[3]! - r[1]!);
  const both =
    Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) *
    Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
  const [less, more] = [area(p), area(q)].toSorted((x, y) => x - y);
  return both > less! * 0.35 && more! < less! * 3;
};

/** Four corners clockwise from the top left. */
const clockwise = (points: Point[]): Quad => {
  const down = points.toSorted((a, b) => a[1] - b[1]);
  const [top, foot] = [down.slice(0, 2), down.slice(2)].map((pair) =>
    pair.toSorted((a, b) => a[0] - b[0])
  );
  return [top![0]!, top![1]!, foot![1]!, foot![0]!];
};

const areaOf = (points: Point[]) =>
  Math.abs(
    points.reduce((sum, [u, v], index) => {
      const [pu, pv] = points.at(index - 1)!;
      return sum + pu * v - u * pv;
    }, 0)
  ) / 2;

/**
 * The signs that hang out before a wall, from all its photos. Each is placed
 * by the photo that the reader saw its edge-on place in, and wears the picture
 * of the photo that shows the most of its face.
 */
export const findSigns = (views: SignView[], width: number): FoundSign[] => {
  const hung = views.flatMap((view, index) =>
    view.attached.flatMap((thing) => {
      if (thing.facing !== 'along' || !isSignOn(thing, view)) return [];
      const sign = hangSign(thing, view.pose, width);
      return sign ? [{ ...sign, view: index }] : [];
    })
  );
  const found: FoundSign[] = [];
  for (const sign of hung.toSorted(
    (a, b) => areaOf(b.corners) - areaOf(a.corners)
  )) {
    const isKnown = found.some(
      (other) =>
        Math.abs(other.x - sign.x) < SAME_SIGN &&
        sign.bottom < other.top &&
        sign.top > other.bottom
    );
    if (!isKnown) found.push(sign);
  }
  return found.map((sign) => {
    let best = sign;
    views.forEach((view, index) => {
      const { x, from, to, bottom, top } = sign;
      const there = (
        [
          [from, top],
          [to, top],
          [to, bottom],
          [from, bottom],
        ] as Point[]
      ).map(([away, up]) => projectToPhoto(view.pose, [x, up], away));
      for (const thing of view.attached) {
        if (thing.outline.length !== 4 || !isSignOn(thing, view)) continue;
        if (overlapOf(there, thing.outline) < SAME_SPOT) continue;
        if (areaOf(thing.outline) > areaOf(best.corners))
          best = { ...best, view: index, corners: clockwise(thing.outline) };
      }
    });
    return best;
  });
};

/** The outlines in one photo of the signs that hang before its wall. */
export const standingIn = (signs: HangingSign[], view: SignView): Point[][] =>
  signs.flatMap(({ x, from, to, bottom, top }) => {
    const there = (
      [
        [from, top],
        [to, top],
        [to, bottom],
        [from, bottom],
      ] as Point[]
    ).map(([away, up]) => projectToPhoto(view.pose, [x, up], away));
    return view.attached
      .filter((thing) => isSignOn(thing, view) && isThere(there, thing.outline))
      .map(({ outline }) => outline);
  });
