/** Serves the trial's page and opens one model in it. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { STORE_DIR } from '../src/paths.ts';

export const openModel = async (name: string, cacheDir: string) => {
  const server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1', hmr: false, fs: { strict: false } },
    cacheDir: path.join(cacheDir, 'vite-cache'),
    // Found later, a library would be loaded twice, as two that differ.
    optimizeDeps: { entries: ['*.ts', '*/*.ts'] },
    plugins: [
      {
        name: 'photos',
        configureServer({ middlewares }) {
          middlewares.use('/photo', (request, response) => {
            const file = path.basename(request.url ?? '').split('?')[0]!;
            readFile(path.join(STORE_DIR, 'photos/full', file)).then(
              (data) => response.end(data),
              () => response.writeHead(404).end()
            );
          });
        },
      },
    ],
  });
  await server.listen();
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const page = await browser.newPage();
  page.on('pageerror', ({ message }) => console.error('ERROR', message));
  page.on('console', (line) => {
    if (line.type() === 'error') console.error(line.text().slice(0, 600));
  });
  await page.goto(`${server.resolvedUrls!.local[0]}?model=${name}`);
  await page.waitForSelector('body[data-ready]', {
    timeout: 240_000,
    state: 'attached',
  });
  return {
    page,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
};
