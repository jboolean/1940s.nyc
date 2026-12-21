import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tint } from '../src/tint.ts';

test('colour leaves the brightness of the photo alone', () => {
  const greys = Uint8Array.from([20, 90, 140, 230]);
  const brick = [140, 84, 64];
  const tinted = tint(
    greys,
    Uint8Array.from({ length: greys.length * 3 }, (_, at) => brick[at % 3]!)
  );
  greys.forEach((grey, index) => {
    const [red, green, blue] = tinted.subarray(index * 3, index * 3 + 3);
    const brightness = red! * 0.2126 + green! * 0.7152 + blue! * 0.0722;
    assert.ok(Math.abs(brightness - grey) < 2, `${grey} became ${brightness}`);
  });
  assert.ok(tinted[3]! > tinted[5]!, 'brick is redder than it is blue');
});
