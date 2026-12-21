import type { MultiPolygon, Polygon, Position } from 'geojson';
import sharp from 'sharp';
import { toWorldPixel } from './mapProjection.ts';

/** The atlas is searched at a quarter of its size, in steps of one pixel. */
const SCALE = 1 / 4;
/** About 7 m, twice the misplacement seen so far. */
const MAX_SHIFT = 60;

export type PixelShift = [number, number];

/**
 * Finds how far the atlas sits from the city's modern footprints.
 * Buildings are printed pink on a buff ground, so the best shift is the one
 * that puts the most colour inside the surviving buildings and the least
 * outside them.
 *
 * @returns the shift that moves an atlas pixel to its true position
 */
export const alignAtlas = async (
  atlasImage: string,
  origin: [number, number],
  buildings: (Polygon | MultiPolygon)[]
): Promise<PixelShift> => {
  const { width, height } = await sharp(atlasImage).metadata();
  const size = {
    width: Math.round(width * SCALE),
    height: Math.round(height * SCALE),
  };
  const colors = await sharp(atlasImage)
    .resize(size)
    .removeAlpha()
    .raw()
    .toBuffer();
  const pinkness = new Float32Array(size.width * size.height).map(
    (_, index) => colors[index * 3]! - colors[index * 3 + 1]!
  );
  const mean = pinkness.reduce((sum, value) => sum + value) / pinkness.length;

  const toImage = (position: Position) => {
    const [x, y] = toWorldPixel(position);
    return `${(x - origin[0]) * SCALE},${(y - origin[1]) * SCALE}`;
  };
  const paths = buildings.map(({ type, coordinates }) =>
    (type === 'Polygon' ? [coordinates] : coordinates)
      .flat()
      .map((ring) => `M${ring.map(toImage).join('L')}Z`)
      .join('')
  );
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}"><path fill-rule="evenodd" d="${paths.join('')}"/></svg>`
    )
  )
    .extractChannel('alpha')
    .raw()
    .toBuffer();
  const inside = [...mask.entries()].filter(([, alpha]) => alpha > 0);

  let best: PixelShift = [0, 0];
  let bestScore = -Infinity;
  const reach = MAX_SHIFT * SCALE;
  for (let dx = -reach; dx <= reach; dx += 1) {
    for (let dy = -reach; dy <= reach; dy += 1) {
      let score = 0;
      for (const [index] of inside) {
        const x = (index % size.width) - dx;
        const y = Math.floor(index / size.width) - dy;
        if (x < 0 || y < 0 || x >= size.width || y >= size.height) continue;
        score += pinkness[y * size.width + x]! - mean;
      }
      if (score > bestScore) {
        bestScore = score;
        best = [dx / SCALE, dy / SCALE];
      }
    }
  }
  return best;
};
