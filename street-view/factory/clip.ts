/**
 * A walk from photographer to photographer along a row of finished models: at
 * each spot the real photo, between two spots both photos laid on the fronts
 * and the ground, and the models wherever no photo reaches.
 * Usage: node factory/clip.ts <out> --across 24 --walk 4.2 <model> [more, left to right]
 * The models must lie in trial/; those of past rounds are in the store, under
 * factory/models. Gives $STREET_VIEW_VIEWS/<out>.mp4
 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { STORE_DIR } from '../src/paths.ts';
import { openModel } from '../trial/open.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { across: { type: 'string' }, walk: { type: 'string' } },
});
const [out, ...names] = positionals;
const across = Number(values.across);
const walk = Number(values.walk);
if (!out || !names.length || !across || !walk)
  throw new Error('Pass a name, --across, --walk and the models');
for (const name of names)
  if (!existsSync(path.join(import.meta.dirname, '../trial', name, 'model.ts')))
    throw new Error(`No model trial/${name}: copy it from the store`);
const widths = await Promise.all(
  names.map(async (name) => {
    const file = path.join(STORE_DIR, 'factory/flat', `${name}.json`);
    return (JSON.parse(await readFile(file, 'utf8')) as { width: number })
      .width;
  })
);
const { page, close } = await openModel(
  '',
  path.join(STORE_DIR, 'cache'),
  `street.html?models=${names.join()}&widths=${widths.join()}&across=${across}&walk=${walk}`
);
const spots = await page.evaluate(
  () => (window as unknown as { spots: number[][] }).spots
);
const folder = await mkdtemp(path.join(tmpdir(), 'clip-'));
const order = [...names.keys()].sort((a, b) => spots[a]![0]! - spots[b]![0]!);
let frame = 0;
const take = async (n: number, m: number, t: number, times = 1) => {
  const data = await page.evaluate(
    (a) =>
      (window as unknown as { between: (...a: unknown[]) => string }).between(
        ...a
      ),
    [n, m, t, 55, 1120, 700]
  );
  for (let k = 0; k < times; k += 1)
    await writeFile(
      path.join(folder, `${String(frame++).padStart(4, '0')}.jpg`),
      Buffer.from(data.split(',')[1]!, 'base64')
    );
};
const STEPS = 24;
for (let k = 0; k + 1 < order.length; k += 1) {
  await take(order[k]!, order[k + 1]!, 0, 14);
  for (let i = 1; i < STEPS; i += 1)
    await take(order[k]!, order[k + 1]!, i / STEPS);
}
await take(order.at(-2)!, order.at(-1)!, 1, 16);
await close();
await promisify(execFile)('ffmpeg', [
  ...['-y', '-loglevel', 'error', '-framerate', '12'],
  ...['-i', path.join(folder, '%04d.jpg'), '-pix_fmt', 'yuv420p'],
  path.join(process.env.STREET_VIEW_VIEWS!, `${out}.mp4`),
]);
await rm(folder, { recursive: true });
