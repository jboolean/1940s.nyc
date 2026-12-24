/**
 * Is it the right house? What the checker is shown, and how it is read.
 * To try it on houses already built: node factory/checker.ts <round> [more]
 */
import { execFile } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { z } from 'zod';
import { readJson, writeJson } from '../src/block.ts';
import { STORE_DIR } from '../src/paths.ts';
import { photoFile } from '../src/photoStore.ts';
import { jsonIn } from './inspector.ts';

const FACTORY = path.join(STORE_DIR, 'factory');
/** The photo's grid, as the surveyor's corners count it. */
const [WIDTH, HEIGHT] = [1000, 1500];
/** Doors, their numbers and the board. */
const LOWER = { left: 0, top: 750, width: WIDTH, height: 600 };

/** The whole photo, and its lower part from the full scan. */
const twoOf = async (id: string, out: string, corners?: [number, number][]) => {
  const outline = (scale: number, up: number) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * scale}" height="${(up ? LOWER.height : HEIGHT) * scale}"><polygon points="${(corners ?? []).map(([x, y]) => `${x * scale},${(y - up) * scale}`).join(' ')}" fill="none" stroke="#ffd800" stroke-width="${5 * scale}"/></svg>`
    );
  const drawn = async (scale: number, lower: boolean) => {
    const up = lower ? LOWER.top : 0;
    const base = await sharp(photoFile(id))
      .resize(WIDTH * scale, HEIGHT * scale, { fit: 'fill' })
      .toColourspace('srgb')
      .extract({
        left: 0,
        top: up * scale,
        width: WIDTH * scale,
        height: (lower ? LOWER.height : HEIGHT) * scale,
      })
      .toBuffer();
    const file = `${out}-${lower ? 'lower' : 'whole'}.jpg`;
    await sharp(base)
      .composite(corners ? [{ input: outline(scale, up) }] : [])
      .jpeg({ quality: 85 })
      .toFile(file);
    return file;
  };
  return [await drawn(1, false), await drawn(1.5, true)];
};

/** The photo that carries the lot's own number, else the first. */
const ownPhoto = (photos: string[], lot: number) =>
  photos.find((id) => id.endsWith(`_${String(lot).padStart(4, '0')}`)) ??
  photos[0]!;

type House = { lot: number; address: string; photos: string[] };
export const checkerJob = async (
  { lot, address, photos }: House,
  names: string[]
) => {
  const folder = path.join(FACTORY, 'img');
  await mkdir(folder, { recursive: true });
  const images = await twoOf(
    ownPhoto(photos, lot),
    path.join(folder, `${names[0]}-wanted`)
  );
  for (const name of names) {
    const { id, corners } = await readJson<{
      id: string;
      corners: [number, number][];
    }>(path.join(FACTORY, 'flat', `${name}.json`));
    images.push(
      ...(await twoOf(id, path.join(folder, `${name}-used`), corners))
    );
  }
  return {
    task: `The wanted house: lot ${lot}, today's address ${address}. ${names.map((_, n) => `Model ${n + 1}: pictures ${2 * n + 3} and ${2 * n + 4}.`).join(' ')}`,
    images,
  };
};

const Checked = z.object({
  wanted: z.string(),
  models: z.array(
    z.object({
      model: z.number(),
      is: z.string(),
      right: z.enum(['yes', 'no', 'unsure']),
    })
  ),
});
export const readCheck = (answer: string) => Checked.parse(jsonIn(answer));

if (process.argv[1] === import.meta.filename) {
  const { existsSync } = await import('node:fs');
  type Round = { round: string; block: number; buildings: House[] };
  const waiting: (() => Promise<void>)[] = [];
  const attempt = process.env.TRY ?? 'try';
  for (const number of process.argv.slice(2)) {
    const { round, block, buildings } = await readJson<Round>(
      path.join(import.meta.dirname, 'rounds', `r${number}.json`)
    );
    for (const house of buildings)
      waiting.push(async () => {
        const names = ['a', 'b']
          .map((version) => `${round}${version}-${block}-${house.lot}`)
          .filter((name) =>
            existsSync(path.join(FACTORY, 'flat', `${name}.json`))
          );
        const job = `${attempt}-check-${round}-${house.lot}`;
        await writeJson(
          path.join(FACTORY, 'jobs', `${job}.json`),
          await checkerJob(house, names)
        );
        await promisify(execFile)(
          'node',
          ['factory/hire.ts', 'checker', job, '--cap', '0.15'],
          {
            cwd: path.dirname(import.meta.dirname),
            env: {
              ...process.env,
              FACTORY_BATCH: `${attempt}-check`,
              FACTORY_BUDGET: '1.2',
            },
          }
        );
        const { wanted, models } = readCheck(
          await readFile(
            path.join(FACTORY, 'done', `checker-${job}.txt`),
            'utf8'
          )
        );
        console.log(
          `${round} ${house.lot} ${house.address}: ${wanted}\n${models.map(({ model, is, right }) => `   ${names[model - 1]}: ${right}. ${is}`).join('\n')}`
        );
      });
  }
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      for (let next = waiting.shift(); next; next = waiting.shift())
        await next();
    })
  );
}
