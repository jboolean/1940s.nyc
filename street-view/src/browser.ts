import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

/** Without a GPU, a block takes about half a minute to appear. */
const PATIENCE = 120_000;

const isDrawn = (page: Page) =>
  page.waitForFunction(() => document.body.dataset.ready === 'yes', undefined, {
    timeout: PATIENCE,
  });

/** Serves the viewer and opens it in a browser that draws on the GPU. */
export const openViewer = async (width: number, height: number) => {
  const server = await createServer({
    configFile: new URL('../vite.config.ts', import.meta.url).pathname,
    // Another port than `npm start`, so that both can run.
    // A file saved meanwhile must not reload the page under a picture.
    server: { port: 5941, strictPort: false, hmr: false, watch: null },
    logLevel: 'error',
  });
  await server.listen();
  const browser = await chromium.launch({
    channel: 'chromium',
    args:
      process.platform === 'darwin'
        ? ['--use-angle=metal']
        : [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
  });
  const problems: string[] = [];
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (message) => {
    // Reading the picture back is slow, which is no fault of the viewer.
    const isExpected = message.text().includes('GPU stall due to ReadPixels');
    if (['error', 'warning'].includes(message.type()) && !isExpected) {
      problems.push(message.text());
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));
  const address = server.resolvedUrls!.local[0]!;
  return {
    page,
    problems,
    open: async (query: string) => {
      await page.goto(`${address}?${query}`);
      await isDrawn(page);
    },
    /** Moves to another fixed view of the block that is open. */
    look: async (query: string) => {
      await page.evaluate((detail) => {
        window.dispatchEvent(new CustomEvent('street-view:look', { detail }));
      }, query);
      await isDrawn(page);
    },
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
};
