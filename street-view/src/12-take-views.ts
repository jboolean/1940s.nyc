/**
 * Takes the fixed set of pictures that a block is judged from.
 * Usage: node src/12-take-views.ts <block> [part of a view's name ...]
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { blockFromArgs, readJson } from './block.ts';
import { openViewer } from './browser.ts';
import { sceneFile, viewImageFile, viewsFile } from './paths.ts';
import type { Scene } from './scene.ts';
import { streetAxes } from './streetPlan.ts';

type View = { name: string; query: string };

const WIDTH = 1200;
const HEIGHT = 750;
const EYE = 1.65;
/** How far in from each end of a street its two long views stand. */
const FROM_END = 6;
/** The long views look this far ahead, a little toward the fronts. */
const AHEAD = 30;

const block = blockFromArgs();
const wanted = process.argv.slice(3);
const { streets } = await readJson<Scene>(sceneFile(block));

/** Both ways along every street, from the middle of the road. */
const streetViews = streets.flatMap((street, index): View[] => {
  const { length, at } = streetAxes(street);
  const middle = street.width / 2;
  const spot = (along: number, out: number, height: number) => {
    const [x, z] = at(along, out);
    return [x, height, z].map((value) => value.toFixed(1)).join(',');
  };
  const slug = street.name.toLowerCase().replaceAll(' ', '-');
  return [
    { way: 'right', from: FROM_END, to: FROM_END + AHEAD },
    { way: 'left', from: length - FROM_END, to: length - FROM_END - AHEAD },
  ].map(({ way, from, to }) => ({
    name: `${block}-${index}-${slug}-${way}`,
    query: `block=${block}&eye=${spot(from, middle, EYE)}&toward=${spot(to, middle * 0.6, 3)}&fov=62`,
  }));
});
const { views: chosen } = await readJson<{ views: View[] }>(viewsFile);
const views = [
  ...chosen.filter(({ name }) => name.startsWith(`${block}-`)),
  ...streetViews,
].filter(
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
