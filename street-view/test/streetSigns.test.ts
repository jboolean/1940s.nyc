import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SceneItem, SceneStreet } from '../src/scene.ts';
import { fitLine } from '../src/signLetters.ts';
import { addStreetSigns, type SignRecord } from '../src/streetSigns.ts';

const street = (
  name: string,
  left: [number, number],
  right: [number, number],
  normal: [number, number]
): SceneStreet => ({
  name,
  left,
  right,
  normal,
  width: 15,
  sidewalk: 4,
  paving: 'asphalt',
  elevatedRailway: false,
});
// A square block; x runs east and z south.
const STREETS = [
  street('North Street', [100, 0], [0, 0], [0, -1]),
  street('West Street', [0, 0], [0, 100], [-1, 0]),
  street('South Street', [0, 100], [100, 100], [0, 1]),
  street('East Street', [100, 100], [100, 0], [1, 0]),
];
const RECORD: SignRecord = {
  stand: 'post',
  why: '',
  oneWay: [{ street: 'South Street', toward: 'west', why: '' }],
};

test('names stand at two corners of a crossing, diagonally', () => {
  const items: SceneItem[] = [];
  addStreetSigns(items, STREETS, RECORD);
  assert.equal(items.length, 8);
  const [near, far] = items.filter(({ what }) =>
    what.startsWith('corner: South Street')
  );
  assert.deepEqual(near!.at.map(Math.round), [-3, 103]);
  assert.deepEqual(far!.at.map(Math.round), [-12, 112]);
});

test('plates point away from the crossing, arrows the way of traffic', () => {
  const items: SceneItem[] = [];
  addStreetSigns(items, STREETS, RECORD);
  for (const { what, side, signs } of items) {
    if (!what.startsWith('corner: South Street')) continue;
    const [south, west] = signs!;
    assert.equal(south!.out[0], side === 'near' ? 1 : -1);
    assert.equal(west!.out[1], side === 'near' ? -1 : 1);
    assert.equal(south!.toward![0], -1);
    assert.equal(west!.toward, null);
  }
});

test('a lamp close to the corner carries the names', () => {
  const lamp: SceneItem = {
    type: 'lamp',
    what: 'lamp',
    at: [2, 102],
    along: [1, 0],
    side: 'near',
    lots: [],
  };
  const items = [lamp];
  addStreetSigns(items, STREETS, RECORD);
  assert.equal(lamp.signs?.length, 2);
  assert.equal(items.length, 8);
});

test('long names get narrower letters, not lower ones', () => {
  const [short, long] = ['DEY ST.', 'WASHINGTON ST.'].map((text) =>
    fitLine(text, 0.5, 0.08)
  );
  assert.equal(short!.condensed, 1);
  assert.ok(long!.condensed < 0.9);
  assert.equal(long!.size, 0.08);
  assert.ok(long!.width <= 0.5001);
});
