/**
 * Counts what the viewer draws and loads. There need be no GPU, for counts
 * are the same on every computer; frame times are not.
 * Usage: node src/check-speed.ts [block ...]
 */
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { openViewer } from './browser.ts';
import { readJson } from './block.ts';
import { sceneFile } from './paths.ts';
import type { Scene } from './scene.ts';
import { viewsOf } from './views.ts';
import { BLOCKS as built } from '../viewer/blocks.ts';

/** For one frame of a fixed view, with its shadows drawn again. */
const MOST = { draws: 1000, triangles: 4_000_000, megabytes: 25 };
const MEGABYTE = 1e6;
const SIZE = { width: 1200, height: 750 };
const BLOCKS = built.map(({ block }) => block);

const wanted = process.argv.slice(2).map(Number);
let isOver = false;
for (const block of wanted.length > 0 ? wanted : BLOCKS) {
  const viewer = await openViewer(SIZE.width, SIZE.height);
  const { page } = viewer;
  // Code is small and depends on the build, so only pictures and data count.
  let loaded = 0;
  page.on('response', (response) => {
    if (!/\.(jpg|png|webp|hdr)$/.test(new URL(response.url()).pathname)) return;
    loaded += Number(response.headers()['content-length'] ?? 0);
  });
  const views = await viewsOf(block, await readJson<Scene>(sceneFile(block)));
  const counted: { name: string; draws: number; triangles: number }[] = [];
  let workSeconds = 0;
  for (const [index, { name, query }] of views.entries()) {
    for (const fronts of ['photo', 'kit']) {
      const full = `${query}&fronts=${fronts}`;
      if (index === 0 && fronts === 'photo') {
        await viewer.open(full);
        workSeconds = await page.evaluate(() =>
          Number(document.body.dataset.workSeconds)
        );
      } else await viewer.look(full);
      const [draws, triangles] = await page.evaluate(() => [
        Number(document.body.dataset.calls),
        Number(document.body.dataset.triangles),
      ]);
      counted.push({
        name: fronts === 'kit' ? `${name} (drawn fronts)` : name,
        draws: draws!,
        triangles: triangles!,
      });
    }
  }
  await viewer.close();
  const scene = gzipSync(await readFile(sceneFile(block))).length;
  const megabytes = (loaded + scene) / MEGABYTE;
  const worst = (by: 'draws' | 'triangles') =>
    counted.toSorted((a, b) => b[by] - a[by])[0]!;
  const lines = [
    {
      what: 'draw calls',
      value: worst('draws').draws,
      most: MOST.draws,
      where: worst('draws').name,
    },
    {
      what: 'triangles',
      value: worst('triangles').triangles,
      most: MOST.triangles,
      where: worst('triangles').name,
    },
    { what: 'MB loaded', value: megabytes, most: MOST.megabytes, where: '' },
  ];
  console.log(`Block ${block}`);
  for (const { what, value, most, where } of lines) {
    const isTooMuch = value > most;
    isOver ||= isTooMuch;
    const shown = value.toLocaleString('en', { maximumFractionDigits: 1 });
    console.log(
      `${isTooMuch ? 'OVER' : 'ok  '}  ${what}: ${shown} of ${most.toLocaleString('en')}  ${where}`
    );
  }
  console.log(`      building the scene: ${workSeconds.toFixed(1)} s`);
}
if (isOver) process.exitCode = 1;
