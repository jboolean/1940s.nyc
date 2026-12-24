import { homedir } from 'node:os';
import path from 'node:path';

const PROJECT_DIR = path.resolve(import.meta.dirname, '..');

/** What the objects are, and which to make first. */
export const objectTypesFile = path.join(
  PROJECT_DIR,
  'data',
  'object-types.json'
);

/** Raw downloads. Lives outside the repository so no checkout can lose it. */
export const STORE_DIR =
  process.env.STREET_VIEW_STORE ??
  path.join(homedir(), 'Library/Application Support/1940s-street-view');

export const PHOTO_DIR =
  process.env.STREET_VIEW_PHOTOS ?? path.join(STORE_DIR, 'photos');

export const PROCESS_DIR = path.join(PROJECT_DIR, 'process');

export const blockDir = (block: number) =>
  path.join(PROJECT_DIR, 'data', `block-${block}`);

/** Street heights from the 1930 atlas, only where the ground has changed. */
export const heightsFile = (block: number) =>
  path.join(blockDir(block), 'heights.json');

/** What the photos show of the block's street signs. */
export const streetSignsFile = (block: number) =>
  path.join(blockDir(block), 'street-signs.json');

/** One line for each thing seen in the block's photos. */
export const sightingsFile = (block: number) =>
  path.join(blockDir(block), 'sightings.jsonl');

/** One line for each street object on the map around the block. */
export const placementsFile = (block: number) =>
  path.join(blockDir(block), 'placements.jsonl');

/** Made from the two files above, for searching. Safe to delete. */
export const objectsDbFile = path.join(STORE_DIR, 'objects.db');

/** Every answer a model ever gave about a photo, word for word. */
export const answersFile = (identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'answers', `${identifier}.jsonl`);

/** Answers to the questions of process/read-walls.md. */
export const photoReadingFile = (identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'photo-readings', `${identifier}.json`);

export const photosFile = (block: number) =>
  path.join(blockDir(block), 'photos.json');

export const locationsFile = (block: number) =>
  path.join(blockDir(block), 'locations.json');

export const outlinesFile = (block: number) =>
  path.join(blockDir(block), 'outlines.json');

export const recordsDir = (block: number) =>
  path.join(blockDir(block), 'records');

export const atlasImageFile = (block: number) =>
  path.join(STORE_DIR, 'atlas', `${block}.png`);

/** The atlas image's top left corner, in web map pixels. */
export const atlasOriginFile = (block: number) =>
  path.join(STORE_DIR, 'atlas', `${block}.json`);

export const cityDataFile = (
  block: number,
  dataset: 'footprints' | 'pluto' | 'heights'
) => path.join(STORE_DIR, 'city', `${block}-${dataset}.json`);

export const atlasTraceFile = (block: number) =>
  path.join(blockDir(block), 'atlas-trace.json');

export const outlineCheckFile = (block: number) =>
  path.join(STORE_DIR, 'checks', `${block}-outlines.png`);

export const promptFile = (job: string) =>
  path.join(PROCESS_DIR, `${job}.prompt.md`);

export const readPromptFile = path.join(PROCESS_DIR, 'read-photo.prompt.md');

/** One line per model call: what it was for and the tokens it used. */
export const usageLogFile = path.join(PROJECT_DIR, 'data', 'usage.jsonl');

export const readingFile = (reader: string, identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'readings', reader, `${identifier}.json`);

/** What the first reading of a photo listed on the street. */
export const frontMarksFile = (reader: string, identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'front-marks', reader, `${identifier}.json`);

export const streetsFile = (block: number) =>
  path.join(blockDir(block), 'streets.json');

export const sceneFile = (block: number) =>
  path.join(blockDir(block), 'scene.json');

/** A building modelled from its photo, baked by trial/bake.ts: shape, picture. */
export const houseFile = (name: string, kind: 'house' | 'webp') =>
  path.join(STORE_DIR, 'houses', `${name}.${kind}`);

/** Which fronts of a block have such a building; see src/houses.ts. */
export const housesFile = (block: number) =>
  path.join(blockDir(block), 'houses.json');

/** Downloaded surfaces and skies, with their sources and licenses. */
export const materialsFile = path.join(PROJECT_DIR, 'data', 'materials.json');

export const materialFile = (name: string) =>
  path.join(STORE_DIR, 'materials', name);

/** Heights and wall colours once read off the photos; step 9 keeps them. */
export const lotsFile = (block: number) =>
  path.join(blockDir(block), 'lots.json');

/** Where the camera of each photo stood, to put its objects on the map. */
export const camerasFile = (block: number) =>
  path.join(blockDir(block), 'cameras.json');

/** Views that a person chose. The others follow from the streets. */
export const viewsFile = path.join(PROJECT_DIR, 'data', 'views.json');

/** Set STREET_VIEW_VIEWS to keep the pictures of parallel jobs apart. */
export const viewImageFile = (name: string) =>
  path.join(
    process.env.STREET_VIEW_VIEWS ?? path.join(STORE_DIR, 'views'),
    `${name}.png`
  );
export const markersFile = (block: number) =>
  path.join(path.dirname(sceneFile(block)), 'markers.json');
