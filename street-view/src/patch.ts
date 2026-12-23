import { PIXELS_PER_METER } from './flattenFront.ts';

/** How wide a strip of wall is taken from beside a hole. */
const STRIP_METERS = 0.8;
/** A hole is built up in bands this high, each from its own strip. */
const BAND_METERS = 0.4;
/** A pixel this much off its course of the wall is not plain wall. */
const OFF_COURSE = 28;
/** A strip with more of them than this is not wall alone. */
const MAX_OFF = 0.2;
const MIN_COVERED = 0.95;

const medianOf = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** The runs of columns that hold holes, with the rows that they reach over. */
const runsOf = (hole: Uint8Array, width: number, height: number) => {
  const spans = Array.from({ length: width }, (_, x) => {
    let [from, to] = [height, 0];
    for (let y = 0; y < height; y += 1)
      if (hole[y * width + x]) {
        from = Math.min(from, y);
        to = y + 1;
      }
    return [from, to] as const;
  });
  const runs: { left: number; right: number; from: number; to: number }[] = [];
  spans.forEach(([from, to], x) => {
    if (to <= from) return;
    const last = runs.at(-1);
    if (last?.right === x) {
      last.right = x + 1;
      last.from = Math.min(last.from, from);
      last.to = Math.max(last.to, to);
    } else runs.push({ left: x, right: x + 1, from, to });
  });
  return runs;
};

/**
 * Builds holes up from the courses of the same wall beside them: the nearest
 * strip that is plain wall in the same rows is laid back and forth over each
 * hole. Where no such strip is, the hole stays. Works in place, and marks
 * what it filled as covered.
 */
export const fillCourses = (
  grey: Uint8Array,
  covered: Uint8Array,
  hole: Uint8Array,
  width: number,
  height: number
) => {
  const wide = Math.round(STRIP_METERS * PIXELS_PER_METER);
  const isWall = (at: number) => covered[at] === 1 && !hole[at];
  const high = Math.round(BAND_METERS * PIXELS_PER_METER);
  const bands = runsOf(hole, width, height).flatMap((run) =>
    Array.from({ length: Math.ceil((run.to - run.from) / high) }, (_, i) => ({
      ...run,
      from: run.from + i * high,
      to: Math.min(run.to, run.from + (i + 1) * high),
    }))
  );
  for (const run of bands) {
    const usual = Array.from({ length: run.to - run.from }, (_, line) => {
      const values: number[] = [];
      for (let x = 0; x < width; x += 4) {
        const at = (run.from + line) * width + x;
        if (isWall(at)) values.push(grey[at]!);
      }
      return medianOf(values);
    });
    const isPlain = (left: number) => {
      let [seen, all, off, rows, level] = [0, 0, 0, 0, 0];
      for (let y = run.from; y < run.to; y += 3) {
        const values: number[] = [];
        for (let x = left; x < left + wide; x += 3) {
          all += 1;
          if (isWall(y * width + x)) values.push(grey[y * width + x]!);
        }
        seen += values.length;
        const middle = medianOf(values);
        off += values.filter((v) => Math.abs(v - middle) > OFF_COURSE).length;
        rows += 1;
        if (Math.abs(middle - usual[y - run.from]!) <= 30) level += 1;
      }
      return (
        seen >= all * MIN_COVERED &&
        off <= seen * MAX_OFF &&
        level >= rows * 0.85
      );
    };
    const away = (left: number) =>
      Math.max(run.left - (left + wide), left - run.right);
    const strip = Array.from(
      { length: Math.max(0, Math.floor((width - wide) / 8) + 1) },
      (_, i) => i * 8
    )
      .filter((left) => away(left) >= 0)
      .toSorted((a, b) => away(a) - away(b))
      .find(isPlain);
    if (strip === undefined) continue;
    for (let x = run.left; x < run.right; x += 1) {
      const step = (x - run.left) % (2 * wide);
      const from = strip + (step < wide ? step : 2 * wide - 1 - step);
      for (let y = run.from; y < run.to; y += 1) {
        const at = y * width + x;
        if (!hole[at] || !covered[y * width + from]) continue;
        grey[at] = grey[y * width + from]!;
        covered[at] = 1;
      }
    }
  }
};
