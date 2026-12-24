import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BANDS,
  defaults,
  mixAt,
  neutral,
  PRESETS,
  settingsFrom,
  TABLE_SIZE,
  tableOf,
  toneAt,
} from '../viewer/darkroom.ts';

const shares = Array.from({ length: 256 }, (_, value) => value / 255);

test('neutral settings change nothing', () => {
  for (const value of shares) {
    assert.ok(Math.abs(toneAt(value, neutral()) - value) < 1e-9);
  }
  assert.deepEqual(tableOf(neutral(), new Uint8Array(TABLE_SIZE * 4)), {
    hasMix: false,
    hasTone: false,
  });
});

test('each band rules its own hue and shares smoothly with its neighbours', () => {
  for (const { key, hue } of BANDS) {
    assert.equal(mixAt(hue, { ...neutral(), [key]: 100 }), 1);
  }
  const even = Object.fromEntries(BANDS.map(({ key }) => [key, 50]));
  for (let hue = 0; hue < 360; hue += 1) {
    assert.ok(Math.abs(mixAt(hue, even) - 0.5) < 1e-9);
  }
  const reds = { ...neutral(), reds: 100 };
  assert.ok(mixAt(350, reds) > 0.5);
  assert.equal(mixAt(200, reds), 0);
});

test('no setting at its end makes tones change places', () => {
  const ends = ['contrast', 'highlights', 'shadows', 'whites', 'blacks'];
  for (const key of ends) {
    for (const value of [-100, 100]) {
      const curve = shares.map((share) =>
        toneAt(share, { ...neutral(), [key]: value })
      );
      assert.ok(
        curve.every((out, at) => at === 0 || out >= curve[at - 1]! - 1e-9),
        `${key} ${value}`
      );
    }
  }
});

test('a stop of exposure doubles the light, and levels set the ends', () => {
  const linear = (value: number) => ((value + 0.055) / 1.055) ** 2.4;
  const brighter = toneAt(0.4, { ...neutral(), exposure: 1 });
  assert.ok(Math.abs(linear(brighter) - 2 * linear(0.4)) < 1e-9);
  const levels = { ...neutral(), blackPoint: 51, outputWhite: 204 };
  assert.equal(toneAt(0.2, levels), 0);
  assert.equal(toneAt(1, levels), 0.8);
});

test('stored and preset settings stay within their ranges', () => {
  assert.equal(settingsFrom({ blues: 900, gamma: 'high' }).blues, 100);
  assert.equal(settingsFrom({ gamma: 'high' }).gamma, 1);
  assert.deepEqual(settingsFrom(null), defaults());
  for (const { set } of PRESETS) {
    const whole = { ...defaults(), ...set };
    assert.deepEqual(settingsFrom(whole), whole);
  }
});
