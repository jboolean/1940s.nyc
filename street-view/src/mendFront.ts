import { PIXELS_PER_METER } from './flattenFront.ts';
import type { FrontLayout } from './frontLayout.ts';
import { cv } from './openCv.ts';

/** Smaller holes than this are left to the drawing. */
const MIN_HOLE_PIXELS = 400;
/** The wall around a hole that a patch has to match, in pixels. */
const RIM = 10;
/** Average difference in brightness along the rim that still passes. */
const MAX_RIM_ERROR = 30;
const MIN_RIM_PIXELS = 60;
/** A patch may have small gaps of its own; the drawing shows there. */
const MIN_PATCH_SHARE = 0.85;
/** Bays and storeys are only roughly regular, so near misses are tried. */
const NUDGE_METERS = [-0.1, 0, 0.1];
const MAX_PATCHES_PER_HOLE = 3;

type Hole = { left: number; top: number; width: number; height: number };

/** Moves that take one window column or storey to another. */
const repeats = ({ columns, rows }: FrontLayout) => {
  const centers = (spans: [number, number][]) =>
    spans.map(([from, to]) => (from + to) / 2);
  const steps = (values: number[]) => [
    0,
    ...values.flatMap((a) => values.flatMap((b) => (a === b ? [] : [b - a]))),
  ];
  const near = (value: number) => NUDGE_METERS.map((nudge) => value + nudge);
  const across = steps(centers(columns)).flatMap(near);
  const down = steps(centers(rows)).flatMap(near);
  return across.flatMap((x) =>
    down.flatMap((y) =>
      Math.hypot(x, y) > 0.5
        ? [
            {
              x: Math.round(x * PIXELS_PER_METER),
              y: Math.round(y * PIXELS_PER_METER),
            },
          ]
        : []
    )
  );
};

/**
 * Mends holes with other parts of the same front: a hidden window from the
 * next column, a hidden stretch of wall from the storey above. A patch has
 * to match the wall around the hole. Works in place.
 */
export const mendFromSelf = (
  grey: Uint8Array,
  covered: Uint8Array,
  layout: FrontLayout,
  width: number,
  height: number
) => {
  const moves = repeats(layout);
  if (moves.length === 0) return;
  // A shop or basement has no twin on the floors above it.
  const streetLevel =
    Math.min(...layout.groundFloor.map(({ box }) => box[1]), layout.wall[3]) *
    PIXELS_PER_METER;
  const level = moves.filter(
    ({ y }) => Math.abs(y) <= NUDGE_METERS.at(-1)! * PIXELS_PER_METER + 1
  );
  for (let round = 0; round < MAX_PATCHES_PER_HOLE; round += 1) {
    let mended = false;
    const { labels, holes } = findHoles(covered, width, height);
    for (const [index, hole] of holes.entries()) {
      if (!hole) continue;
      if (
        mendHole(
          grey,
          covered,
          labels,
          index + 1,
          hole,
          hole.top + hole.height > streetLevel ? level : moves,
          width,
          height
        )
      )
        mended = true;
    }
    if (!mended) return;
  }
};

const findHoles = (covered: Uint8Array, width: number, height: number) => {
  const empty = cv.matFromArray(
    height,
    width,
    cv.CV_8UC1,
    covered.map((value) => (value === 1 ? 0 : 255))
  );
  const labels = new cv.Mat();
  const stats = new cv.Mat();
  const middles = new cv.Mat();
  try {
    const count = cv.connectedComponentsWithStats(
      empty,
      labels,
      stats,
      middles
    );
    const FIELDS = 5;
    const holes = Array.from({ length: count - 1 }, (_, index) => {
      const [left, top, holeWidth, holeHeight, size] = stats.data32S.subarray(
        (index + 1) * FIELDS,
        (index + 2) * FIELDS
      );
      return size! < MIN_HOLE_PIXELS
        ? null
        : { left: left!, top: top!, width: holeWidth!, height: holeHeight! };
    });
    return { labels: new Int32Array(labels.data32S), holes };
  } finally {
    [empty, labels, stats, middles].forEach((mat) => mat.delete());
  }
};

const mendHole = (
  grey: Uint8Array,
  covered: Uint8Array,
  labels: Int32Array,
  label: number,
  hole: Hole,
  moves: { x: number; y: number }[],
  width: number,
  height: number
) => {
  const inside: number[] = [];
  const rim: number[] = [];
  const right = Math.min(width, hole.left + hole.width + RIM);
  const bottom = Math.min(height, hole.top + hole.height + RIM);
  for (let y = Math.max(0, hole.top - RIM); y < bottom; y += 1) {
    for (let x = Math.max(0, hole.left - RIM); x < right; x += 1) {
      const at = y * width + x;
      if (labels[at] === label) inside.push(at);
      else if (covered[at] === 1 && (x + y) % 2 === 0) rim.push(at);
    }
  }
  if (rim.length < MIN_RIM_PIXELS) return false;
  const from = (at: number, { x, y }: { x: number; y: number }) => {
    const column = (at % width) + x;
    const row = Math.floor(at / width) + y;
    if (column < 0 || column >= width || row < 0 || row >= height) return -1;
    const source = row * width + column;
    return covered[source] === 1 ? source : -1;
  };
  let best: {
    move: { x: number; y: number };
    error: number;
    offset: number;
  } | null = null;
  const SAMPLE = 7;
  for (const move of moves) {
    let [seen, sampled] = [0, 0];
    for (let index = 0; index < inside.length; index += SAMPLE) {
      sampled += 1;
      if (from(inside[index]!, move) >= 0) seen += 1;
    }
    if (seen / sampled < MIN_PATCH_SHARE) continue;
    const gaps: number[] = [];
    for (const at of rim) {
      const source = from(at, move);
      if (source >= 0) gaps.push(grey[at]! - grey[source]!);
    }
    if (gaps.length < MIN_RIM_PIXELS) continue;
    const offset = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const error =
      gaps.reduce((sum, gap) => sum + Math.abs(gap - offset), 0) / gaps.length;
    if (error < MAX_RIM_ERROR && (!best || error < best.error)) {
      best = { move, error, offset };
    }
  }
  if (!best) return false;
  const patch = inside.flatMap((at) => {
    const source = from(at, best.move);
    return source >= 0 ? [[at, grey[source]! + best.offset] as const] : [];
  });
  for (const [at, value] of patch) {
    grey[at] = Math.max(0, Math.min(255, value));
    covered[at] = 1;
  }
  return true;
};
