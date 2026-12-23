import { existsSync } from 'node:fs';
import { readJson } from './block.ts';
import { GRID_WIDTH, projectToPhoto, type FrontPose } from './camera.ts';
import { wallsFile } from './paths.ts';
import type { Point } from './camera.ts';

/** One photo's view of one face, as step 8b saves it. */
export type FaceView = {
  identifier: string;
  /** The wall's number in the reading of the photo. */
  wall: number;
  pose: FrontPose;
  fit: number;
  /** The outline on the face: metres across and up from its bottom left. */
  shown: Point[];
  /** Ends where the picture stops or something covers the wall. */
  cut: ('left' | 'right' | 'top' | 'bottom')[];
  /** Photo pixels for a metre along the wall, where it has the fewest. */
  pixels: number;
  /** The share of the face that the outline covers. */
  share: number;
};

export type FaceRecord = {
  key: string;
  street: string | null;
  width: number;
  /** The usual height of the wall's top, over all photos. */
  height: number;
  isHeightMeasured: boolean;
  foot: number;
  left: [number, number];
  right: [number, number];
  normal: [number, number];
  views: FaceView[];
};

export type WallsRecord = {
  faces: FaceRecord[];
  /** Photos whose place could not be worked out. */
  lost: string[];
};

export const readFaces = async (block: number) =>
  existsSync(wallsFile(block))
    ? (await readJson<WallsRecord>(wallsFile(block))).faces
    : [];

/** How much a view is worth against the others of the same face. */
export const worthOf = ({ pixels, share, fit }: FaceView) =>
  Math.min(pixels, 130) * share * Math.sqrt(fit);

/** Photo pixels for a metre along a wall, at the end where it has fewer. */
export const pixelsAlong = (
  pose: FrontPose,
  width: number,
  height: number,
  photoWidth: number
) => {
  const at = (from: number) => {
    const [a, b] = [from, from + 1].map((x) =>
      projectToPhoto(pose, [x, height / 2])
    );
    return Math.hypot(b![0] - a![0], b![1] - a![1]);
  };
  return (
    (Math.min(at(0), at(Math.max(0, width - 1))) * photoWidth) / GRID_WIDTH
  );
};
