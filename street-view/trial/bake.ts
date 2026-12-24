/**
 * Turns models of the trial into what the walkable street loads: one joined
 * shape and one grey picture each, about 1 MB together.
 * Usage: node trial/bake.ts <name> [more names]
 * Files go to $STREET_VIEW_STORE/houses/<name>.house and <name>.webp
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {
  writeHouse,
  type HouseFacts,
  type HouseShape,
} from '../src/houseFile.ts';
import { houseFile, STORE_DIR } from '../src/paths.ts';
import { openModel } from './open.ts';

const PATIENCE = 300_000;
const QUALITY = 88;

type Baked = {
  facts: Omit<HouseFacts, 'name' | 'photos'>;
  shape: Record<keyof HouseShape, number[]>;
  image: string;
  said: Record<string, number>;
};

const names = process.argv.slice(2);
if (names.length === 0) throw new Error('Pass the name of a model');
await mkdir(path.dirname(houseFile('', 'house')), { recursive: true });
for (const name of names) {
  const { page, close } = await openModel(name, path.join(STORE_DIR, 'cache'));
  await page.addScriptTag({ type: 'module', url: '/bakePage.ts' });
  await page.waitForSelector('body[data-baked]', {
    timeout: PATIENCE,
    state: 'attached',
  });
  const { facts, shape, image, said } = await page.evaluate(
    () => (window as unknown as { baked: Baked }).baked
  );
  await close();
  const { photos } = (await import(`./${name}/model.ts`)) as {
    photos: { id: string }[];
  };
  const house = await writeHouse(
    { name, ...facts, photos: photos.map(({ id }) => id) },
    {
      position: Float32Array.from(shape.position),
      normal: Int8Array.from(shape.normal),
      uv: Uint16Array.from(shape.uv),
      tone: Uint8Array.from(shape.tone),
      index: Uint32Array.from(shape.index),
    }
  );
  await writeFile(houseFile(name, 'house'), house);
  const picture = await sharp(Buffer.from(image.split(',')[1]!, 'base64'))
    .greyscale()
    .webp({ quality: QUALITY, effort: 6 })
    .toFile(houseFile(name, 'webp'));
  console.log(
    JSON.stringify({
      name,
      ...facts,
      ...said,
      shapeKilobytes: Math.round(house.length / 1024),
      pictureKilobytes: Math.round(picture.size / 1024),
    })
  );
}
