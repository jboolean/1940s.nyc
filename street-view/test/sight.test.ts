import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBehindDeck, sightOf, type Railway } from '../src/sight.ts';

// A street 16 m wide along x, with its houses at z = 0.
const railway: Railway = {
  left: [0, 0],
  right: [40, 0],
  normal: [0, 1],
  width: 16,
};

test('the railway hides the storeys, not the shops, from across it', () => {
  const eye: [[number, number], number] = [[5, 10], 1.6];
  assert.equal(isBehindDeck(eye, [[5, 0], 3], railway), false);
  assert.equal(isBehindDeck(eye, [[5, 0], 12], railway), true);
});

test('a camera between the houses and the deck sees the whole wall', () => {
  const eye: [[number, number], number] = [[5, 3], 1.6];
  assert.equal(isBehindDeck(eye, [[30, 0], 18], railway), false);
});

test('a wall is of use near the camera and not far along the street', () => {
  const pose = {
    across: -4,
    away: 3,
    yaw: -1.2,
    pitch: 0,
    roll: 0,
    height: 10,
    eyeHeight: 1.6,
  };
  const wall = {
    left: [0, 0] as [number, number],
    right: [30, 0] as [number, number],
    normal: [0, 1] as [number, number],
    width: 30,
  };
  const shows = sightOf(pose, wall, 2800);
  assert.equal(shows(2, 6), true);
  assert.equal(shows(25, 6), false);
});
