import sharp from 'sharp';
import { PIXELS_PER_METER } from './flattenFront.ts';
import type { Fit, Layer } from './wallLayers.ts';

/** Two photos of one wall are compared as small as this. */
const COARSE = 4;
const FINE = 8;
/** Light and shadow differ between photos; edges within this do not. */
const LOCAL_METERS = 1.3;
/** Alike enough to be the same wall at the same place. */
export const MIN_ALIKE = 0.3;
const MIN_OVERLAP_SQUARE_METERS = 8;

type Small = { grey: Float32Array; seen: Uint8Array; w: number; h: number };

const shrink = async (
  { grey, usable }: Layer,
  width: number,
  height: number,
  perMeter: number
): Promise<Small> => {
  const w = Math.max(4, Math.round((width / PIXELS_PER_METER) * perMeter));
  const h = Math.max(4, Math.round((height / PIXELS_PER_METER) * perMeter));
  const small = async (data: Uint8Array, blur: number | null) => {
    const image = sharp(data, { raw: { width, height, channels: 1 } }).resize(
      w,
      h,
      { fit: 'fill' }
    );
    return (blur ? sharp(await image.png().toBuffer()).blur(blur) : image)
      .greyscale()
      .raw()
      .toBuffer();
  };
  const [sharpOne, soft, seen] = await Promise.all([
    small(grey, null),
    small(grey, LOCAL_METERS * perMeter * 0.6),
    small(usable, null),
  ]);
  return {
    grey: Float32Array.from(sharpOne, (value, index) => value - soft[index]!),
    seen: Uint8Array.from(seen, (value) => (value > 230 ? 1 : 0)),
    w,
    h,
  };
};

/** Correlation of two small pictures, the other one moved by a fit. */
const alike = (own: Small, other: Small, fit: Fit, perMeter: number) => {
  let [n, a, b, aa, bb, ab] = [0, 0, 0, 0, 0, 0];
  const { w, h } = own;
  for (let y = 0; y < h; y += 1) {
    const from = Math.round(h - (h - y - 0.5) / fit.up - 0.5);
    if (from < 0 || from >= h) continue;
    for (let x = 0; x < w; x += 1) {
      const at = y * w + x;
      if (!own.seen[at]) continue;
      const u = Math.round((x + 0.5 - fit.shift * perMeter) / fit.along - 0.5);
      if (u < 0 || u >= w || !other.seen[from * w + u]) continue;
      const [p, q] = [own.grey[at]!, other.grey[from * w + u]!];
      n += 1;
      a += p;
      b += q;
      aa += p * p;
      bb += q * q;
      ab += p * q;
    }
  }
  if (n < MIN_OVERLAP_SQUARE_METERS * perMeter ** 2) return null;
  const size = Math.sqrt((aa - (a * a) / n) * (bb - (b * b) / n)) || 1;
  return (ab - (a * b) / n) / size;
};

const range = (from: number, to: number, step: number) =>
  Array.from(
    { length: Math.round((to - from) / step) + 1 },
    (_, index) => from + index * step
  );

/**
 * How one photo of a wall has to be moved to lie on another. Null where they
 * hardly overlap, so that there is nothing to compare.
 */
export const align = async (
  own: Layer,
  other: Layer,
  width: number,
  height: number
): Promise<(Fit & { alike: number }) | null> => {
  const search = async (
    perMeter: number,
    ups: number[],
    alongs: number[],
    shifts: number[]
  ) => {
    const [a, b] = await Promise.all(
      [own, other].map((layer) => shrink(layer, width, height, perMeter))
    );
    let best: (Fit & { alike: number }) | null = null;
    for (const up of ups)
      for (const along of alongs)
        for (const shift of shifts) {
          const value = alike(a!, b!, { up, along, shift }, perMeter);
          if (value === null) continue;
          // Windows repeat, so of two good fits the smaller move is right.
          const moved =
            Math.abs(shift) * 0.02 +
            Math.abs(Math.log(along)) * 0.25 +
            Math.abs(Math.log(up)) * 0.12;
          if (!best || value - moved > best.alike)
            best = { up, along, shift, alike: value - moved };
        }
    return best;
  };
  const rough = await search(
    COARSE,
    range(0.7, 1.45, 0.05),
    range(0.8, 1.25, 0.05),
    range(-3, 3, 0.25)
  );
  if (!rough || rough.alike < MIN_ALIKE * 0.6) return rough;
  return search(
    FINE,
    range(rough.up - 0.04, rough.up + 0.04, 0.01),
    range(rough.along - 0.04, rough.along + 0.04, 0.01),
    range(rough.shift - 0.2, rough.shift + 0.2, 0.1)
  );
};
