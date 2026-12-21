import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { fetchOnce } from '../src/fetchOnce.ts';

const URL = 'https://example.test/photo.jpg';
let file: string;
const request = mock.method(globalThis, 'fetch');

beforeEach(async () => {
  file = path.join(await mkdtemp(path.join(tmpdir(), 'store-')), 'photo.jpg');
  request.mock.resetCalls();
  request.mock.mockImplementation(async () => new Response('photo'));
});

test('a stored file is never requested again', async () => {
  assert.equal(await fetchOnce(URL, file), true);
  assert.equal(await fetchOnce(URL, file), false);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(await readFile(file, 'utf8'), 'photo');
});

test('two runs at once make one request', async () => {
  await Promise.allSettled([fetchOnce(URL, file), fetchOnce(URL, file)]);
  assert.equal(request.mock.callCount(), 1);
});

test('a download cut short by a crash is not repeated', async () => {
  await writeFile(`${file}.part`, 'pho');
  await assert.rejects(fetchOnce(URL, file), /crashed/);
  assert.equal(request.mock.callCount(), 0);
  assert.equal(existsSync(file), false);
});
