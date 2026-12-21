import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { blockFromArgs, readJson } from './block.ts';
import { openViewer } from './browser.ts';
import { compareImageFile, sceneFile } from './paths.ts';
import { photoFile } from './photoStore.ts';
import type { Scene } from './scene.ts';

const WIDTH = 640;
const HEIGHT = 960;

const block = blockFromArgs();
const only = process.argv.slice(3).map(Number);
const { buildings } = await readJson<Scene>(sceneFile(block));
const viewer = await openViewer(WIDTH, HEIGHT);
for (const { lots, photo, fronts } of buildings) {
  const lot = lots[0]!;
  if (only.length > 0 && !only.includes(lot)) continue;
  if (!photo || !fronts.some((front) => front.photo)) continue;
  const pictures: Buffer[] = [
    await sharp(photoFile(photo))
      .resize({ width: WIDTH, height: HEIGHT, fit: 'fill' })
      .toBuffer(),
  ];
  for (const version of ['kit', 'photo']) {
    await viewer.open(
      `block=${block}&lot=${lot}&view=photo&fronts=${version}&color=on`
    );
    pictures.push(Buffer.from(await viewer.page.screenshot()));
  }
  const file = compareImageFile(block, lot);
  await mkdir(path.dirname(file), { recursive: true });
  await sharp({
    create: {
      width: WIDTH * pictures.length,
      height: HEIGHT,
      channels: 3,
      background: 'black',
    },
  })
    .composite(
      pictures.map((input, index) => ({ input, left: index * WIDTH, top: 0 }))
    )
    .jpeg()
    .toFile(file);
  console.log(file);
}
await viewer.close();
if (viewer.problems.length > 0) {
  console.error(viewer.problems.join('\n'));
  process.exitCode = 1;
}
