/** Lenses by their length in millimetres, on a 35 mm camera. */
export const LENSES = [
  6, 8, 10, 12, 14, 17, 20, 24, 28, 35, 50, 70, 85, 105, 135, 200,
];
/** The street has always been shown so wide, about as the eye takes it in. */
export const USUAL_LENS = 20;

/** Half the height of a 35 mm negative, held level. */
const HALF_NEGATIVE = 12;

/** How high the lens sees, in degrees. */
export const fieldOf = (length: number) =>
  (2 * Math.atan(HALF_NEGATIVE / length) * 180) / Math.PI;

/** How many times larger all looks than through the usual lens. */
export const magnified = (field: number) =>
  HALF_NEGATIVE / USUAL_LENS / Math.tan((field * Math.PI) / 360);
