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
/** Lots, such as 73, or 622-61 for a lot of a neighbouring block. */
const only = process.argv.slice(3);
let isOpen = false;
const { buildings } = await readJson<Scene>(sceneFile(block));
const viewer = await openViewer(WIDTH, HEIGHT);
for (const { block: ownBlock, lots, photo, fronts } of buildings) {
  const lot = lots[0]!;
  const name = `${ownBlock}-${lot}`;
  const names = ownBlock === block ? [String(lot), name] : [name];
  if (only.length > 0 && !names.some((own) => only.includes(own))) continue;
  if (!photo || !fronts.some((front) => front.photo)) continue;
  const pictures: Buffer[] = [
    await sharp(photoFile(photo))
      .resize({ width: WIDTH, height: HEIGHT, fit: 'fill' })
      .toBuffer(),
  ];
  for (const version of ['kit', 'photo']) {
    const query = `block=${block}&lot=${name}&view=photo&fronts=${version}&color=on`;
    await (isOpen ? viewer.look(query) : viewer.open(query));
    isOpen = true;
    pictures.push(Buffer.from(await viewer.page.screenshot()));
  }
  const file = compareImageFile(ownBlock, lot);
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
