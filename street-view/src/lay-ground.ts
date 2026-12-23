import { blockFromArgs, readJson, writeJson } from './block.ts';
import { layGround } from './layGround.ts';
import { sceneFile } from './paths.ts';
import type { Scene } from './scene.ts';

/** Gives a finished block its slopes again, and leaves the rest alone. */
const block = blockFromArgs();
const file = sceneFile(block);
const scene = await readJson<Scene>(file);
scene.ground = await layGround(block);
await writeJson(file, scene);
