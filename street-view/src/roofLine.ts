import { PIXELS_PER_METER, type GreyImage } from './flattenFront.ts';

/**
 * Where the sky ends in a flattened front, in metres down from its top at the
 * left and the right end.
 */
export type RoofLine = {
  left: number;
  right: number;
  /** The photo is stretched above this line only: the top windows' heads. */
  until: number;
};

/** Sky is overexposed in nearly every photo, and one tone all over. */
const SKY_GREY = 190;
/** A white wall is still this much darker than the sky above it. */
const SKY_RANGE = 22;
/**
 * The line may cut off this share of the columns: a chimney, a sign or a
 * hanging stair that stands up from the roof.
 */
const LOWER_THAN = 0.9;
const STEP_METERS = 0.05;
/** Less than this is as good as the marks can be. */
const MIN_DROP_METERS = 0.12;
/**
 * The most that a roof line may lie below the marked one. Where the sky goes
 * deeper, a stepped gable stands before it, which must not be cut.
 */
const MAX_DROP = { share: 0.6, meters: 1.1 };
/** With more columns than this all sky, the wall is as white as the sky. */
const MAX_OPEN = 0.3;
/** Roofs are nearly level; what slopes more is a sign or a gable. */
const MAX_SLOPE = 0.12;
const COLUMN_PIXELS = 4;

/**
 * How far down sky reaches in each column, and how many of its pixels are
 * sky, among those that hang together with the sky at the top or at one side.
 */
const findSky = (
  { data, width }: GreyImage,
  depth: number,
  side?: 'left' | 'right'
) => {
  const seen = new Uint8Array(width * depth);
  const above = [...data.slice(0, width)]
    .filter((value) => value >= SKY_GREY)
    .toSorted((a, b) => a - b);
  const least = Math.max(
    SKY_GREY,
    (above[Math.floor(above.length / 2)] ?? 0) - SKY_RANGE
  );
  const lowest = new Int32Array(width);
  const counts = new Int32Array(width);
  const stack: number[] = [];
  const visit = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= depth) return;
    const at = y * width + x;
    if (seen[at] || data[at]! < least) return;
    seen[at] = 1;
    lowest[x] = Math.max(lowest[x]!, y + 1);
    counts[x]! += 1;
    stack.push(at);
  };
  for (let x = 0; x < width; x += 1) visit(x, 0);
  for (let y = 0; side && y < depth; y += 1)
    visit(side === 'left' ? 0 : width - 1, y);
  while (stack.length > 0) {
    const at = stack.pop()!;
    const [x, y] = [at % width, Math.floor(at / width)];
    visit(x - 1, y);
    visit(x + 1, y);
    visit(x, y - 1);
    visit(x, y + 1);
  }
  return { lowest, counts };
};

/** The straight line that leaves nearly all of the sky above it. */
export const findRoofLine = (
  front: GreyImage,
  until: number
): RoofLine | null => {
  const depth = Math.min(front.height, Math.floor(until * PIXELS_PER_METER));
  if (depth < 1) return null;
  const most = Math.min(until * MAX_DROP.share, MAX_DROP.meters);
  const depths = findSky(front, depth).lowest.filter(
    (_, x) => x % COLUMN_PIXELS === 0
  );
  const open = depths.filter((value) => value >= depth).length;
  if (open > depths.length * MAX_OPEN) return null;
  let best = { left: 0, right: 0, cost: Infinity };
  for (let left = 0; left <= most; left += STEP_METERS) {
    for (let right = 0; right <= most; right += STEP_METERS) {
      if (Math.abs(right - left) > (MAX_SLOPE * front.width) / PIXELS_PER_METER)
        continue;
      let cost = 0;
      depths.forEach((value, index) => {
        const share = index / depths.length;
        const gap = value / PIXELS_PER_METER - (left + (right - left) * share);
        cost += gap > 0 ? gap * LOWER_THAN : -gap * (1 - LOWER_THAN);
      });
      if (cost < best.cost) best = { left, right, cost };
    }
  }
  const { left, right } = best;
  const lower = Math.max(left, right);
  return lower < MIN_DROP_METERS || lower > most - 2 * STEP_METERS
    ? null
    : { left, right, until };
};

/** Pulls the roof line up to the top of the picture. Works in place. */
export const raiseRoof = (
  { data, width, height }: GreyImage,
  { left, right, until }: RoofLine
) => {
  const depth = Math.min(height, Math.floor(until * PIXELS_PER_METER));
  const column = new Uint8Array(depth);
  for (let x = 0; x < width; x += 1) {
    const from = (left + ((right - left) * x) / width) * PIXELS_PER_METER;
    for (let y = 0; y < depth; y += 1) column[y] = data[y * width + x]!;
    for (let y = 0; y < depth; y += 1) {
      const at = from + (y * (depth - from)) / depth;
      const above = Math.min(depth - 1, Math.floor(at));
      const below = Math.min(depth - 1, above + 1);
      data[y * width + x] =
        column[above]! + (column[below]! - column[above]!) * (at - above);
    }
  }
};

/** The far end of a face may be marked this much too far, at most. */
const MAX_OVERSHOOT = 0.15;
/** A column has no house left if this much of its top metres is sky. */
const NO_HOUSE = { meters: 2.5, sky: 0.35 };

/** The share of the picture beyond the face's far end, where sky shows. */
export const skyBeyond = (face: GreyImage, end: 'left' | 'right') => {
  const depth = Math.min(
    face.height,
    Math.round(NO_HOUSE.meters * PIXELS_PER_METER)
  );
  const { counts } = findSky(face, depth, end);
  const most = Math.floor(face.width * MAX_OVERSHOOT);
  let last = 0;
  for (let step = 0; step < most; step += 1) {
    const x = end === 'left' ? step : face.width - 1 - step;
    if (counts[x]! > depth * NO_HOUSE.sky) last = step + 1;
  }
  // Sky all along the roof tells nothing about the end.
  return last >= most * 0.95 ? 0 : last / face.width;
};
