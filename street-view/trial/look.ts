/**
 * Takes pictures of a trial model, in grey: from where the photographer stood
 * (beside the photo, and half through it), and from the road.
 * Usage: node trial/look.ts <name> ['x,y,z>x,y,z' ...more street views]
 * Pictures go to $STREET_VIEW_VIEWS/<name>-*.jpg
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';
import { STORE_DIR } from '../src/paths.ts';

const [name, ...extra] = process.argv.slice(2);
const out = process.env.STREET_VIEW_VIEWS;
if (!name || !out) throw new Error('Pass a name, and set STREET_VIEW_VIEWS');
const server = await createServer({
  configFile: false,
  root: import.meta.dirname,
  logLevel: 'error',
  server: { port: 0, host: '127.0.0.1', hmr: false, fs: { strict: false } },
  cacheDir: path.join(out, 'vite-cache'),
  plugins: [
    {
      name: 'photos',
      configureServer({ middlewares }) {
        middlewares.use('/texture', (request, response) => {
          const file = path.basename(request.url ?? '');
          readFile(path.join(STORE_DIR, 'textures', file)).then(
            (data) => response.end(data),
            () => response.writeHead(404).end()
          );
        });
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
const failed = new Promise<never>((_, reject) =>
  page.on('pageerror', ({ message }) =>
    reject(new Error(`The model does not load: ${message}`))
  )
);
failed.catch(() => {});
await page.goto(`${server.resolvedUrls!.local[0]}?model=${name}`);
// A model that fails to load never gets ready: stop then, others are waiting.
await Promise.race([
  page.waitForSelector('body[data-ready]', {
    timeout: 240_000,
    state: 'attached',
  }),
  failed,
]);
type Shown = {
  show: (...args: unknown[]) => string;
  facts: { cameras: unknown[] };
};
const facts = await page.evaluate(() => (window as unknown as Shown).facts);
console.log(JSON.stringify(facts, null, 1));
const take = async (...args: unknown[]) => {
  const data = await page.evaluate(
    (list) => (window as unknown as Shown).show(...list),
    args
  );
  return sharp(Buffer.from(data.split(',')[1]!, 'base64'))
    .greyscale()
    .toBuffer();
};
const { photos } = (await import(`./${name}/model.ts`)) as {
  photos: { id: string }[];
};
const [WIDTH, HEIGHT] = [800, 1200];
for (const [i, { id }] of photos.entries()) {
  const photo = await sharp(path.join(STORE_DIR, 'photos/full', `${id}.jpg`))
    .resize(WIDTH, HEIGHT, { fit: 'fill' })
    .greyscale()
    .toBuffer();
  const model = await take(String(i), WIDTH, HEIGHT);
  const half = await sharp(photo)
    .composite([
      {
        input: await sharp(model)
          .toColourspace('srgb')
          .removeAlpha()
          .ensureAlpha(0.5)
          .toBuffer(),
      },
    ])
    .toBuffer();
  await sharp({
    create: {
      width: WIDTH * 3,
      height: HEIGHT,
      channels: 3,
      background: '#000',
    },
  })
    .composite(
      [photo, model, half].map((input, k) => ({
        input,
        left: k * WIDTH,
        top: 0,
      }))
    )
    .jpeg({ quality: 88 })
    .toFile(path.join(out, `${name}-photo${i}.jpg`));
}
/** The front's width, if the surveyor has straightened it. */
const { width: wide } = JSON.parse(
  await readFile(
    path.join(STORE_DIR, 'factory/flat', `${name}.json`),
    'utf8'
  ).catch(() => '{"width":9}')
) as { width: number };
// A visitor stands in the road, where Google's car drives: 9 m from the front.
const middle = wide / 2;
const views = [
  `-4,1.65,9>${middle},4,0`,
  `${middle},1.65,17>${middle},6,0`,
  `${wide + 4},1.65,9>${middle},4,0`,
  `${middle},1.65,9>${middle},3.5,0`,
  ...extra,
].map((view) => view.split('>').map((point) => point.split(',').map(Number)));
for (const isUnseen of [false, true]) {
  const shots: Buffer[] = [];
  for (const [eye, toward] of views)
    shots.push(await take('', 900, 700, eye, toward, isUnseen));
  await sharp({
    create: {
      width: 900 * Math.min(3, shots.length),
      height: 700 * Math.ceil(shots.length / 3),
      channels: 3,
      background: '#000',
    },
  })
    .composite(
      shots.map((input, k) => ({
        input,
        left: (k % 3) * 900,
        top: Math.floor(k / 3) * 700,
      }))
    )
    .jpeg({ quality: 88 })
    .toFile(path.join(out, `${name}-street${isUnseen ? '-unseen' : ''}.jpg`));
}
await browser.close();
await server.close();
