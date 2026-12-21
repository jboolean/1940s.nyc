import { existsSync } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fetchOnce } from './fetchOnce.ts';
import { PHOTO_DIR } from './paths.ts';

export type PhotoSize = 'full' | number;

export const photoFile = (identifier: string, size: PhotoSize = 'full') =>
  path.join(PHOTO_DIR, String(size), `${identifier}.jpg`);

export const downloadPhoto = (identifier: string) =>
  fetchOnce(
    `https://photos.1940s.nyc/jpg/${identifier}.jpg`,
    photoFile(identifier)
  );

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
