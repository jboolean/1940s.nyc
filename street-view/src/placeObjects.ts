import { readJson } from './block.ts';
import { readBuildings, type Building, type Front } from './buildings.ts';
import { savedFrontMarks } from './frontMarks.ts';
import { writeMarkers } from './markers.ts';
import {
  photographedFront,
  readMeasuredFront,
  settledPose,
} from './measuredFront.ts';
import { photosFile, streetsFile } from './paths.ts';
import { readFaces } from './faceViews.ts';
import type { FrontPose } from './camera.ts';
import { readThings } from './photoThings.ts';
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

const READER = { model: 'sonnet', effort: 'low' };

/** Puts the street objects into a scene and writes down every one of them. */
export const placeObjects = async (scene: Scene) => {
  const { block } = scene;
  const { project, parts, middle } = await readBuildings(block);
  const { streets } = await readJson<{
    streets: { acrossBlock?: number[] }[];
  }>(streetsFile(block));
  const acrossBlocks = streets.flatMap(({ acrossBlock }) => acrossBlock ?? []);
  const sightings: Sighting[] = [];
  const cameras = new Map<
    string,
    { pose: FrontPose; front: Pick<Front, 'left' | 'right' | 'normal'> }
  >();
  const lookFor = async (building: Building, fromBlock: number) => {
    const lot = building.lots[0]!;
    const measured = await readMeasuredFront(fromBlock, lot);
    const front = photographedFront(building);
    if (measured && front)
      cameras.set(measured.identifier, { pose: settledPose(measured), front });
  };
  for (const { buildings } of parts) {
    for (const building of buildings) await lookFor(building, block);
  }
  for (const other of acrossBlocks) {
    const { parts: across } = await readBuildings(other, project);
    for (const building of across.flatMap(({ buildings }) => buildings)) {
      await lookFor(building, other);
    }
  }
  // Step 8b knows the camera of nearly every photo, from all of its walls.
  const best = new Map<string, number>();
  for (const face of await readFaces(block)) {
    for (const { identifier, pose, fit, share } of face.views) {
      if (fit * share <= (best.get(identifier) ?? 0)) continue;
      best.set(identifier, fit * share);
      cameras.set(identifier, { pose, front: face });
    }
  }
  // Every photo counts, also those of lots that got no front of their own.
  const unread: string[] = [];
  for (const from of new Set([block, ...acrossBlocks])) {
    for (const { identifier, lot } of await readJson<Photo[]>(
      photosFile(from)
    )) {
      const items =
        (await readThings(identifier)) ??
        (await savedFrontMarks(READER, identifier))?.street?.items;
      if (!items) {
        unread.push(identifier);
        continue;
      }
      const seen = toSightings(items, { block: from, lot, identifier });
      const camera = cameras.get(identifier);
      sightings.push(
        ...(camera
          ? sightItems(seen, camera.pose, camera.front)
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
      await readSignRecord(block)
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
