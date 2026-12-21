import { chromium } from 'playwright';
import { createServer } from 'vite';

/** Serves the viewer and opens it in a browser that draws on the GPU. */
export const openViewer = async (width: number, height: number) => {
  const server = await createServer({
    configFile: new URL('../vite.config.ts', import.meta.url).pathname,
    // Another port than `npm start`, so that both can run.
    server: { port: 5941, strictPort: false },
    logLevel: 'error',
  });
  await server.listen();
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=metal'],
  });
  const page = await browser.newPage({ viewport: { width, height } });
  const problems: string[] = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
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
      await page.waitForFunction(() => document.body.dataset.ready === 'yes');
    },
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
};
