import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PIXELS_PER_METER } from '../src/flattenFront.ts';
import { dropGround, hungOn } from '../src/wallLayers.ts';
import { isLater, type WallReading } from '../src/wallReading.ts';

const thing = (type: string) => ({
  type,
  outline: [
    [0, 0],
    [1, 0],
    [1, 1],
  ] as [number, number][],
});
const reading = (free: string[], attached: string[] = []) =>
  ({
    free: free.map(thing),
    attached: attached.map(thing),
  }) as unknown as WallReading;

test('a photo ending in a letter, without a lot board, is a later one', () => {
  assert.equal(isLater('rec_289_0033a', reading(['parked car'])), true);
  assert.equal(isLater('rec_289_0012a', reading(['sign board'])), true);
  assert.equal(
    isLater('rec_289_0040a', reading(['lot board on stand'])),
    false
  );
  assert.equal(isLater('rec_289_0033', reading([])), false);
});

test('a later photo gives no sign, marquee or awning', () => {
  const hung = ['flat sign', 'marquee', 'awning', 'cornice', 'fire escape'];
  assert.equal(hungOn(reading([], hung)).length, 3);
});

test('a later photo gives no ground floor', () => {
  const usable = new Uint8Array(10 * PIXELS_PER_METER).fill(255);
  dropGround(usable, 1, 10);
  assert.equal(usable[5 * PIXELS_PER_METER], 255);
  assert.equal(usable[6 * PIXELS_PER_METER], 0);
});
