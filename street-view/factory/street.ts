/**
 * Pictures of finished models as a street, from where a visitor stands.
 * Usage: node factory/street.ts <out> --across 18.3 --walk 4.6 <model> [more, left to right]
 * Gives $STREET_VIEW_VIEWS/<out>-road.jpg, -along.jpg, -far.jpg and -close.jpg
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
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
const widths = await Promise.all(
  names.map(async (name) => {
    const file = path.join(STORE_DIR, 'factory/flat', `${name}.json`);
    return (JSON.parse(await readFile(file, 'utf8')) as { width: number })
      .width;
  })
);
const long = widths.reduce((sum, width) => sum + width, 0);
const eye = 1.65;
/** The middle of a street, but the near lane of an avenue. */
const middle = Math.min(across / 2, walk + 5);
/** Eye, what it looks at, and how wide it sees, top to bottom in degrees. */
const VIEWS: Record<string, [number[], number[], number]> = {
  road: [[long / 2, eye, middle], [long / 2, 4.5, 0], 75],
  along: [[-5, eye, middle], [long * 0.6, 4.5, 0], 62],
  far: [
    [long / 2 - 4, eye, Math.min(across - walk / 2, 20)],
    [long / 2, 6, 0],
    62,
  ],
  close: [[long * 0.2, eye, walk - 0.6], [long * 0.62, 2.6, 0], 62],
};
const { page, close } = await openModel(
  '',
  path.join(STORE_DIR, 'cache'),
  `street.html?models=${names.join()}&widths=${widths.join()}&across=${across}&walk=${walk}`
);
for (const [view, [from, toward, angle]] of Object.entries(VIEWS)) {
  const data = await page.evaluate(
    ([a, b, c]) =>
      (window as unknown as { shot: (...args: unknown[]) => string }).shot(
        a,
        b,
        1600,
        1000,
        c
      ),
    [from, toward, angle] as const
  );
  await sharp(Buffer.from(data.split(',')[1]!, 'base64'))
    .greyscale()
    .jpeg({ quality: 88 })
    .toFile(path.join(process.env.STREET_VIEW_VIEWS!, `${out}-${view}.jpg`));
}
await close();
