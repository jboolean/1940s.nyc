import { existsSync } from 'node:fs';
import { readJson } from './block.ts';
import { readBuildings, type Front } from './buildings.ts';
import { writeMarkers } from './markers.ts';
import { camerasFile, photosFile, streetsFile } from './paths.ts';
import type { FrontPose } from './camera.ts';
import { listedItems, readThings } from './photoThings.ts';
import { planToMap } from './plan.ts';
import { savedDecisions, saveObjects } from './saveObjects.ts';
import type { Scene } from './scene.ts';
import {
  addLamps,
  placeItems,
  sightItems,
  toSightings,
  type Sighting,
} from './streetItems.ts';
import { readSignRecord } from './streetSigns.ts';
import type { Photo } from './types.ts';

/** A photo's camera, and the wall that its place is measured from. */
export type Cameras = Record<
  string,
  { pose: FrontPose } & Pick<Front, 'left' | 'right' | 'normal'>
>;

/** Puts the street objects into a scene and writes down every one of them. */
export const placeObjects = async (scene: Scene) => {
  const { block } = scene;
  const { project, parts, middle } = await readBuildings(block);
  const { streets } = await readJson<{
    streets: { acrossBlock?: number[] }[];
  }>(streetsFile(block));
  const acrossBlocks = streets.flatMap(({ acrossBlock }) => acrossBlock ?? []);
  const sightings: Sighting[] = [];
  const cameras = existsSync(camerasFile(block))
    ? await readJson<Cameras>(camerasFile(block))
    : {};
  const homes = new Set(
    parts.flatMap(({ buildings }) =>
      buildings
        .filter(
          ({ record }) =>
            record.reading.building.groundFloor.value === 'residential'
        )
        .map(({ lots }) => `${block}-${lots[0]!}`)
    )
  );
  // Every photo counts, also those of lots that got no front of their own.
  const unread: string[] = [];
  for (const from of new Set([block, ...acrossBlocks])) {
    for (const { identifier, lot } of await readJson<Photo[]>(
      photosFile(from)
    )) {
      const items =
        (await readThings(identifier)) ?? (await listedItems(identifier));
      if (!items) {
        unread.push(identifier);
        continue;
      }
      const seen = toSightings(items, { block: from, lot, identifier });
      const camera = cameras[identifier];
      sightings.push(
        ...(camera
          ? sightItems(seen, camera.pose, camera)
          : seen.map((sighting) =>
              sighting.outcome === 'waiting'
                ? {
                    ...sighting,
                    reason: 'the camera of this photo is not known',
                  }
                : sighting
            ))
      );
    }
  }
  const decisions = await savedDecisions(block, project, scene.streets);
  const { items: fromPhotos, seen } = placeItems(
    sightings,
    scene.streets,
    decisions.placed,
    decisions.leftOut
  );
  scene.items = await saveObjects({
    block,
    blocks: [block, ...acrossBlocks],
    toMap: planToMap(middle),
    sightings,
    seen,
    items: addLamps(
      fromPhotos,
      scene.streets,
      scene.buildings,
      await readSignRecord(block),
      homes
    ),
    kept: decisions.records,
    streets: scene.streets,
  });
  await writeMarkers(block, project);
  if (unread.length)
    console.warn(
      `${unread.length} photos were not read for objects: ${unread.join(', ')}`
    );
};
