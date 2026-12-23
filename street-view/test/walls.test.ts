import assert from 'node:assert/strict';
import { test } from 'node:test';
import { align } from '../src/alignLayers.ts';
import { projectToPhoto, type FrontPose, type Point } from '../src/camera.ts';
import { closeHoles } from '../src/closeHoles.ts';
import { hangSign } from '../src/hangingSigns.ts';
import { carryOn } from '../src/mendLayer.ts';
import { pavingFrom } from '../src/paving.ts';
import type { Layer } from '../src/wallLayers.ts';
import { toWall } from '../src/wallViews.ts';

const pose: FrontPose = {
  across: -3,
  away: 14,
  yaw: 0.5,
  pitch: 0.1,
  roll: 0.01,
  height: 15,
  eyeHeight: 1.6,
};

test('a point of the photo leads back to its place on the wall', () => {
  for (const at of [
    [0, 0],
    [6, 12],
    [11, 3],
  ] as Point[]) {
    const back = toWall(pose, projectToPhoto(pose, at))!;
    assert.ok(Math.hypot(back[0] - at[0], back[1] - at[1]) < 0.01);
  }
});

test('a hanging sign is found where it hangs', () => {
  const outline = (
    [
      [0.15, 6],
      [1.2, 6],
      [1.2, 4],
      [0.15, 4],
    ] as Point[]
  ).map(([out, up]) => projectToPhoto(pose, [5, up], out));
  const sign = hangSign(
    { type: 'sign', outline, out: 1.2, facing: 'along' } as never,
    pose,
    10
  )!;
  assert.ok(Math.abs(sign.x - 5) < 0.15);
  assert.ok(Math.abs(sign.to - 1.2) < 0.15);
  assert.ok(Math.abs(sign.top - 6) < 0.15);
});

const [WIDTH, HEIGHT] = [1200, 900];
/** A wall with windows every 3 m, moved and stretched. */
const wall = (shift = 0, up = 1): Layer => {
  const grey = new Uint8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y += 1)
    for (let x = 0; x < WIDTH; x += 1) {
      const [u, v] = [x - shift, (HEIGHT - y) / up];
      const isWindow = (u + 3000) % 300 > 180 && v % 330 > 130 && u > 200;
      grey[y * WIDTH + x] = isWindow ? 50 : 160;
    }
  return { grey, usable: new Uint8Array(grey.length).fill(255) };
};

test('two photos of one wall are laid on each other', async () => {
  const fit = (await align(wall(), wall(40, 1.1), WIDTH, HEIGHT))!;
  assert.ok(fit.alike > 0.6);
  assert.ok(Math.abs(fit.up - 1 / 1.1) < 0.03);
  assert.ok(Math.abs(fit.shift + 0.4) < 0.2);
});

test('a wall is carried on in the rhythm of its windows', async () => {
  const whole = wall();
  const cut = wall();
  for (let index = 0; index < cut.grey.length; index += 1)
    if (index % WIDTH > 860) {
      cut.grey[index] = 0;
      cut.usable[index] = 0;
    }
  await carryOn(cut, WIDTH, HEIGHT);
  const off = cut.grey.reduce(
    (sum, value, index) => sum + Math.abs(value - whole.grey[index]!),
    0
  );
  assert.ok(off / cut.grey.length < 6);
});

test('no hole is left at the foot of a front', () => {
  const { grey } = wall();
  const covered = new Uint8Array(grey.length).fill(1);
  for (let index = WIDTH * (HEIGHT - 150); index < grey.length; index += 1) {
    grey[index] = 0;
    covered[index] = 0;
  }
  closeHoles(grey, covered, WIDTH, HEIGHT);
  assert.ok(covered.every((value) => value === 1));
  assert.ok(grey[WIDTH * (HEIGHT - 100) + 100]! > 80);
});

test('one sure photo of a road outweighs two unsure ones', () => {
  const seen = (road: 'stone block' | 'asphalt', isSure: boolean) => ({
    street: 'Hudson Street',
    road,
    isSure,
  });
  const { paving } = pavingFrom([
    seen('stone block', true),
    seen('asphalt', false),
    seen('asphalt', false),
  ]).get('Hudson Street')!;
  assert.equal(paving, 'block');
});
