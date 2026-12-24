import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pavingFrom } from '../src/paving.ts';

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
