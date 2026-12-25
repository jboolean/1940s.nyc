/**
 * Fetches the textures of data/textures.json once and evens them out: grey,
 * the same on average everywhere, so that a model gives them their tone.
 * Usage: node factory/textures.ts
 */
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { readJson } from '../src/block.ts';
import { STORE_DIR } from '../src/paths.ts';

const SIDE = 512;
const FROM = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k';
const list = await readJson<Record<string, { from: string }>>(
  path.join(import.meta.dirname, '../data/textures.json')
);
const folder = path.join(STORE_DIR, 'textures');
await mkdir(folder, { recursive: true });
for (const [name, { from }] of Object.entries(list)) {
  const original = path.join(folder, `${from}-original.jpg`);
  if (!existsSync(original)) {
    const answer = await fetch(`${FROM}/${from}/${from}_diff_1k.jpg`);
    if (!answer.ok) throw new Error(`${from}: ${answer.status}`);
    await writeFile(original, Buffer.from(await answer.arrayBuffer()));
  }
  const small = sharp(original).resize(SIDE, SIDE).greyscale();
  const grey = await small.clone().raw().toBuffer();
  // Its own light and dark places, wide ones, would show it repeats.
  const wide = await sharp(await small.clone().blur(60).raw().toBuffer(), {
    raw: { width: SIDE, height: SIDE, channels: 1 },
  })
    .raw()
    .toBuffer();
  const step = wide.length / grey.length;
  const flat = Float64Array.from(grey, (v, i) => v - wide[i * step]!);
  const mean = flat.reduce((a, b) => a + b, 0) / flat.length;
  const spread = Math.sqrt(
    flat.reduce((a, b) => a + (b - mean) ** 2, 0) / flat.length
  );
  await sharp(
    Buffer.from(
      flat.map((v) =>
        Math.max(0, Math.min(255, 128 + (40 * (v - mean)) / spread))
      )
    ),
    { raw: { width: SIDE, height: SIDE, channels: 1 } }
  )
    .png()
    .toFile(path.join(folder, `${name}.png`));
  console.log(name);
}
