import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { standUpright } from '../src/photoStore.ts';

const make = async (file: string, width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#fff' } })
    .jpeg()
    .toFile(file);

test('a wide photo stands upright, unsqueezed, and is kept', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'photos-'));
  await mkdir(path.join(folder, 'full'));
  const file = path.join(folder, 'full/a.jpg');
  await make(file, 420, 280);
  const original = await readFile(file);
  await standUpright(file);
  await standUpright(file);
  const { data, info } = await sharp(file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [420, 630]);
  const at = (row: number) => data[row * 420 + 210]!;
  assert.ok(at(160) < 20 && at(190) > 235 && at(440) > 235 && at(470) < 20);
  assert.deepEqual(await readFile(path.join(folder, 'wide/a.jpg')), original);
  await rm(folder, { recursive: true });
});

test('an upright photo is left alone', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'photos-'));
  await mkdir(path.join(folder, 'full'));
  const file = path.join(folder, 'full/b.jpg');
  await make(file, 280, 420);
  const original = await readFile(file);
  await standUpright(file);
  assert.deepEqual(await readFile(file), original);
  await rm(folder, { recursive: true });
});
