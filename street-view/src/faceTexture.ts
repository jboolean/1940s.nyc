import sharp from 'sharp';
import { GRID_HEIGHT, GRID_WIDTH, projectToPhoto } from './camera.ts';
import { poseOn, type PlanCamera } from './planCamera.ts';
import { inside } from './planMath.ts';
import type { Wall } from './wallReading.ts';
import type { MapFace } from './wallViews.ts';

/**
 * A house looks the same in two photos. This lays the part of a photo that is
 * taken for a face flat, small and without its light, so that two photos can
 * be compared.
 */
const PER_METER = 7;
const LOWEST = 0.6;
const HIGHEST = 13;
/** Fewer photo pixels to a metre than this show nothing to compare. */
const MIN_PIXELS = 9;
/** How far two views of one house may be out of place, in metres. */
const PLAY = { across: 0.9, up: 0.9 };
/** Light changes slowly; only what changes within this far is kept. */
const LIGHT_METERS = 1.2;
const MIN_SHARED = 0.35;

export type GreyPhoto = { data: Uint8Array; width: number; height: number };
export type FaceTexture = {
  columns: number;
  rows: number;
  values: Float32Array;
  /** 1 where the wall shows. */
  mask: Uint8Array;
  filled: number;
};

export const readGrey = async (file: string): Promise<GreyPhoto> => {
  const { data, info } = await sharp(file)
    .resize({ width: GRID_WIDTH, height: GRID_HEIGHT, fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};

/** Means over a square around each cell, over the cells that show. */
const around = (
  values: Float32Array,
  mask: Uint8Array,
  columns: number,
  rows: number,
  reach: number
) => {
  const wide = columns + 1;
  const sums = new Float64Array(wide * (rows + 1));
  const counts = new Float64Array(wide * (rows + 1));
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < columns; x += 1) {
      const at = (y + 1) * wide + x + 1;
      const [up, left, both] = [at - wide, at - 1, at - wide - 1];
      const on = mask[y * columns + x]!;
      sums[at] =
        sums[up]! +
        sums[left]! -
        sums[both]! +
        (on ? values[y * columns + x]! : 0);
      counts[at] = counts[up]! + counts[left]! - counts[both]! + on;
    }
  const found = new Float32Array(values.length);
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < columns; x += 1) {
      const [x0, x1] = [
        Math.max(0, x - reach),
        Math.min(columns, x + reach + 1),
      ];
      const [y0, y1] = [Math.max(0, y - reach), Math.min(rows, y + reach + 1)];
      const over = (table: Float64Array) =>
        table[y1 * wide + x1]! -
        table[y0 * wide + x1]! -
        table[y1 * wide + x0]! +
        table[y0 * wide + x0]!;
      found[y * columns + x] = over(sums) / Math.max(1, over(counts));
    }
  return found;
};

export const textureOf = (
  photo: GreyPhoto,
  camera: PlanCamera,
  face: MapFace,
  wall: Wall
): FaceTexture | null => {
  const pose = poseOn(camera, face);
  const columns = Math.round(face.width * PER_METER);
  const rows = Math.round((HIGHEST - LOWEST) * PER_METER);
  const values = new Float32Array(columns * rows);
  const mask = new Uint8Array(columns * rows);
  let filled = 0;
  for (let column = 0; column < columns; column += 1) {
    const x = (column + 0.5) / PER_METER;
    const depth =
      (x - pose.across) * Math.sin(pose.yaw) + pose.away * Math.cos(pose.yaw);
    if (depth < 1) continue;
    const [here, next] = [x, x + 0.3].map((at) =>
      projectToPhoto(pose, [at, 3])
    );
    if (Math.abs(next![0] - here![0]) / 0.3 < MIN_PIXELS) continue;
    for (let row = 0; row < rows; row += 1) {
      const at = projectToPhoto(pose, [x, LOWEST + (row + 0.5) / PER_METER]);
      const [u, v] = [Math.round(at[0]), Math.round(at[1])];
      if (
        u < 12 ||
        v < 25 ||
        u >= photo.width - 12 ||
        v >= photo.height - 25 ||
        !inside(at, wall.outline)
      )
        continue;
      const cell = row * columns + column;
      values[cell] = photo.data[v * photo.width + u]!;
      mask[cell] = 1;
      filled += 1;
    }
  }
  if (filled < 250) return null;
  const reach = Math.round(LIGHT_METERS * PER_METER);
  const light = around(values, mask, columns, rows, reach);
  const off = values.map((value, at) => (mask[at] ? value - light[at]! : 0));
  const spread = around(
    off.map((value) => value * value),
    mask,
    columns,
    rows,
    reach
  );
  return {
    columns,
    rows,
    mask,
    filled,
    values: off.map((value, at) => value / Math.sqrt(spread[at]! + 40)),
  };
};

/** How alike two views of a face are, from -1 to 1, or null if they share little. */
export const likeness = (a: FaceTexture, b: FaceTexture) => {
  const [columns, rows] = [Math.min(a.columns, b.columns), a.rows];
  const least = MIN_SHARED * Math.min(a.filled, b.filled);
  let best: number | null = null;
  const [across, up] = [PLAY.across, PLAY.up].map((meters) =>
    Math.round(meters * PER_METER)
  );
  const compare = (dx: number, dy: number, step: number) => {
    let [n, ab, aa, bb] = [0, 0, 0, 0];
    for (let y = Math.max(0, -dy); y < Math.min(rows, rows - dy); y += 2)
      for (
        let x = Math.max(0, -dx);
        x < Math.min(columns, columns - dx);
        x += step
      ) {
        const i = y * a.columns + x;
        const j = (y + dy) * b.columns + x + dx;
        if (!a.mask[i] || !b.mask[j]) continue;
        const [p, q] = [a.values[i]!, b.values[j]!];
        n += 1;
        ab += p * q;
        aa += p * p;
        bb += q * q;
      }
    if (n * 2 * step < least || n * step < 120) return null;
    return ab / Math.sqrt(aa * bb || 1);
  };
  // First in steps of two, then around the best.
  let [atX, atY] = [0, 0];
  const attempt = (dx: number, dy: number, step: number) => {
    const found = compare(dx, dy, step);
    if (found !== null && (best === null || found > best))
      [best, atX, atY] = [found, dx, dy];
  };
  for (let dx = -across!; dx <= across!; dx += 2)
    for (let dy = -up!; dy <= up!; dy += 2) attempt(dx, dy, 3);
  if (best === null) return null;
  const [midX, midY] = [atX, atY];
  best = compare(midX, midY, 1);
  for (const dx of [-1, 0, 1])
    for (const dy of [-1, 0, 1]) if (dx || dy) attempt(midX + dx, midY + dy, 1);
  return best as number | null;
};
