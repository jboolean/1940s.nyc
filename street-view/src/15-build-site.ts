/**
 * Packs the viewer into a folder that any web host can serve: the built code,
 * and only those pictures that a visitor can meet.
 * Usage: node src/15-build-site.ts <empty folder>
 */
import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { readJson } from './block.ts';
import type { Markers } from './markers.ts';
import { markersFile, sceneFile, STORE_DIR } from './paths.ts';
import type { Scene } from './scene.ts';
import { BLOCKS as built } from '../viewer/blocks.ts';

const BLOCKS = built.map(({ block }) => block);
const PATIENCE = 120_000;

const outDir = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('Pass an empty folder to build into');
await mkdir(outDir, { recursive: true });
if ((await readdir(outDir)).length > 0) throw new Error(`${outDir} is in use`);

const configFile = new URL('../vite.config.ts', import.meta.url).pathname;
await build({ configFile, base: './', logLevel: 'error', build: { outDir } });

// Every browser that can draw the scene reads the newer font files.
const assetsDir = path.join(outDir, 'assets');
for (const file of await readdir(assetsDir)) {
  if (file.endsWith('.woff')) await rm(path.join(assetsDir, file));
}

/** Copies a picture the first time the page asks for it. */
const copied = new Set<string>();
const provide = async (file: string) => {
  if (copied.has(file)) return;
  copied.add(file);
  const target = path.join(outDir, file);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(path.join(STORE_DIR, file), target);
};

const server = await preview({
  configFile,
  build: { outDir },
  preview: { port: 5950 },
  logLevel: 'error',
});
const address = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({
  channel: 'chromium',
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
const problems: string[] = [];
page.on('pageerror', ({ message }) => problems.push(message));
await page.route(/\/(fronts|houses|materials|photos)\//, async (route) => {
  await provide(
    decodeURIComponent(new URL(route.request().url()).pathname).slice(1)
  );
  await route.continue();
});
for (const block of BLOCKS) {
  // Both versions of the fronts: the F key switches between them.
  for (const fronts of ['photo', 'kit']) {
    await page.goto(`${address}?block=${block}&fronts=${fronts}`);
    await page.waitForFunction(
      () => document.body.dataset.ready === 'yes',
      undefined,
      { timeout: PATIENCE }
    );
  }
}
await browser.close();
await server.close();

// The panel asks for a photo of a building or a marker only on a click.
for (const block of BLOCKS) {
  const { markers } = await readJson<Markers>(markersFile(block));
  for (const { photo } of markers) {
    if (photo) await provide(`photos/720/${photo}.jpg`);
  }
  const { buildings } = await readJson<Scene>(sceneFile(block));
  for (const { photo } of buildings) {
    if (photo) await provide(`photos/720/${photo}.jpg`);
  }
}
console.log(`${copied.size} pictures and the code are in ${outDir}`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
