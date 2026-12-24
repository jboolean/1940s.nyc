import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { readJson } from './block.ts';
import { readHouse } from './houseFile.ts';
import { withHouses, type HouseEntry } from './houses.ts';
import { houseFile, housesFile, sceneFile } from './paths.ts';
import type { Scene } from './scene.ts';

/** The fronts of a block that have a model, and where its file lies. */
export const readHouseList = async (block: number) =>
  existsSync(housesFile(block))
    ? readJson<HouseEntry[]>(housesFile(block))
    : [];

/** A block as the viewer shows it, with its modelled buildings in place. */
export const readScene = async (block: number): Promise<Scene> => {
  const scene = await readJson<Scene>(sceneFile(block));
  const entries = await readHouseList(block);
  const found = await Promise.all(
    entries
      .filter(({ model }) => existsSync(houseFile(model, 'house')))
      .map(async ({ model }) => {
        const file = await readFile(houseFile(model, 'house'));
        return [model, (await readHouse(new Uint8Array(file))).facts] as const;
      })
  );
  return withHouses(scene, entries, new Map(found));
};
