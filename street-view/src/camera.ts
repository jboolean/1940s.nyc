/** Grid units across the photo. A photo is 1.5 times as tall as wide. */
export const GRID_WIDTH = 1000;
export const GRID_HEIGHT = 1500;
export type Point = [number, number];

/**
 * The tax photographers' camera, in grid units. A 35 mm lens on 35 mm film
 * gives about 1400; it also fits the hand-marked fronts best, with the street
 * widths on the atlas.
 */
export const FOCAL_LENGTH = 1400;
/** Where the camera stood, in metres from the front's bottom left corner. */
export type FrontPose = {
  /** Along the front, to the right. */
  across: number;
  /** Out from the front. */
  away: number;
  yaw: number;
  pitch: number;
  roll: number;
  /** Height of the front's top edge. */
  height: number;
  eyeHeight: number;
};

/** Turns a direction or offset seen from the camera into its own axes. */
export const toCamera = (
  { yaw, pitch, roll }: FrontPose,
  right: number,
  up: number,
  away: number
) => {
  const [cosYaw, sinYaw] = [Math.cos(yaw), Math.sin(yaw)];
  const x1 = right * cosYaw - away * sinYaw;
  const z1 = right * sinYaw + away * cosYaw;
  const [cosPitch, sinPitch] = [Math.cos(pitch), Math.sin(pitch)];
  const y2 = up * cosPitch - z1 * sinPitch;
  const z = up * sinPitch + z1 * cosPitch;
  const [cosRoll, sinRoll] = [Math.cos(roll), Math.sin(roll)];
  return {
    x: x1 * cosRoll - y2 * sinRoll,
    y: x1 * sinRoll + y2 * cosRoll,
    z,
  };
};

/** Puts a point on the front's plane, in metres, into the photo's grid. */
export const projectToPhoto = (
  pose: FrontPose,
  [x, y]: Point,
  /** How far the point stands out from the front, towards the camera. */
  out = 0
): Point => {
  const seen = toCamera(
    pose,
    x - pose.across,
    y - pose.eyeHeight,
    pose.away - out
  );
  return [
    GRID_WIDTH / 2 + (FOCAL_LENGTH * seen.x) / seen.z,
    GRID_HEIGHT / 2 - (FOCAL_LENGTH * seen.y) / seen.z,
  ];
};
