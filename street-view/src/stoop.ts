import type { FrontPose, Point } from './camera.ts';
import type { FrontLayout } from './frontLayout.ts';

const STEP_RISE_METERS = 0.18;
const TREAD_METERS = 0.27;
const MAX_OUT_METERS = 2.6;
const MIN_RISE_METERS = 0.5;
const DOOR_MARGIN_METERS = 0.3;
const HALF_WIDTH = { min: 0.75, max: 1.25 };
/** Rails and newel posts reach this far above the steps. */
export const RAIL_METERS = 0.9;

/** Outside steps, in metres from the front's left end, ground and wall. */
export type Stoop = {
  left: number;
  right: number;
  rise: number;
  steps: number;
  tread: number;
  /** How far the lowest step stands out from the wall. */
  out: number;
};

/** The steps up to a front's raised door, sized from the door itself. */
export const stoopOf = (layout: FrontLayout): Stoop | null => {
  if (!layout.stoop) return null;
  const [, , width, height] = layout.wall;
  const middleOf = ([left, , right]: number[]) => (left! + right!) / 2;
  const marked = middleOf(layout.stoop.box);
  const door = layout.groundFloor
    .filter(
      ({ kind, box }) => kind === 'door' && height - box[3] > MIN_RISE_METERS
    )
    .toSorted(
      (a, b) =>
        Math.abs(middleOf(a.box) - marked) - Math.abs(middleOf(b.box) - marked)
    )[0];
  if (!door) return null;
  const rise = height - door.box[3];
  const middle = middleOf(door.box);
  const half = Math.min(
    HALF_WIDTH.max,
    Math.max(
      HALF_WIDTH.min,
      (door.box[2] - door.box[0]) / 2 + DOOR_MARGIN_METERS
    )
  );
  const steps = Math.max(3, Math.round(rise / STEP_RISE_METERS));
  const tread = Math.min(TREAD_METERS, MAX_OUT_METERS / steps);
  return {
    left: Math.max(0, middle - half),
    right: Math.min(width, middle + half),
    rise,
    steps,
    tread,
    out: tread * (steps + 0.4),
  };
};

/** Where a point before the wall covers the wall, as seen by the camera. */
export const shadowOnWall = (
  { across, away, eyeHeight }: FrontPose,
  [x, y, out]: [number, number, number]
): Point => {
  const reach = away / Math.max(0.1, away - out);
  return [across + (x - across) * reach, eyeHeight + (y - eyeHeight) * reach];
};

/** The real steps may be this much larger than the ones built. */
const UNSURE_METERS = 0.3;

/**
 * The parts of the wall that the camera could not see for the stoop, as
 * polygons in metres across and up.
 */
export const hiddenByStoop = (stoop: Stoop, pose: FrontPose): Point[][] => {
  const { left, right, rise, out } = stoop;
  const far = out + UNSURE_METERS;
  const side = (x: number): [number, number, number][] => [
    [x, 0, 0],
    [x, rise + RAIL_METERS + UNSURE_METERS, 0],
    [x, 1.15 + UNSURE_METERS, far],
    [x, 0, far],
  ];
  const [a, b] = [side(left - UNSURE_METERS), side(right + UNSURE_METERS)];
  return [a, b, [a[1]!, b[1]!, b[2]!, a[2]!], [a[2]!, b[2]!, b[3]!, a[3]!]].map(
    (face) => face.map((point) => shadowOnWall(pose, point))
  );
};

/** An iron fence before a house's sunken area or yard. */
export const FENCE = { out: 1.25, height: 1.05 };

/** The foot of the wall that the camera saw only through the fence. */
export const hiddenByFence = (width: number, pose: FrontPose): Point[] => {
  const [, top] = shadowOnWall(pose, [0, FENCE.height, FENCE.out]);
  const high = Math.max(0, top);
  return [
    [0, 0],
    [width, 0],
    [width, high],
    [0, high],
  ];
};
