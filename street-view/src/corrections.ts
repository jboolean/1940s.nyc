import path from 'node:path';
import { readJson } from './block.ts';
import { blockDir } from './paths.ts';

export type HouseCorrection = {
  lot: number;
  which: string;
  why: string;
  wrong: ('record' | 'front')[];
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
};

export const readCorrections = (block: number) =>
  readJson<Corrections>(path.join(blockDir(block), 'corrections.json'));

/** Answers about a corrected lot are saved apart from the first ones. */
export const answerName = (identifier: string, isChecked: boolean) =>
  isChecked ? `${identifier}-checked` : identifier;
