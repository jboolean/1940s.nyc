import sharp from 'sharp';
import type { Box } from './frontLayout.ts';
import { GRID_HEIGHT, GRID_WIDTH, type Point } from './camera.ts';
import { projectToPhoto, type FrontPose } from './camera.ts';
import { cv } from './openCv.ts';
import { photoFile } from './photoStore.ts';

/**
 * About what a tax photo resolves on a front across the street. The near end
 * of a front has more, the far end less.
 */
export const PIXELS_PER_METER = 100;

export type GreyImage = { data: Uint8Array; width: number; height: number };

/** Each photo shows several houses, so the last ones stay at hand. */
const KEPT_PHOTOS = 24;
const kept = new Map<string, Promise<GreyImage>>();

export const readGreyPhoto = (identifier: string): Promise<GreyImage> => {
  const photo = kept.get(identifier) ?? decode(identifier);
  kept.delete(identifier);
  kept.set(identifier, photo);
  if (kept.size > KEPT_PHOTOS) kept.delete(kept.keys().next().value!);
  return photo;
};

const decode = async (identifier: string): Promise<GreyImage> => {
  const { data, info } = await sharp(photoFile(identifier))
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

/**
 * Warps the part of a photo that shows a front into a straight-on view, true
 * to scale. The box is in metres, across from the front's left edge and down
 * from its top. Parts outside the photo come out black.
 */
export const flattenFront = (
  photo: GreyImage,
  pose: FrontPose,
  [left, top, right, bottom]: Box,
  width = Math.round((right - left) * PIXELS_PER_METER),
  height = Math.round((bottom - top) * PIXELS_PER_METER)
): GreyImage => {
  const corners = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ].map(([x, down]) => projectToPhoto(pose, [x!, pose.height - down!]));
  return warp(photo, corners, width, height);
};

/** Pulls the area between four grid points into a rectangle. */
export const warp = (
  photo: GreyImage,
  gridCorners: Point[],
  width: number,
  height: number
): GreyImage => {
  const corners = gridCorners.flatMap(([x, y]) => [
    (x / GRID_WIDTH) * photo.width,
    (y / GRID_HEIGHT) * photo.height,
  ]);

  const source = cv.matFromArray(
    photo.height,
    photo.width,
    cv.CV_8UC1,
    photo.data
  );
  const from = cv.matFromArray(4, 1, cv.CV_32FC2, corners);
  const to = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0,
    0,
    width,
    0,
    width,
    height,
    0,
    height,
  ]);
  const homography = cv.getPerspectiveTransform(from, to);
  const flat = new cv.Mat();
  try {
    cv.warpPerspective(
      source,
      flat,
      homography,
      new cv.Size(width, height),
      // Keeps edges sharper than the linear one, where pixels are few.
      cv.INTER_CUBIC
    );
    return { data: new Uint8Array(flat.data), width, height };
  } finally {
    [source, from, to, homography, flat].forEach((mat) => mat.delete());
  }
};
