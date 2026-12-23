import { blockFromArgs, readJson, writeJson } from './block.ts';
import { sceneFile } from './paths.ts';
import { placeObjects } from './placeObjects.ts';
import type { Scene } from './scene.ts';

/** Places the objects of a finished block again, and leaves the rest alone. */
const file = sceneFile(blockFromArgs());
const scene = await readJson<Scene>(file);
await placeObjects(scene);
await writeJson(file, scene);
