import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFile(path.join(root, file), 'utf8');

type Source = {
  id: string;
  status: 'used' | 'fact' | 'method' | 'candidate';
  usedFor: string;
  page: string;
  fetch: string | null;
  license: string | null;
};
const sources = JSON.parse(await read('data/sources.json')) as Source[];
const hosts = new Set(
  sources.flatMap(({ fetch }) =>
    fetch?.startsWith('https://') ? [fetch.split('/')[2]] : []
  )
);

test('everything the code downloads comes from a listed source', async () => {
  const files = (await readdir(path.join(root, 'src'))).filter((name) =>
    name.endsWith('.ts')
  );
  const texts = await Promise.all([
    ...files.map((name) => read(`src/${name}`)),
    read('data/materials.json').then((text) =>
      text.replaceAll('https://polyhaven.com', '')
    ),
  ]);
  const found = texts.join('\n').matchAll(/https:\/\/([a-z0-9.-]+\.[a-z]+)\//g);
  for (const [, host] of found) assert.ok(hosts.has(host!), `${host}`);
});

test('every typeface is listed', async () => {
  const { dependencies } = JSON.parse(await read('package.json')) as {
    dependencies: Record<string, string>;
  };
  for (const name of Object.keys(dependencies))
    if (name.startsWith('@fontsource/'))
      assert.ok(
        sources.some(({ fetch }) => fetch === `npm:${name}`),
        name
      );
});

test('sources are complete', () => {
  assert.equal(new Set(sources.map(({ id }) => id)).size, sources.length);
  for (const { id, status, usedFor, page, license } of sources) {
    assert.ok(usedFor && page.startsWith('https://'), id);
    if (status !== 'method') assert.ok(license, `${id} has no license`);
  }
});
