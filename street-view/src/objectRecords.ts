import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ItemType, StreetItem } from './photoThings.ts';
import { objectTypesFile, placementsFile, sightingsFile } from './paths.ts';

/**
 * What became of a thing seen in a photo.
 * - placed: it stands on the map by itself
 * - joined: another photo shows the same thing, and that one was placed
 * - waiting: it should be placed, and could not be. `reason` says why
 * - ignored: not wanted in the scene. It is kept, in case that changes
 */
export type Outcome = 'placed' | 'joined' | 'waiting' | 'ignored';

/** One thing seen in one photo. */
export type SightingRecord = {
  id: string;
  identifier: string;
  block: number;
  lot: number;
  type: ItemType;
  what: string;
  /** Left, top, right, bottom in the photo, on the grid of 1000 by 1500. */
  box: StreetItem['box'];
  outcome: Outcome;
  reason: string | null;
  placement: string | null;
};

/** One thing at one place on the map. */
export type PlacementRecord = {
  id: string;
  type: ItemType;
  what: string;
  lng: number;
  lat: number;
  street: string | null;
  side: 'near' | 'far' | null;
  /** From a photo, or put there because every street had one. */
  basis: 'photo' | 'assumed';
  /** Whatever was not decided by code is kept when the block is built again. */
  decidedBy: 'code' | 'agent' | 'owner';
  /** `leave-out` keeps code from placing this type here again. */
  decision: 'place' | 'leave-out';
  why: string | null;
};

export type ObjectType = {
  type: ItemType;
  /** Which to make first. Null for what is never placed. */
  order: number | null;
  state: 'built' | 'plain' | 'missing' | 'off' | 'elsewhere' | 'not wanted';
  note: string | null;
};

export const readObjectTypes = async () =>
  JSON.parse(await readFile(objectTypesFile, 'utf8')) as ObjectType[];

const readLines = async <T>(file: string): Promise<T[]> =>
  existsSync(file)
    ? (await readFile(file, 'utf8'))
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as T)
    : [];

/** One record on each line, in order, so that a change shows as one line. */
const writeLines = async (file: string, records: { id: string }[]) => {
  await mkdir(path.dirname(file), { recursive: true });
  const lines = records
    .toSorted((a, b) => (a.id < b.id ? -1 : 1))
    .map((record) => JSON.stringify(record) + '\n');
  await writeFile(file, lines.join(''));
};

export const readSightings = (block: number) =>
  readLines<SightingRecord>(sightingsFile(block));
export const readPlacements = (block: number) =>
  readLines<PlacementRecord>(placementsFile(block));

export const writeSightings = (block: number, records: SightingRecord[]) =>
  writeLines(sightingsFile(block), records);
export const writePlacements = (block: number, records: PlacementRecord[]) =>
  writeLines(placementsFile(block), records);
