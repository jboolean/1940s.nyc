/**
 * Takes the fixed set of pictures that a block is judged from.
 * Usage: node src/12-take-views.ts <block> [part of a view's name ...]
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { blockFromArgs, readJson } from './block.ts';
import { openViewer } from './browser.ts';
import { sceneFile, viewImageFile } from './paths.ts';
import type { Scene } from './scene.ts';
import { viewsOf } from './views.ts';

const WIDTH = 1200;
const HEIGHT = 750;
const block = blockFromArgs();
const wanted = process.argv.slice(3);
const scene = await readJson<Scene>(sceneFile(block));
const views = (await viewsOf(block, scene)).filter(
  ({ name }) =>
    wanted.length === 0 || wanted.some((part) => name.includes(part))
);

const viewer = await openViewer(WIDTH, HEIGHT);
await mkdir(path.dirname(viewImageFile('')), { recursive: true });
let isOpen = false;
for (const { name, query } of views) {
  await (isOpen ? viewer.look(query) : viewer.open(`${query}&color=on`));
  isOpen = true;
  const file = viewImageFile(name);
  await viewer.page.screenshot({ path: file, timeout: 120_000 });
  console.log(`${file}  ?${query}`);
}
await viewer.close();
if (viewer.problems.length > 0) {
  console.error([...new Set(viewer.problems)].join('\n'));
  process.exitCode = 1;
}
