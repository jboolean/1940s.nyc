import sharp from 'sharp';
import { PIXELS_PER_METER } from './flattenFront.ts';
import type { Layer } from './wallLayers.ts';

/** Holes are matched in a picture of so many pixels for a metre. */
const COARSE = 8;
/** The wall around a hole, by which its likeness elsewhere is told. */
const RING = 5;
const MIN_HOLE = 12;
/** A likeness this much of the hole must be whole itself. */
const MIN_WHOLE = 0.8;
const ROUNDS = 3;
/** Root mean square difference of the rings; more is another kind of wall. */
const MAX_OFF = 34;
const FEATHER_METERS = 0.12;

/** White where the wall shows, and may be shown a second time. */
const sourcesOf = ({ usable, once }: Layer) =>
  once ? usable.map((value, index) => (once[index] ? 0 : value)) : usable;

/**
 * Fills holes with other parts of the same wall. Windows and courses repeat,
 * so for each hole there is mostly a place that looks the same around it.
 */
export const mendLayer = async (
  layer: Layer,
  width: number,
  height: number,
  {
    rounds = ROUNDS,
    maxOff = MAX_OFF,
    maxSquareMeters = Infinity,
  }: { rounds?: number; maxOff?: number; maxSquareMeters?: number } = {}
): Promise<void> => {
  const scale = PIXELS_PER_METER / COARSE;
  const w = Math.max(4, Math.round(width / scale));
  const h = Math.max(4, Math.round(height / scale));
  for (let round = 0; round < rounds; round += 1) {
    const [grey, seen, free] = await Promise.all(
      [layer.grey, layer.usable, sourcesOf(layer)].map((data) =>
        sharp(data, { raw: { width, height, channels: 1 } })
          .resize(w, h, { fit: 'fill' })
          .greyscale()
          .raw()
          .toBuffer()
      )
    );
    const [isWhole, isSource] = [seen!, free!].map((data) =>
      Uint8Array.from(data, (value) => (value > 250 ? 1 : 0))
    ) as [Uint8Array, Uint8Array];
    const move = new Int16Array(w * h * 2);
    const isMoved = new Uint8Array(w * h);
    for (const hole of holesIn(isWhole, w, h)) {
      if (hole.size > maxSquareMeters * COARSE ** 2) continue;
      const shift = likenessOf(hole, grey!, isSource, w, h, maxOff);
      if (!shift) continue;
      for (const at of hole.cells) {
        move[at * 2] = shift[0];
        move[at * 2 + 1] = shift[1];
        isMoved[at] = 1;
      }
    }
    if (!isMoved.some((value) => value === 1)) return;
    await copyOver(layer, width, height, { move, isMoved, w, h });
  }
};

/** `size` is that of the whole hole, of which these cells may be a piece. */
type Hole = { cells: number[]; ring: number[]; size: number };

/** So many cells tell enough of a hole and its ring. */
const SAMPLED = 140;
/** The holes that touch the wall, cut into pieces of a window or two. */
const PIECE = 26;
const holesIn = (isWhole: Uint8Array, w: number, h: number): Hole[] => {
  const sizes = sizesOf(isWhole, w, h);
  const mark = new Int32Array(w * h).fill(-1);
  const holes: Hole[] = [];
  for (let start = 0; start < w * h; start += 1) {
    if (isWhole[start] || mark[start] !== -1) continue;
    const cells = [start];
    const pieceOf = (at: number) =>
      Math.floor((at % w) / PIECE) + Math.floor(at / w / PIECE) * 1000;
    const piece = pieceOf(start);
    mark[start] = holes.length;
    for (let next = 0; next < cells.length; next += 1) {
      const at = cells[next]!;
      const x = at % w;
      for (const beside of [
        x > 0 ? at - 1 : -1,
        x < w - 1 ? at + 1 : -1,
        at - w,
        at + w,
      ]) {
        if (
          beside < 0 ||
          beside >= w * h ||
          isWhole[beside] ||
          mark[beside] !== -1 ||
          pieceOf(beside) !== piece
        )
          continue;
        mark[beside] = holes.length;
        cells.push(beside);
      }
    }
    const ring = new Set<number>();
    for (const at of cells) {
      const [x, y] = [at % w, Math.floor(at / w)];
      for (let dy = -RING; dy <= RING; dy += 1)
        for (let dx = -RING; dx <= RING; dx += 1) {
          const [u, v] = [x + dx, y + dy];
          if (u >= 0 && u < w && v >= 0 && v < h && isWhole[v * w + u])
            ring.add(v * w + u);
        }
    }
    holes.push({ cells, ring: [...ring], size: sizes[start]! });
  }
  return holes;
};

/** For each cell of a hole, how many cells the hole has. */
const sizesOf = (isWhole: Uint8Array, w: number, h: number) => {
  const sizes = new Int32Array(w * h);
  for (let start = 0; start < w * h; start += 1) {
    if (isWhole[start] || sizes[start]) continue;
    const cells = [start];
    sizes[start] = 1;
    for (let next = 0; next < cells.length; next += 1) {
      const at = cells[next]!;
      for (const beside of [
        at % w > 0 ? at - 1 : -1,
        at % w < w - 1 ? at + 1 : -1,
        at - w,
        at + w,
      ]) {
        if (beside < 0 || beside >= w * h) continue;
        if (isWhole[beside] || sizes[beside]) continue;
        sizes[beside] = 1;
        cells.push(beside);
      }
    }
    for (const at of cells) sizes[at] = cells.length;
  }
  return sizes;
};

/** How far off the place is that looks most like the one around a hole. */
const likenessOf = (
  { cells, ring }: Hole,
  grey: Uint8Array,
  isSource: Uint8Array,
  w: number,
  h: number,
  maxOff: number
): [number, number] | null => {
  if (ring.length < MIN_HOLE) return null;
  const isAtStreet = cells.some((at) => at / w > h - COARSE * 1.5);
  let best: { shift: [number, number]; off: number } | null = null;
  const step = Math.max(1, Math.floor(ring.length / SAMPLED));
  const skip = Math.max(1, Math.floor(cells.length / (SAMPLED / 2)));
  // At the street, only what stands there too will do.
  const reach = isAtStreet ? 1 : Math.round(COARSE * 11);
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -w + 1; dx < w; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const from = (at: number) => {
        const [x, y] = [(at % w) + dx, Math.floor(at / w) + dy];
        return x < 0 || x >= w || y < 0 || y >= h ? -1 : y * w + x;
      };
      let whole = 0;
      for (let index = 0; index < cells.length; index += skip) {
        const source = from(cells[index]!);
        if (source >= 0 && isSource[source]) whole += skip;
      }
      if (whole < cells.length * MIN_WHOLE) continue;
      let [sum, n] = [0, 0];
      for (let index = 0; index < ring.length; index += step) {
        const source = from(ring[index]!);
        if (source < 0 || !isSource[source]) continue;
        const off = grey[ring[index]!]! - grey[source]!;
        sum += off * off;
        n += 1;
      }
      if (n < (ring.length / step) * 0.5) continue;
      const off = Math.sqrt(sum / n) + Math.abs(dy) * 0.03;
      if (!best || off < best.off) best = { shift: [dx, dy], off };
    }
  }
  return best && best.off < maxOff ? best.shift : null;
};

const copyOver = async (
  { grey, usable, once }: Layer,
  width: number,
  height: number,
  moves: { move: Int16Array; isMoved: Uint8Array; w: number; h: number }
) => {
  const { move, isMoved, w, h } = moves;
  const soft = await sharp(
    usable.map((value) => 255 - value),
    { raw: { width, height, channels: 1 } }
  )
    .blur(FEATHER_METERS * PIXELS_PER_METER)
    .greyscale()
    .raw()
    .toBuffer();
  const [before, whole] = [grey.slice(), usable.slice()];
  for (let y = 0; y < height; y += 1) {
    const row = Math.min(h - 1, Math.floor((y * h) / height));
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const isHole = whole[index] !== 255;
      if (!isHole && soft[index]! < 8) continue;
      let at = row * w + Math.min(w - 1, Math.floor((x * w) / width));
      // The rim just outside the hole blends with what comes into it.
      if (!isMoved[at])
        at =
          [at - 1, at + 1, at - w, at + w, at - 2, at + 2].find(
            (near) => near >= 0 && near < w * h && isMoved[near]
          ) ?? -1;
      if (at < 0) continue;
      const [u, v] = [
        x + Math.round((move[at * 2]! * width) / w),
        y + Math.round((move[at * 2 + 1]! * height) / h),
      ];
      if (u < 0 || u >= width || v < 0 || v >= height) continue;
      const source = v * width + u;
      if (whole[source] !== 255 || once?.[source]) continue;
      const share = isHole ? 1 : (soft[index]! / 255) * 0.9;
      grey[index] = before[index]! * (1 - share) + before[source]! * share;
      usable[index] = 255;
    }
  }
};

/** A column counts as shown if this much of it is. */
const SHOWN_COLUMN = 0.5;
const MIN_GAP_METERS = 1.2;
const MIN_PERIOD_METERS = 1.8;
const MIN_KNOWN_METERS = 3.5;
/** Bands of the wall in which its rhythm is sought. */
const RHYTHM = 6;
const GOOD_RHYTHM = 1.3;

/**
 * Carries on a wall whose end no photo shows, in its own rhythm of windows.
 * All of a column comes from one other column, so every line stays level.
 */
export const carryOn = async (
  layer: Layer,
  width: number,
  height: number,
  /** From this row down are shops, which no house has twice. */
  until = height
): Promise<void> => {
  const { grey, usable, once } = layer;
  const w = Math.round((width / PIXELS_PER_METER) * RHYTHM);
  const h = Math.round((height / PIXELS_PER_METER) * RHYTHM);
  const [small, seen] = await Promise.all(
    [grey, usable].map((data) =>
      sharp(data, { raw: { width, height, channels: 1 } })
        .resize(w, h, { fit: 'fill' })
        .greyscale()
        .raw()
        .toBuffer()
    )
  );
  const isShown = Array.from({ length: w }, (_, x) => {
    let whole = 0;
    for (let y = 0; y < h; y += 1) if (seen![y * w + x]! > 250) whole += 1;
    return whole > h * SHOWN_COLUMN;
  });
  const [first, last] = [isShown.indexOf(true), isShown.lastIndexOf(true)];
  if (last - first < MIN_KNOWN_METERS * RHYTHM) return;
  const gaps = [first, w - 1 - last].map((gap) => gap / RHYTHM);
  if (Math.max(...gaps) < MIN_GAP_METERS) return;
  const rhythms: { period: number; off: number }[] = [];
  const known = last - first + 1;
  for (
    let period = Math.round(MIN_PERIOD_METERS * RHYTHM);
    period <= known * 0.7;
    period += 1
  ) {
    let [sum, n] = [0, 0];
    for (let x = first; x + period <= last; x += 1)
      for (let y = 0; y < h; y += 1) {
        const [a, b] = [y * w + x, y * w + x + period];
        if (seen![a]! < 250 || seen![b]! < 250) continue;
        sum += Math.abs(small![a]! - small![b]!);
        n += 1;
      }
    if (n < h * RHYTHM * 0.5) continue;
    rhythms.push({ period, off: sum / n });
  }
  // The longest of the good ones shows the fewest repetitions.
  const least = Math.min(...rhythms.map(({ off }) => off));
  const best = rhythms.findLast(({ off }) => off < least * GOOD_RHYTHM);
  const meters = (best ? best.period : known) / RHYTHM;
  const period = Math.round(meters * PIXELS_PER_METER);
  const [from, to] = [first + 1, last - 1].map((x) =>
    Math.round((x / w) * width)
  );
  const [before, whole] = [grey.slice(), usable.slice()];
  for (let x = 0; x < width; x += 1) {
    if (x >= from! && x <= to!) continue;
    let source = x;
    while (source < from!) source += period;
    while (source > to!) source -= period;
    if (source < from!) continue;
    for (let y = 0; y < until; y += 1) {
      const at = y * width + x;
      const from = y * width + source;
      if (whole[at] === 255 || whole[from] !== 255 || once?.[from]) continue;
      grey[at] = before[y * width + source]!;
      usable[at] = 255;
    }
  }
};
