import { PIXELS_PER_METER } from './flattenFront.ts';
import { fillCourses } from './patch.ts';

/** Shop fronts and bases reach this high. */
const STREET_METERS = 4.2;
/** The brightness that a streak carries down is taken over this many pixels. */
const FOOT = 14;
const SIDEWAYS = 14;
/** Under a shop window stands a low wall, darker than the rest. */
const BULKHEAD = { meters: 0.45, share: 0.72 };
const EVEN_METERS = 2.5;
/** Lower holes than this take what stands above; higher ones would streak. */
const STREAK_METERS = 0.5;
const GRAIN = 5;

/**
 * Closes the last holes, for which no photo and no other part of the wall was
 * good enough. Cars hide the foot of a front: a low hole there is carried on
 * down from above, and a higher one gets one plain tone, the wall's own.
 * Elsewhere the light around a hole spreads into it. Works in place, and marks what it closed as covered.
 */
export const closeHoles = (
  grey: Uint8Array,
  covered: Uint8Array,
  width: number,
  height: number,
  { onlyStreet = false } = {}
) => {
  if (!covered.some((value) => value === 1)) return;
  const soft = spreadLight(grey, covered, width, height);
  const street = Math.max(
    0,
    height - Math.round(STREET_METERS * PIXELS_PER_METER)
  );
  const bulkhead = height - Math.round(BULKHEAD.meters * PIXELS_PER_METER);
  // Where the covered part of each column ends, above the hole at its foot.
  const feet = Array.from({ length: width }, (_, x) => {
    let y = height;
    while (y > 0 && !covered[(y - 1) * width + x]) y -= 1;
    return y;
  });
  const carried = feet.map((foot, x) => {
    if (foot === height || foot < Math.max(FOOT, street)) return null;
    let [sum, n] = [0, 0];
    for (let dx = -SIDEWAYS; dx <= SIDEWAYS; dx += 1)
      for (let dy = 4; dy < 4 + FOOT; dy += 2) {
        const at = (foot - dy) * width + x + dx;
        if (x + dx < 0 || x + dx >= width || foot < dy || !covered[at])
          continue;
        sum += grey[at]!;
        n += 1;
      }
    return n > 0 ? sum / n : null;
  });
  // The same brightness taken far sideways, which follows the wall's light
  // and shows no streaks.
  const tone = evened(carried, EVEN_METERS * PIXELS_PER_METER);
  const from = onlyStreet ? street : 0;
  // A high hole at the foot is first built up from the wall beside it.
  const deep = new Uint8Array(width * height);
  for (let x = 0; x < width; x += 1)
    if (height - feet[x]! > STREAK_METERS * PIXELS_PER_METER)
      for (let y = Math.max(from, street, feet[x]!); y < height; y += 1)
        deep[y * width + x] = 1;
  fillCourses(grey, covered, deep, width, height);
  for (let y = from; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const at = y * width + x;
      if (covered[at]) continue;
      const foot = feet[x]!;
      const isDeep = height - foot > STREAK_METERS * PIXELS_PER_METER;
      const streak = y >= foot ? carried[x] : null;
      const plain = y >= foot && y >= street && isDeep ? tone[x] : null;
      const light =
        typeof plain === 'number'
          ? plain
          : typeof streak === 'number'
            ? streak
            : soft(x, y);
      const base = y >= bulkhead && y >= feet[x]! ? BULKHEAD.share : 1;
      grey[at] = Math.min(255, light * base + grainAt(at) * GRAIN);
      covered[at] = 1;
    }
};

/** The mean of the values within reach of each place; null where none is. */
const evened = (values: (number | null)[], reach: number) => {
  const sums = [0];
  const counts = [0];
  for (const value of values) {
    sums.push(sums.at(-1)! + (value ?? 0));
    counts.push(counts.at(-1)! + (value === null ? 0 : 1));
  }
  return values.map((_, i) => {
    const [from, to] = [
      Math.max(0, i - reach),
      Math.min(values.length, i + reach + 1),
    ];
    const count = counts[to]! - counts[from]!;
    return count > 0 ? (sums[to]! - sums[from]!) / count : null;
  });
};

/** An even scatter from -0.5 to 0.5, the same on every run. */
const grainAt = (at: number) => {
  const mixed = Math.imul(at ^ (at >>> 15), 0x2c1b3c6d);
  return ((mixed ^ (mixed >>> 12)) & 1023) / 1023 - 0.5;
};

/** Halves a picture until no hole is left, and fills holes from the halves. */
const spreadLight = (
  grey: Uint8Array,
  covered: Uint8Array,
  width: number,
  height: number
) => {
  const FIRST = 8;
  let w = Math.ceil(width / FIRST);
  let h = Math.ceil(height / FIRST);
  let sums = new Float32Array(w * h);
  let counts = new Float32Array(w * h);
  for (let y = 0; y < height; y += 2)
    for (let x = 0; x < width; x += 2) {
      const at = y * width + x;
      if (!covered[at]) continue;
      const cell = Math.floor(y / FIRST) * w + Math.floor(x / FIRST);
      sums[cell]! += grey[at]!;
      counts[cell]! += 1;
    }
  const levels = [{ sums, counts, w, h }];
  while (w > 1 || h > 1) {
    const [halfW, halfH] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    const next = {
      sums: new Float32Array(halfW * halfH),
      counts: new Float32Array(halfW * halfH),
    };
    for (let cell = 0; cell < w * h; cell += 1) {
      const to =
        Math.floor(Math.floor(cell / w) / 2) * halfW +
        Math.floor((cell % w) / 2);
      if (counts[cell]! === 0) continue;
      next.sums[to]! += sums[cell]! / counts[cell]!;
      next.counts[to]! += 1;
    }
    [w, h] = [halfW, halfH];
    ({ sums, counts } = next);
    levels.push({ sums, counts, w, h });
  }
  let filled = new Float32Array([
    levels.at(-1)!.sums[0]! / Math.max(1, levels.at(-1)!.counts[0]!),
  ]);
  let [fw, fh] = [1, 1];
  const between = (
    values: Float32Array,
    across: number,
    down: number,
    x: number,
    y: number
  ) => {
    const [u, v] = [
      Math.min(across - 1, Math.max(0, x)),
      Math.min(down - 1, Math.max(0, y)),
    ];
    const [a, b] = [Math.floor(u), Math.floor(v)];
    const at = (dx: number, dy: number) =>
      values[
        Math.min(down - 1, b + dy) * across + Math.min(across - 1, a + dx)
      ]!;
    const upper = at(0, 0) * (1 - u + a) + at(1, 0) * (u - a);
    const lower = at(0, 1) * (1 - u + a) + at(1, 1) * (u - a);
    return upper * (1 - v + b) + lower * (v - b);
  };
  for (const level of levels.slice(0, -1).toReversed()) {
    const [before, bw, bh] = [filled, fw, fh];
    filled = level.sums.map((sum, cell) =>
      level.counts[cell]! > 0
        ? sum / level.counts[cell]!
        : between(
            before,
            bw,
            bh,
            ((cell % level.w) + 0.5) / 2 - 0.5,
            (Math.floor(cell / level.w) + 0.5) / 2 - 0.5
          )
    );
    [fw, fh] = [level.w, level.h];
  }
  return (x: number, y: number) =>
    between(filled, fw, fh, x / FIRST - 0.5, y / FIRST - 0.5);
};
