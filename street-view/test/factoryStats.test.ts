import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  alone,
  commandKind,
  costOf,
  lanes,
  overlap,
  union,
} from '../src/factoryStats.ts';

test('overlapping and touching time is counted once', () => {
  assert.deepEqual(
    union([
      [5, 6],
      [0, 2],
      [1, 3],
      [3, 4],
    ]),
    [
      [0, 4],
      [5, 6],
    ]
  );
});

test('workers at once, over the time in which anything ran', () => {
  const result = overlap([
    // Two calls of one worker that overlap count once.
    [
      [0, 10],
      [5, 10],
    ],
    [[5, 15]],
    [[100, 110]],
  ]);
  assert.equal(result.running, 25);
  assert.equal(result.average, 30 / 25);
  assert.equal(result.most, 2);
  assert.equal(result.one, 20);
});

test('one that ends as another starts is not two at once', () => {
  assert.equal(overlap([[[0, 1]], [[1, 2]]]).most, 1);
});

test('the time in which the lead worked alone', () => {
  assert.equal(
    alone(
      [[0, 10]],
      [
        [2, 4],
        [3, 5],
        [9, 20],
      ]
    ),
    6
  );
});

test('calls need as many lanes as ran at once', () => {
  const calls = [
    { start: 0, end: 3 },
    { start: 1, end: 2 },
    { start: 2, end: 4 },
    { start: 3, end: 5 },
  ];
  assert.equal(lanes(calls).length, 2);
});

test('list prices, with the dearer long cache', () => {
  const none = { input: 0, write5m: 0, write1h: 0, read: 0, output: 0 };
  const million = 1e6;
  assert.equal(costOf('large', { ...none, write5m: million }), 5);
  assert.equal(costOf('large', { ...none, write1h: million }), 8);
  assert.equal(costOf('medium', { ...none, output: million }), 10);
});

test('a command is only named by what it runs', () => {
  assert.equal(
    commandKind('flock x.lock node src/9-build-scene.ts 289'),
    'build scene'
  );
  assert.equal(commandKind('cd a && node src/13-walk.ts 621'), 'walk test');
  assert.equal(commandKind('cat src/13-walk.ts'), 'other');
  assert.equal(commandKind('git status'), 'git');
  assert.equal(commandKind('sleep 60; ls'), 'waiting');
});
