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
