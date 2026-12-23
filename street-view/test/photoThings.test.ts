import assert from 'node:assert/strict';
import { test } from 'node:test';
import { typeOfThing } from '../src/photoThings.ts';

test('plain words give the type of a thing', () => {
  const cases = {
    'pole with street lamps': 'lamp',
    'bare tree with guard': 'tree',
    'street tree': 'tree',
    'lamp post with traffic light': 'traffic-light',
    'lot number board': 'board',
    'parked sedan': 'car',
    'laundry wagon with horse': 'horse-cart',
    'woman with baby carriage': 'baby-carriage',
    'something strange': 'other',
  };
  for (const [words, type] of Object.entries(cases))
    assert.equal(typeOfThing(words), type, words);
});
