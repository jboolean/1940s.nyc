import { existsSync } from 'node:fs';
import path from 'node:path';
import { readJson } from './block.ts';
import type { Box } from './frontLayout.ts';
import type { Quad } from './frontPose.ts';
import { blockDir } from './paths.ts';

export type HouseCorrection = {
  lot: number;
  which: string;
  why: string;
  wrong: ('record' | 'front')[];
};

/** A corner lot that is open to both its streets, as a filling station is. */
export type OpenLot = {
  lot: number;
  why: string;
  /** Of the low building along the two party lines, in metres. */
  depth: number;
  /**
   * The building's two faces in the lot's photo, from left to right, each as
   * four grid points from the top left clockwise.
   */
  faces: [Quad, Quad];
  /** What stands before them, in grid units. */
  obstacles: Box[];
};

/** Facts about single lots that the sources get wrong, each with a reason. */
export type Corrections = {
  /** The street a corner building's photo shows, if not its address. */
  photoFronts: { lot: number; street: string; why: string }[];
  /**
   * Which building a lot's photo is of, where the reader took a neighbour or
   * two houses as one, and which answers have to be asked for again.
   */
  houses: HouseCorrection[];
  /** Lots that one building covers, with the lot that was photographed. */
  sameBuilding: { lots: number[]; photoLot: number; why: string }[];
  /** Lots under one roof that keep a front each; the first gives the height. */
  sameHeight?: { lots: number[]; why: string }[];
  openLots?: OpenLot[];
  /**
   * The street along a side of the block that no photo's address names, with
   * lots that all stand on it.
   */
  sideStreets?: { lots: number[]; street: string; why: string }[];
  /** Houses on the atlas that were gone when the photos were taken. */
  cleared?: { lots: number[]; why: string }[];
  /** Storeys that the reader got wrong, or could not see in the lot's photo. */
  floors?: { lot: number; floors: number; why: string }[];
  /** Photos filed under the wrong lot, or taken when the lot had changed. */
  leaveOut?: { photo: string; why: string }[];
  /**
   * Which houses a wall in a photo is of, where the match went wrong. Taken
   * from what can be read in the photo, such as house numbers. The faces are
   * keys of walls.json without the block; an empty list leaves the wall out.
   */
  knownWalls?: {
    photo: string;
    walls: Record<string, string[]>;
    why: string;
  }[];
  /**
   * Ramps that the city's heights count as ground, and that rise too gently to
   * be found by themselves: plan metres, and the city's metres above which a
   * height in the box is the ramp.
   */
  ramps?: {
    from: [number, number];
    to: [number, number];
    above: number;
    why: string;
  }[];
  /** Fronts marked too high, with the metres from there down to the roof. */
  roofLines?: { lot: number; drop: number; why: string }[];
};

/** A new block has no corrections yet. */
export const readCorrections = async (block: number): Promise<Corrections> => {
  const file = path.join(blockDir(block), 'corrections.json');
  return existsSync(file)
    ? readJson<Corrections>(file)
    : { photoFronts: [], houses: [], sameBuilding: [] };
};

/** Answers about a corrected lot are saved apart from the first ones. */
export const answerName = (identifier: string, isChecked: boolean) =>
  isChecked ? `${identifier}-checked` : identifier;
