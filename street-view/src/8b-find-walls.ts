import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import { readBuildings } from './buildings.ts';
import { readCorrections } from './corrections.ts';
import { GRID_HEIGHT, GRID_WIDTH, type Point } from './camera.ts';
import {
  pixelsAlong,
  type FaceRecord,
  type FaceView,
  type WallsRecord,
} from './faceViews.ts';
import { knownCameras, mapFaces, type BlockBuilding } from './mapFaces.ts';
import { photosFile, streetsFile, wallCheckFile, wallsFile } from './paths.ts';
import { photoFile } from './photoStore.ts';
import { inside } from './planMath.ts';
import type { Photo } from './types.ts';
import { addressRanges, doubtsOf, type Doubt } from './wallEvidence.ts';
import { readSigns, readWalls } from './wallReading.ts';
import { findWalls, roofFits, projectFace, type MapFace } from './wallViews.ts';

/**
 * Finds every wall of every photo on the map, so that step 9 can use each
 * photo for all the buildings it shows. Asks no model.
 */
const block = blockFromArgs();
const { project, parts } = await readBuildings(block);
const { streets } = await readJson<{ streets: { acrossBlock?: number }[] }>(
  streetsFile(block)
);
const across = [
  ...new Set(streets.flatMap(({ acrossBlock }) => acrossBlock ?? [])),
];
const all: BlockBuilding[] = parts.flatMap(({ buildings }) =>
  buildings.map((building) => ({ block, building }))
);
for (const other of across) {
  const { parts: found } = await readBuildings(other, project);
  all.push(
    ...found.flatMap(({ buildings }) =>
      buildings.map((building) => ({ block: other, building }))
    )
  );
}

const STEP_METERS = 0.25;
/** The wall's top above each place along the face, or null beside it. */
const topsOf = (shown: Point[], width: number) => {
  const tops: number[] = [];
  for (let x = STEP_METERS / 2; x < width; x += STEP_METERS) {
    const heights = shown.flatMap(([ax, ay], index) => {
      const [bx, by] = shown.at(index - 1)!;
      return ax === bx || (ax - x) * (bx - x) > 0
        ? []
        : [ay + ((by - ay) * (x - ax)) / (bx - ax)];
    });
    if (heights.length > 0) tops.push(Math.max(...heights));
  }
  return tops;
};

/** Where the board's arrow points: the middle of the highest corners. */
const arrowOf = (outline: Point[]) => {
  const top = Math.min(...outline.map(([, y]) => y));
  const xs = outline.filter(([, y]) => y < top + 8).map(([x]) => x);
  return (Math.min(...xs) + Math.max(...xs)) / 2;
};

const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const shareOf = (shown: Point[], width: number, foot: number, top: number) => {
  let [seen, count] = [0, 0];
  for (let x = STEP_METERS; x < width; x += STEP_METERS)
    for (let y = foot + STEP_METERS; y < top; y += STEP_METERS) {
      count += 1;
      if (inside([x, y], shown)) seen += 1;
    }
  return seen / Math.max(1, count);
};

const faces = await mapFaces(all);
const cameras = await knownCameras(all);
const doubtful = new Set<FaceView>();
const found = new Map<string, FaceView[]>();
const lost: string[] = [];
const corrections = await Promise.all([block, ...across].map(readCorrections));
const leftOut = new Set(
  corrections.flatMap(({ leaveOut = [] }) => leaveOut.map(({ photo }) => photo))
);
const knownWalls = corrections.flatMap(({ knownWalls: known = [] }) => known);
const photos = (
  await Promise.all(
    [block, ...across].map(async (from) =>
      (await readJson<Photo[]>(photosFile(from))).map((photo) => ({
        ...photo,
        block: from,
      }))
    )
  )
).flat();
const ranges = addressRanges(photos);
const doubts: Doubt[] = [];
const unread: string[] = [];
const pictures: Buffer[] = [];

const drawCheck = async (identifier: string, outlines: Point[][]) => {
  const scale = 0.5;
  const size = { width: GRID_WIDTH * scale, height: GRID_HEIGHT * scale };
  const points = (ring: Point[]) =>
    ring.map((at) => at.map((v) => (v * scale).toFixed(1)).join()).join(' ');
  const shapes = outlines
    .map(
      (ring) =>
        `<polygon points="${points(ring)}" fill="none" stroke="yellow" stroke-width="2"/>`
    )
    .concat(
      [...found].flatMap(([key, views]) => {
        const face = faces.find((one) => one.key === key)!;
        const view = views.find((one) => one.identifier === identifier);
        const quad =
          view && projectFace(view.pose, face.width, face.height, face.foot);
        if (!quad) return [];
        const [x, y] = [0, 1].map(
          (axis) => quad.reduce((sum, at) => sum + at[axis]!, 0) * scale * 0.25
        );
        return [
          `<polygon points="${points(quad)}" fill="#f0f2" stroke="magenta" stroke-width="2"/><text x="${x! - 40}" y="${y}" fill="cyan" font-size="13">${key}</text>`,
        ];
      })
    );
  return sharp(photoFile(identifier))
    .resize({ ...size, fit: 'fill' })
    .toColourspace('srgb')
    .composite([
      {
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}">${shapes.join('')}<text x="5" y="742" fill="white" font-size="16">${identifier.slice(-11)}</text></svg>`
        ),
      },
    ])
    .jpeg({ quality: 80 })
    .toBuffer();
};

for (const from of [block, ...across]) {
  for (const { identifier, lot, street } of await readJson<Photo[]>(
    photosFile(from)
  )) {
    if (leftOut.has(identifier)) continue;
    const reading = await readWalls(identifier);
    if (!reading) {
      unread.push(identifier);
      continue;
    }
    const own = faces.filter(
      (face: MapFace) =>
        face.street &&
        face.building.lots.includes(lot) &&
        face.key.startsWith(`${from}-`)
    );
    const board = reading.free.find(({ type }) => /board/i.test(type));
    const xs = board?.outline.map(([x]) => x);
    const boardAt = xs ? (Math.min(...xs) + Math.max(...xs)) / 2 : null;
    const arrowAt = board ? arrowOf(board.outline) : null;
    const known = Object.fromEntries(
      Object.entries(
        knownWalls.find(({ photo }) => photo === identifier)?.walls ?? {}
      ).map(([id, keys]) => [id, keys.map((key) => `${from}-${key}`)])
    );
    const result = findWalls(
      identifier,
      reading.walls,
      boardAt,
      own,
      street,
      faces,
      cameras.find((camera) => camera.identifier === identifier) ?? null,
      known
    );
    if (!result) {
      lost.push(identifier);
      continue;
    }
    // What a person has checked is not asked about again.
    doubts.push(
      ...doubtsOf(
        identifier,
        reading.walls,
        await readSigns(identifier, reading.walls),
        result.views,
        faces,
        ranges,
        arrowAt,
        own
      ).filter(({ wall }) => !known[wall!])
    );
    const { width: photoWidth = GRID_WIDTH } = await sharp(
      photoFile(identifier)
    ).metadata();
    for (const [key, { wall, pose, fit, shown }] of result.views) {
      const face = faces.find((one) => one.key === key)!;
      const view: FaceView = {
        identifier,
        wall: wall.id,
        pose,
        fit,
        shown,
        cut: wall.cut,
        pixels: pixelsAlong(pose, face.width, face.height, photoWidth),
        share: shareOf(
          shown,
          face.width,
          face.foot,
          median(topsOf(shown, face.width))
        ),
      };
      if (face.street && !known[wall.id] && !roofFits(wall, pose, face))
        doubtful.add(view);
      found.set(key, [...(found.get(key) ?? []), view]);
    }
    pictures.push(
      await drawCheck(
        identifier,
        reading.walls.map(({ outline }) => outline)
      )
    );
  }
}

/** The city's roof height holds, unless the photos differ this much. */
const MAX_HEIGHT_ERROR = 0.2;
const heightOf = (face: MapFace, views: FaceView[]) => {
  const tops = views
    .filter(({ cut, share }) => !cut.includes('top') && share > 0.4)
    .toSorted((a, b) => b.fit * b.pixels - a.fit * a.pixels)
    .slice(0, 3)
    .map(({ shown }) => median(topsOf(shown, face.width)))
    .filter((top) => top > 2.5);
  if (tops.length === 0) return { height: face.height, isMeasured: false };
  const height = median(tops);
  return face.isHeightKnown &&
    Math.abs(height / face.height - 1) < MAX_HEIGHT_ERROR
    ? { height: face.height, isMeasured: true }
    : { height, isMeasured: true };
};

const records = faces.map((face): FaceRecord => {
  const all = found.get(face.key) ?? [];
  // A view with its roof at the wrong height counts only if it is the only one.
  const sound = all.filter((view) => !doubtful.has(view));
  const views = sound.length > 0 ? sound : all;
  const { height, isMeasured } = heightOf(face, views);
  const { key, street, width, foot, left, right, normal } = face;
  return {
    key,
    street,
    width,
    height,
    isHeightMeasured: isMeasured,
    foot,
    left,
    right,
    normal,
    views,
  };
});
/** Metres to the millimetre, so that the file stays small and readable. */
const rounded = JSON.parse(
  JSON.stringify({
    faces: records,
    lost,
    doubts,
  } satisfies WallsRecord & { doubts: Doubt[] }),
  (_, value: unknown) =>
    typeof value === 'number' ? Math.round(value * 1e4) / 1e4 : value
) as WallsRecord;
await writeJson(wallsFile(block), rounded);

const COLUMNS = 4;
const PER_SHEET = COLUMNS * 2;
await mkdir(path.dirname(wallCheckFile(block, 0)), { recursive: true });
for (let from = 0; from < pictures.length; from += PER_SHEET) {
  const sheet = wallCheckFile(block, from / PER_SHEET);
  await sharp({
    create: { width: 2000, height: 1500, channels: 3, background: 'black' },
  })
    .composite(
      pictures.slice(from, from + PER_SHEET).map((input, index) => ({
        input,
        left: 500 * (index % COLUMNS),
        top: 750 * Math.floor(index / COLUMNS),
      }))
    )
    .jpeg({ quality: 80 })
    .toFile(sheet);
  console.log(`Check ${sheet}`);
}
const fronts = records.filter(({ street }) => street);
const unseen = fronts.filter(({ views }) => views.length === 0);
console.log(
  `${pictures.length} photos show ${fronts.length - unseen.length} of ${fronts.length} street fronts and ${records.filter(({ street, views }) => !street && views.length > 0).length} bare walls`
);
if (unseen.length)
  console.log(`In no photo: ${unseen.map(({ key }) => key).join(', ')}`);
for (const { photo, wall, why } of doubts)
  console.warn(`CHECK ${photo} wall ${wall}: ${why}`);
if (lost.length)
  console.warn(`CHECK their place was not found: ${lost.join(', ')}`);
if (unread.length) {
  console.error(`Not read yet, run step 6: ${unread.join(', ')}`);
  process.exitCode = 1;
}
