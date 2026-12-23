import assert from 'node:assert/strict';
import test from 'node:test';
import { groundThrough, heightOn } from '../src/ground.ts';

const hill = [
  { at: [0, 0], height: 1 },
  { at: [100, 0], height: 3 },
  { at: [0, 100], height: 2 },
  { at: [100, 100], height: 7 },
] as { at: [number, number]; height: number }[];

test('the ground goes through every known height', () => {
  const heightAt = groundThrough(hill, 0);
  for (const { at, height } of hill)
    assert.ok(Math.abs(heightAt(at) - height) < 1e-6);
});

test('a slope stays a slope between and is level far outside', () => {
  const plane = hill.map(({ at }) => ({ at, height: at[0] / 50 }));
  const heightAt = groundThrough(plane, 0);
  assert.ok(Math.abs(heightAt([25, 60]) - 0.5) < 1e-6);
  assert.equal(heightAt([500, 50]), heightAt([900, 50]));
});

test('two heights are not enough', () => {
  assert.throws(() => groundThrough(hill.slice(0, 2), 0));
});

test('a grid gives its own heights, those between, and its rim beyond', () => {
  const heightAt = heightOn({
    from: [-10, -10],
    step: 10,
    rows: [
      [0, 0, 0],
      [0, 2, 4],
      [0, 4, 8],
    ],
  });
  assert.equal(heightAt(0, 0), 2);
  assert.equal(heightAt(5, 0), 3);
  assert.equal(heightAt(50, 50), 8);
});
