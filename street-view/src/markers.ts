/**
 * Every place in placements.jsonl in the scene's metres, for the viewer's
 * markers: also what has no model yet, which scene.json leaves out.
 */
import type { Position } from 'geojson';
import { readJson, writeJson } from './block.ts';
import { readBuildings } from './buildings.ts';
import type { ItemType } from './photoThings.ts';
import { readPlacements, readSightings } from './objectRecords.ts';
import { markersFile, streetsFile } from './paths.ts';
import type { PlanPoint } from './planMath.ts';

export type Marker = {
  id: string;
  type: ItemType;
  what: string;
  at: PlanPoint;
  basis: 'photo' | 'assumed';
  /** A photo that shows it. */
  photo: string | null;
};

export type Markers = {
  /** Sightings that should be placed and could not be: they have no place. */
  waiting: number;
  markers: Marker[];
};

const round = (metres: number) => Math.round(metres * 100) / 100;

export const writeMarkers = async (
  block: number,
  project: (point: Position) => PlanPoint
) => {
  const { streets } = await readJson<{
    streets: { acrossBlock?: number[] }[];
  }>(streetsFile(block));
  // As in placeObjects: a block across the street with records of its own
  // counts its waiting sightings itself.
  const sightings = await readSightings(block);
  for (const other of new Set(
    streets.flatMap(({ acrossBlock }) => acrossBlock ?? [])
  )) {
    if ((await readPlacements(other)).length === 0) {
      sightings.push(...(await readSightings(other)));
    }
  }
  const photos = new Map(
    sightings.flatMap(({ placement, identifier }) =>
      placement ? [[placement, identifier] as const] : []
    )
  );
  const markers = (await readPlacements(block))
    .filter(({ decision }) => decision === 'place')
    .map(({ id, type, what, lng, lat, basis }): Marker => {
      const [x, z] = project([lng, lat]);
      return {
        id,
        type,
        what,
        at: [round(x), round(z)],
        basis,
        photo: photos.get(id) ?? null,
      };
    });
  await writeJson(markersFile(block), {
    waiting: sightings.filter(({ outcome }) => outcome === 'waiting').length,
    markers,
  } satisfies Markers);
};

/** The same, for a block whose records are written already. */
export const rewriteMarkers = async (block: number) =>
  writeMarkers(block, (await readBuildings(block)).project);
