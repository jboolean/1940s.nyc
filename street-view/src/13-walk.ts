/**
 * Uses the viewer as a visitor does, and checks that everything answers.
 * Usage: node src/13-walk.ts [block ...]
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { PerspectiveCamera } from 'three';
import { findPlaces, isClear, solidsOf } from '../viewer/places.ts';
import { readJson } from './block.ts';
import { heightOn } from './ground.ts';
import { openViewer } from './browser.ts';
import { PHOTO_DIR, sceneFile } from './paths.ts';
import type { PlanPoint } from './planMath.ts';
import type { Scene } from './scene.ts';
import { BLOCKS as built } from '../viewer/blocks.ts';

declare global {
  interface Window {
    testCamera: PerspectiveCamera;
    testPath: PlanPoint[];
    setDrawing?: (isOn: boolean) => void;
  }
}

// By its name `npm test` takes this for a unit test, which it is not.
if (process.env.NODE_TEST_CONTEXT) process.exit(0);

/** Small, because drawing without a GPU takes long. */
const WIDTH = 720;
const HEIGHT = 450;
const MIDDLE = { x: WIDTH / 2, y: HEIGHT / 2 };
const PATIENCE = 60_000;
/** LOOK_SPEED in viewer/movement.ts, in radians for each pixel. */
const LOOK_SPEED = 0.0028;
/** A little more than STEP_SECONDS in viewer/movement.ts. */
const GLIDE = 1;
const WALK = 4;
/** The longest time that viewer/main.ts counts for one frame. */
const MAX_FRAME = 0.1;
/** Colour spread of a black and white picture, out of 255. */
const GREY = 6;
const BLOCKS = built.map(({ block }) => block);

const wanted = process.argv.slice(2).map(Number);
const blocks = wanted.length > 0 ? wanted : BLOCKS;
const viewer = await openViewer(WIDTH, HEIGHT);
const { page, problems } = viewer;
page.setDefaultTimeout(PATIENCE);
let failures = 0;

const report = (name: string, passed: boolean, detail = '') => {
  if (!passed) failures += 1;
  console.log(`${passed ? 'pass' : 'FAIL'}  ${name}${detail && `: ${detail}`}`);
};

/**
 * The viewer tells nobody where the camera stands. It shares its copy of three
 * with this page, though, and setting the lens again hands over the camera.
 */
const findCamera = () =>
  page.evaluate(async () => {
    const file = performance
      .getEntriesByType('resource')
      .find(({ name }) => /\/three\.js(\?|$)/.test(name))!.name;
    const { PerspectiveCamera } = (await import(
      file
    )) as typeof import('three');
    const original = PerspectiveCamera.prototype.updateProjectionMatrix;
    PerspectiveCamera.prototype.updateProjectionMatrix = function () {
      window.testCamera = this;
      original.call(this);
    };
    window.dispatchEvent(new Event('resize'));
    PerspectiveCamera.prototype.updateProjectionMatrix = original;
  });
const standing = (): Promise<PlanPoint> =>
  page.evaluate(() => {
    const { x, z } = window.testCamera.position;
    return [x, z];
  });
const heading = () => page.evaluate(() => window.testCamera.rotation.y);
/** Lets this many seconds pass and notes where the camera was in each frame. */
const wait = (seconds: number) =>
  page.evaluate(
    async ([total, longest]) => {
      window.testPath = [];
      let last = await new Promise(requestAnimationFrame);
      for (let passed = 0; passed < total!;) {
        const now = await new Promise(requestAnimationFrame);
        passed += Math.min(longest!, (now - last) / 1000);
        last = now;
        const { x, z } = window.testCamera.position;
        window.testPath.push([x, z]);
      }
      return window.testPath;
    },
    [seconds, MAX_FRAME]
  );
/**
 * Without a GPU a frame takes over a second. Movement and clicks need no
 * picture, so drawing is off between the checks that look at one.
 */
const setDrawing = async (isOn: boolean) => {
  await page.evaluate((on) => {
    window.setDrawing ??= (() => {
      const context = WebGL2RenderingContext.prototype;
      const { drawElements, drawArrays } = context;
      const { drawElementsInstanced, drawArraysInstanced } = context;
      const real = {
        drawElements,
        drawArrays,
        drawElementsInstanced,
        drawArraysInstanced,
      };
      const nothing = () => undefined;
      const none = {
        drawElements: nothing,
        drawArrays: nothing,
        drawElementsInstanced: nothing,
        drawArraysInstanced: nothing,
      };
      return (isReal: boolean) =>
        void Object.assign(context, isReal ? real : none);
    })();
    window.setDrawing(on);
  }, isOn);
  await wait(0.2);
};
const apart = (a: PlanPoint, b: PlanPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Drags the picture sideways until the view has turned this far. */
const turn = async (radians: number) => {
  const pixels = radians / LOOK_SPEED;
  await page.mouse.move(MIDDLE.x, MIDDLE.y);
  await page.mouse.down();
  await page.mouse.move(MIDDLE.x + pixels, MIDDLE.y, { steps: 4 });
  await page.mouse.up();
};

/** Mean difference between the strongest and weakest colour of a pixel. */
const colorSpread = async () => {
  const { default: sharp } = await import('sharp');
  const { data } = await sharp(await page.screenshot({ timeout: PATIENCE }))
    .extract({ left: 0, top: 100, width: WIDTH, height: 120 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (let index = 0; index < data.length; index += 3) {
    const pixel = [data[index]!, data[index + 1]!, data[index + 2]!];
    sum += Math.max(...pixel) - Math.min(...pixel);
  }
  return sum / (data.length / 3);
};

const label = (id: string) => page.locator(`#${id}`).innerText();
/** A key and its button must each switch, and switch back. */
const testToggle = async (key: string, id: string) => {
  const before = await label(id);
  await page.keyboard.press(key);
  const after = await label(id);
  await page.locator(`#${id}`).click();
  const again = await label(id);
  report(
    `${key.toUpperCase()} key and button switch`,
    before !== after && again === before,
    `${before} > ${after} > ${again}`
  );
};

const testSteps = async () => {
  const before = await heading();
  await turn(Math.PI / 2);
  report('dragging turns the view', Math.abs((await heading()) - before) > 1);
  let steps = 0;
  for (let press = 0; press < 6; press += 1) {
    const from = await standing();
    await page.keyboard.press('ArrowUp');
    await wait(GLIDE);
    if (apart(from, await standing()) > 1) steps += 1;
    // Facing a house or the end of a street: look another way.
    else await turn(Math.PI / 2);
  }
  report('up key steps', steps >= 3, `${steps} of 6 presses moved`);
};

/** Drags the view round until it faces a point of the plan. */
const face = async ([x, z]: PlanPoint) => {
  const [hereX, hereZ] = await standing();
  const off = Math.atan2(hereX - x, hereZ - z) - (await heading());
  const radians = Math.atan2(Math.sin(off), Math.cos(off));
  // A drag of only a few pixels would count as a click.
  if (Math.abs(radians) > 0.1) await turn(radians);
};

/**
 * Clicks the ground where a place to stand is drawn. It faces each place
 * first: in a long straight street all places near by lie in one line, which
 * four views a quarter turn apart can all miss.
 */
const testGroundClick = async (scene: Scene) => {
  const heightAt = heightOn(scene.ground);
  const start = await standing();
  const near = findPlaces(scene)
    .filter((place) => apart(place, start) > 5 && apart(place, start) < 25)
    .toSorted((one, other) => apart(one, start) - apart(other, start));
  let tried = 0;
  for (const place of near) {
    // A click that went wrong may have led here.
    if (apart(await standing(), place) < 5) continue;
    await face(place);
    const [x, y, depth] = await page.evaluate(
      ([placeX, ground, placeZ]) => {
        const camera = window.testCamera;
        // No frame may have been drawn since the turn.
        camera.updateMatrixWorld();
        const point = camera.position.clone().set(placeX!, ground!, placeZ!);
        const { x, y, z } = point.project(camera);
        return [x, y, z] as const;
      },
      [place[0], heightAt(...place), place[1]]
    );
    if (Math.abs(x) > 0.9 || Math.abs(y) > 0.9 || depth > 1) continue;
    const spot = [((x + 1) / 2) * WIDTH, ((1 - y) / 2) * HEIGHT] as const;
    if (!(await isStreetAt(...spot))) continue;
    tried += 1;
    await page.mouse.click(...spot);
    await wait(GLIDE);
    const panel = page.locator('#panel');
    if (await panel.isVisible()) await panel.locator('.close').click();
    if (apart(await standing(), place) < 0.2) {
      report('a click on the ground steps there', true);
      return;
    }
  }
  report('a click on the ground steps there', false, `${tried} places tried`);
};

/** Whether the street is on top there. In a small window, buttons may be. */
const isStreetAt = (x: number, y: number) =>
  page.evaluate(
    (at) => document.elementFromPoint(at[0]!, at[1]!)?.id === 'view',
    [x, y]
  );

const testPanel = async () => {
  const panel = page.locator('#panel');
  for (const [x, y] of [
    [0.5, 0.4],
    [0.4, 0.25],
    [0.6, 0.25],
    [0.5, 0.15],
    [0.75, 0.3],
    [0.25, 0.3],
    [0.75, 0.45],
    [0.25, 0.45],
  ] as const) {
    if (await panel.isVisible()) break;
    if (!(await isStreetAt(WIDTH * x, HEIGHT * y))) continue;
    await page.mouse.click(WIDTH * x, HEIGHT * y);
    await wait(0.1);
  }
  const isOpen = await panel.isVisible();
  report('a click on a building opens its panel', isOpen);
  if (!isOpen) return;
  report(
    'the panel names the building',
    /Lots? \d+/.test(await panel.innerText()),
    (await panel.innerText()).split('\n').slice(1, 4).join(' ')
  );
  const image = panel.locator('img');
  const source = await image.getAttribute('src');
  const file = path.join(PHOTO_DIR, (source ?? '').replace('/photos/', ''));
  if (source && !source.startsWith('http') && !existsSync(file)) {
    console.log(`skip  photo in the panel: ${file} is not in this store`);
  } else {
    const width = await image.evaluate(async (node) => {
      const picture = node as HTMLImageElement;
      await picture.decode().catch(() => undefined);
      return picture.naturalWidth;
    });
    report('the panel shows the photo', width > 0, source ?? 'no photo');
  }
  await panel.locator('.close').click();
  report('the panel closes', !(await panel.isVisible()));
};

const testWalls = async (scene: Scene) => {
  await page.keyboard.press('m');
  const solids = solidsOf(scene);
  const from = await standing();
  const trail: PlanPoint[] = [from];
  let metWall = false;
  // Straight at the front, then along it into whatever comes next.
  for (const angle of [0, 0.8, -1.6]) {
    if (angle !== 0) await turn(angle);
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    trail.push(...(await wait(WALK)));
    await page.keyboard.up('w');
    const [x, z] = await standing();
    const yaw = await heading();
    const ahead: PlanPoint = [x - Math.sin(yaw), z - Math.cos(yaw)];
    metWall ||= !isClear(solids, ahead, 0);
    await page.keyboard.up('Shift');
  }
  // Between two frames too, or a runner could jump through something thin.
  const inWall = trail.slice(1).some((end, index) => {
    const start = trail[index]!;
    return [0, 0.25, 0.5, 0.75, 1].some(
      (share) =>
        !isClear(
          solids,
          [
            start[0] + (end[0] - start[0]) * share,
            start[1] + (end[1] - start[1]) * share,
          ],
          0
        )
    );
  });
  const farthest = Math.max(...trail.map((point) => apart(from, point)));
  report('free walk moves', farthest > 1, `${farthest.toFixed(1)} m away`);
  report(
    'free walk stops at walls',
    metWall && !inWall,
    metWall ? '' : 'met none'
  );
  await page.keyboard.press('m');
};

const testBlockButtons = async (block: number) => {
  const from = await standing();
  const button = page.locator(`#blocks button:not([data-block="${block}"])`);
  const next = button.first();
  await next.click();
  const name = await next.innerText();
  await page.waitForFunction(
    (text) =>
      [...document.querySelectorAll('#blocks button')].some(
        (node) =>
          node.textContent === text &&
          node.getAttribute('aria-pressed') === 'true'
      ),
    name
  );
  await wait(0.1);
  report(`block button ${name}`, apart(from, await standing()) > 0.01);
};

for (const block of blocks) {
  console.log(`Block ${block}`);
  const started = performance.now();
  problems.length = 0;
  const scene = await readJson<Scene>(sceneFile(block));
  await viewer.open(`block=${block}`);
  await findCamera();
  report('loads', true);
  await setDrawing(false);
  await testPanel();
  await testWalls(scene);
  await testSteps();
  await testGroundClick(scene);
  await testToggle('m', 'movement');
  await testToggle('f', 'fronts');
  await testToggle('b', 'color');
  await setDrawing(true);
  const atFirst = await colorSpread();
  await page.keyboard.press('b');
  await wait(0.1);
  const inColor = await colorSpread();
  await viewer.open(`block=${block}`);
  await findCamera();
  const afterReload = await colorSpread();
  report(
    'opens in grey; B turns on colour, which is remembered after a reload',
    atFirst < GREY && inColor > GREY && afterReload > GREY,
    [atFirst, inColor, afterReload]
      .map((spread) => spread.toFixed(1))
      .join(', ')
  );
  await page.keyboard.press('b');
  await setDrawing(false);
  await testBlockButtons(block);
  const messages = [...new Set(problems)];
  report('no console errors', messages.length === 0, messages.join(' | '));
  const seconds = Math.round((performance.now() - started) / 1000);
  console.log(`${seconds} s`);
}
await viewer.close();
if (failures > 0) {
  console.error(`${failures} checks failed`);
  process.exitCode = 1;
}
