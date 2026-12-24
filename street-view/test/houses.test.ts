import assert from 'node:assert/strict';
import test from 'node:test';
import { readHouse, writeHouse, type HouseFacts } from '../src/houseFile.ts';
import { bodyBehind, stepAreas, type House } from '../src/houses.ts';

const facts: HouseFacts = {
  name: 'test',
  width: 8,
  top: 12,
  roof: 11,
  deep: 2,
  isWhole: false,
  steps: [[1, 3, 3.6]],
  drawn: 0.2,
  light: 200,
  photos: ['a'],
  from: [-1, 0, -2],
  unit: 0.001,
  corners: 3,
  triangles: 1,
  picture: [64, 64],
};
/** On a street that runs east, with the front facing south. */
const house: House = {
  facts,
  fronts: ['front'],
  left: [10, 20],
  along: [1, 0],
  normal: [0, 1],
  fit: { across: 1, up: 1 },
  steps: { from: 0.6, share: 0.5 },
};

test('a house comes out of its file as it went in', async () => {
  const shape = {
    position: Float32Array.of(-1, 0, -2, 7, 0, 0, 7, 11, 0.5),
    normal: Int8Array.of(0, 0, 127, 0, 0, 127, 0, 0, -127),
    uv: Uint16Array.of(0, 0, 65535, 0, 7, 9),
    tone: Uint8Array.of(255, 10, 20),
    index: Uint32Array.of(0, 1, 2),
  };
  const read = await readHouse(await writeHouse(facts, shape));
  assert.deepEqual(read.facts, facts);
  read.shape.position.forEach((value, at) =>
    assert.ok(Math.abs(value - shape.position[at]!) < facts.unit)
  );
  assert.deepEqual(read.shape.uv, shape.uv);
  assert.deepEqual(read.shape.normal, shape.normal);
  assert.deepEqual(read.shape.tone, shape.tone);
  assert.deepEqual(read.shape.index, shape.index);
});

test('the body of the map goes on where the model ends', () => {
  const ring: [number, number][] = [
    [10, 20],
    [18, 20],
    [18, 0],
    [10, 0],
    [10, 20],
  ];
  const { rings, height } = bodyBehind(house, [ring]);
  assert.equal(height, 11);
  assert.equal(Math.max(...rings[0]!.map(([, z]) => z)), 18);
  assert.equal(Math.min(...rings[0]!.map(([, z]) => z)), 0);
  const whole = { ...house, facts: { ...facts, isWhole: true } };
  assert.deepEqual(bodyBehind(whole, [ring]).rings, []);
});

test('steps are drawn together to leave room on the sidewalk', () => {
  const [area] = stepAreas(house);
  assert.deepEqual(area!.slice(0, 2), [
    [11, 20],
    [13, 20],
  ]);
  assert.ok(Math.abs(area![2]![1] - 22.1) < 1e-9);
});
