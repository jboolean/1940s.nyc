import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldOf, LENSES, magnified, USUAL_LENS } from '../viewer/lens.ts';

test('a lens of twice the length shows all twice as large', () => {
  assert.ok(Math.abs(magnified(fieldOf(USUAL_LENS)) - 1) < 1e-9);
  assert.ok(Math.abs(magnified(fieldOf(USUAL_LENS * 2)) - 2) < 1e-9);
});

test('the usual lens is one of those to choose from', () => {
  assert.ok(LENSES.includes(USUAL_LENS));
  assert.ok(Math.abs(fieldOf(USUAL_LENS) - 62) < 0.1);
});
