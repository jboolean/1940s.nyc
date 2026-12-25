import { existsSync } from 'node:fs';
import { link, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fetchOnce } from './fetchOnce.ts';
import { PHOTO_DIR } from './paths.ts';

export type PhotoSize = 'full' | number;

export const photoFile = (identifier: string, size: PhotoSize = 'full') =>
  path.join(PHOTO_DIR, String(size), `${identifier}.jpg`);

/**
 * About one photo in a hundred is wide, and every step counts places on an
 * upright frame, 2 to 3. A wide one gets black above and below, so that nothing
 * is squeezed and its middle stays the middle. The original is kept in `wide/`.
 */
export const standUpright = async (file: string) => {
  const { width, height } = await sharp(file).metadata();
  if (width <= height) return;
  const original = path.join(
    path.dirname(path.dirname(file)),
    'wide',
    path.basename(file)
  );
  await mkdir(path.dirname(original), { recursive: true });
  if (!existsSync(original)) await link(file, original);
  const black = Math.round(width * 1.5) - height;
  const partFile = `${file}.part`;
  await sharp(original)
    .extend({
      top: Math.floor(black / 2),
      bottom: Math.ceil(black / 2),
      background: '#000',
    })
    .jpeg({ quality: 95 })
    .toFile(partFile);
  await rename(partFile, file);
};

export const downloadPhoto = async (identifier: string) => {
  const file = photoFile(identifier);
  const fetched = await fetchOnce(
    `https://photos.1940s.nyc/jpg/${identifier}.jpg`,
    file
  );
  await standUpright(file);
  return fetched;
};

/** Makes a smaller copy, `width` pixels wide, from the stored original. */
export const resizePhoto = async (identifier: string, width: number) => {
  const file = photoFile(identifier, width);
  if (existsSync(file)) return file;
  await mkdir(path.dirname(file), { recursive: true });
  const partFile = `${file}.part`;
  await sharp(photoFile(identifier)).resize({ width }).jpeg().toFile(partFile);
  await rename(partFile, file);
  return file;
};
