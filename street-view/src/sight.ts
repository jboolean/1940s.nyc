import {
  GRID_WIDTH,
  projectToPhoto,
  type FrontPose,
  type Point,
} from './camera.ts';
import { dot, type PlanPoint } from './planMath.ts';

/**
 * How well a photo shows each spot of a wall. One number for a whole wall
 * does not do: along a street the near end is sharp and the far end a smear,
 * and an elevated railway hides the storeys above but not the shops.
 */

/** Below this height stand the shops, which are shallow and full of words. */
export const SHOP_METERS = 4.2;

/**
 * How well a wall must be seen above its shops. The least angle, in degrees,
 * between the wall and the line of sight, along the wall alone and counting
 * how steeply the camera looks up; and the least photo pixels for a metre, in
 * the direction that has the fewest. What stands out from the wall by some
 * depth covers depth / tan(angle) of it: at 10 degrees a fire escape of 0.9 m
 * covers 5 m.
 *
 * A camera on the wall's own sidewalk also has iron, awnings and signs
 * between itself and the wall, so it is held to much more than one across
 * the street, whose slanted views still read.
 */
const NEAR_CAMERA = { along: 16, steep: 14, pixels: 28 };
const FAR_CAMERA = { along: 11, steep: 9, pixels: 12 };
/** A camera this far out from a wall stands across the street. */
const ACROSS_METERS = 11.5;
/** Shops are shallow, and their words are worth a slanted look. */
const SHOP = { along: 9, steep: 0, pixels: 9 };

/**
 * The deck of the elevated railway, around the middle of its street.
 * Keep in step with RAILWAY in viewer/street.ts.
 */
const DECK = { half: 4.6, underside: 5.2, top: 6.5, overrun: 60 };

/** An elevated railway along a street; `normal` points from the houses out. */
export type Railway = {
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  /** Between the building lines. */
  width: number;
};

type Wall = {
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
};

/** A place on the map and its height above the wall's foot. */
type Place = [PlanPoint, number];

/** Whether the line from the camera to a spot runs through a railway's deck. */
export const isBehindDeck = (
  [eye, eyeHeight]: Place,
  [spot, spotHeight]: Place,
  { left, right, normal, width }: Railway
) => {
  const size = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const along: PlanPoint = [
    (right[0] - left[0]) / size,
    (right[1] - left[1]) / size,
  ];
  const inStreet = ([x, z]: PlanPoint): PlanPoint => {
    const from: PlanPoint = [x - left[0], z - left[1]];
    return [dot(from, along), dot(from, normal)];
  };
  const [ax, ao] = inStreet(eye);
  const [bx, bo] = inStreet(spot);
  // The part of the line, from 0 to 1, that lies within all three spans.
  let [from, to] = [0, 1];
  for (const [a, b, low, high] of [
    [ax, bx, -DECK.overrun, size + DECK.overrun],
    [ao, bo, width / 2 - DECK.half, width / 2 + DECK.half],
    [eyeHeight, spotHeight, DECK.underside, DECK.top],
  ] as const) {
    if (a === b) {
      if (a < low || a > high) return false;
      continue;
    }
    const [one, two] = [(low - a) / (b - a), (high - a) / (b - a)];
    from = Math.max(from, Math.min(one, two));
    to = Math.min(to, Math.max(one, two));
  }
  return from < to;
};

/** Pixels for a metre of wall around a spot, in the worst direction. */
export const sharpnessAt = (
  pose: FrontPose,
  x: number,
  y: number,
  photoWidth: number
) => {
  const step = 0.05;
  const at = (dx: number, dy: number) => projectToPhoto(pose, [x + dx, y + dy]);
  const [u, v] = at(0, 0);
  const scale = photoWidth / GRID_WIDTH / step;
  const [a, c] = at(step, 0).map((value, i) => (value - [u, v][i]!) * scale);
  const [b, d] = at(0, step).map((value, i) => (value - [u, v][i]!) * scale);
  // The smaller singular value of the two by two matrix from wall to photo.
  const sum = a! * a! + b! * b! + c! * c! + d! * d!;
  const det = a! * d! - b! * c!;
  return Math.sqrt(
    Math.max(0, sum - Math.sqrt(Math.max(0, sum * sum - 4 * det * det))) / 2
  );
};

/** Around the outlines of a railway in the photo, this far, in grid units. */
const OUTLINE_MARGIN = 20;

/** Whether a point of the photo is in the box around one of these outlines. */
const isNear = ([u, v]: Point, outlines: Point[][]) =>
  outlines.some((outline) => {
    const [us, vs] = [0, 1].map((axis) => outline.map((at) => at[axis]!));
    return (
      u > Math.min(...us!) - OUTLINE_MARGIN &&
      u < Math.max(...us!) + OUTLINE_MARGIN &&
      v > Math.min(...vs!) - OUTLINE_MARGIN &&
      v < Math.max(...vs!) + OUTLINE_MARGIN
    );
  });

/**
 * Whether the photo of a camera is of use at a spot of the wall, given across
 * and up in metres.
 */
export const sightOf = (
  pose: FrontPose,
  wall: Wall,
  photoWidth: number,
  railways: Railway[] = [],
  /**
   * Where the photo shows a railway, in grid units. The map alone does not do:
   * some photos were taken after it came down.
   */
  seenRailway: Point[][] = []
) => {
  const along: PlanPoint = [
    (wall.right[0] - wall.left[0]) / wall.width,
    (wall.right[1] - wall.left[1]) / wall.width,
  ];
  const onMap = (x: number, out: number): PlanPoint => [
    wall.left[0] + along[0] * x + wall.normal[0] * out,
    wall.left[1] + along[1] * x + wall.normal[1] * out,
  ];
  const eye: Place = [onMap(pose.across, pose.away), pose.eyeHeight];
  return (x: number, y: number) => {
    // Along the wall alone, so that what is cut off has an upright edge.
    const beside = Math.abs(x - pose.across);
    const steep = Math.hypot(beside, y - pose.eyeHeight);
    const degrees = (run: number) =>
      (Math.atan2(pose.away, run) * 180) / Math.PI;
    const least =
      y < SHOP_METERS
        ? SHOP
        : pose.away < ACROSS_METERS
          ? NEAR_CAMERA
          : FAR_CAMERA;
    return (
      degrees(beside) >= least.along &&
      degrees(steep) >= least.steep &&
      sharpnessAt(pose, x, y, photoWidth) >= least.pixels &&
      // What shows through the deck between its girders is only scraps.
      !(
        isNear(projectToPhoto(pose, [x, y]), seenRailway) &&
        railways.some((railway) => isBehindDeck(eye, [onMap(x, 0), y], railway))
      )
    );
  };
};

/**
 * With less of a wall than this shown by photos within these limits, its front
 * is hopeless for code: a matter for an image model, or it stays as drawn.
 */
export const HOPELESS = 0.3;
