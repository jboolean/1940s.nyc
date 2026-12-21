import sharp from 'sharp';
import { GRID_HEIGHT, GRID_WIDTH, type Point } from './camera.ts';
import type { Quad } from './frontPose.ts';
import { cv } from './openCv.ts';
import { photoFile } from './photoStore.ts';

/** Lines are sought at twice the grid's scale, for finer angles. */
const SCALE = 2;
const CANNY_THRESHOLDS = [60, 160] as const;
const MIN_LENGTH = 45 * SCALE;
const MAX_GAP = 3 * SCALE;
const MIN_VOTES = 50;
const MAX_LINES = 250;

export type Line = { from: Point; to: Point };

/** Straight edges on a wall: sills, lintels, cornices and window jambs. */
export const findWallLines = async (
  identifier: string,
  corners: Quad
): Promise<Line[]> => {
  const width = GRID_WIDTH * SCALE;
  const height = GRID_HEIGHT * SCALE;
  const { data } = await sharp(photoFile(identifier))
    .resize({ width, height, fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const photo = cv.matFromArray(height, width, cv.CV_8UC1, data);
  const edges = new cv.Mat();
  const mask = cv.Mat.zeros(height, width, cv.CV_8UC1);
  const outline = cv.matFromArray(
    corners.length,
    1,
    cv.CV_32SC2,
    corners.flat().map((value) => Math.round(value * SCALE))
  );
  const found = new cv.Mat();
  try {
    cv.Canny(photo, edges, ...CANNY_THRESHOLDS);
    cv.fillConvexPoly(mask, outline, new cv.Scalar(255));
    cv.bitwise_and(edges, mask, edges);
    cv.HoughLinesP(
      edges,
      found,
      1,
      Math.PI / 720,
      MIN_VOTES,
      MIN_LENGTH,
      MAX_GAP
    );
    const lines: Line[] = [];
    const COORDINATES = 4;
    for (let at = 0; at < found.data32S.length; at += COORDINATES) {
      const [x1, y1, x2, y2] = found.data32S.subarray(at, at + COORDINATES);
      lines.push({
        from: [x1! / SCALE, y1! / SCALE],
        to: [x2! / SCALE, y2! / SCALE],
      });
    }
    const length = ({ from, to }: Line) =>
      Math.hypot(to[0] - from[0], to[1] - from[1]);
    return lines.toSorted((a, b) => length(b) - length(a)).slice(0, MAX_LINES);
  } finally {
    [photo, edges, mask, outline, found].forEach((mat) => mat.delete());
  }
};
