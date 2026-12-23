import { homedir } from 'node:os';
import path from 'node:path';

const PROJECT_DIR = path.resolve(import.meta.dirname, '..');

/** Raw downloads. Lives outside the repository so no checkout can lose it. */
export const STORE_DIR =
  process.env.STREET_VIEW_STORE ??
  path.join(homedir(), 'Library/Application Support/1940s-street-view');

export const PHOTO_DIR =
  process.env.STREET_VIEW_PHOTOS ?? path.join(STORE_DIR, 'photos');

export const PROCESS_DIR = path.join(PROJECT_DIR, 'process');

export const blockDir = (block: number) =>
  path.join(PROJECT_DIR, 'data', `block-${block}`);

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

export const cityDataFile = (block: number, dataset: 'footprints' | 'pluto') =>
  path.join(STORE_DIR, 'city', `${block}-${dataset}.json`);

export const atlasTraceFile = (block: number) =>
  path.join(blockDir(block), 'atlas-trace.json');

export const outlineCheckFile = (block: number) =>
  path.join(STORE_DIR, 'checks', `${block}-outlines.png`);

export const readPromptFile = path.join(PROCESS_DIR, 'read-photo.prompt.md');

/** One line per model call: what it was for and the tokens it used. */
export const usageLogFile = path.join(PROJECT_DIR, 'data', 'usage.jsonl');

export const truthFile = path.join(PROJECT_DIR, 'data', 'truth.json');

export const streetTruthFile = path.join(
  PROJECT_DIR,
  'data',
  'street-truth.json'
);

export const readingFile = (reader: string, identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'readings', reader, `${identifier}.json`);

export const markFrontPromptFile = path.join(
  PROCESS_DIR,
  'mark-front.prompt.md'
);

export const frontMarksFile = (reader: string, identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'front-marks', reader, `${identifier}.json`);

export const layOutFrontPromptFile = path.join(
  PROCESS_DIR,
  'lay-out-front.prompt.md'
);

export const frontLayoutFile = (reader: string, identifier: string) =>
  path.join(PROJECT_DIR, 'data', 'front-layouts', reader, `${identifier}.json`);

export const sceneFile = (block: number) =>
  path.join(blockDir(block), 'scene.json');

/** Made from the photos, so it stays with them, out of the repository. */
export const frontImageFile = (id: string, version: 'photo' | 'stoop') =>
  path.join(STORE_DIR, 'fronts', `${id}.${version}.jpg`);

/** Downloaded surfaces and skies, with their sources and licenses. */
export const materialsFile = path.join(PROJECT_DIR, 'data', 'materials.json');

export const materialFile = (name: string) =>
  path.join(STORE_DIR, 'materials', name);

/** Windows and doors chosen from the photos, for drawn fronts. */
export const windowStockFile = path.join(
  PROJECT_DIR,
  'data',
  'window-stock.json'
);

export const compareImageFile = (block: number, lot: number) =>
  path.join(STORE_DIR, 'compare', `${block}-${lot}.jpg`);

/** Views that a person chose. The others follow from the streets. */
export const viewsFile = path.join(PROJECT_DIR, 'data', 'views.json');

/** Set STREET_VIEW_VIEWS to keep the pictures of parallel jobs apart. */
export const viewImageFile = (name: string) =>
  path.join(
    process.env.STREET_VIEW_VIEWS ?? path.join(STORE_DIR, 'views'),
    `${name}.png`
  );
