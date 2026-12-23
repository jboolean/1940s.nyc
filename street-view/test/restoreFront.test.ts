import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CITY_LIMIT,
  flatWords,
  layOut,
  judge,
  refusal,
  wallRows,
  wordsOf,
  type Restored,
} from '../src/restoreFront.ts';

const line = (front: string, accepted = false) =>
  ({ block: 289, front, model: 'm', accepted }) as Restored;

test('the budget stops at the city and the block limit', () => {
  assert.equal(CITY_LIMIT, 6847);
  assert.equal(refusal([], 289, 'a', 'm', 1), null);
  assert.equal(refusal([line('a')], 289, 'a', 'm', 1), null);
  assert.match(refusal([line('a')], 289, 'b', 'm', 1)!, /limit of 1/);
  assert.match(refusal([line('a', true)], 289, 'a', 'm', 1)!, /already/);
  assert.match(refusal([line('a'), line('a')], 289, 'a', 'm', 1)!, /2 times/);
  assert.equal(refusal([line('a'), line('a')], 289, 'a', 'other', 1), null);
  assert.equal(refusal([line('a'), line('a')], 289, 'a', 'm', 1, 3), null);
  const full = Array.from({ length: CITY_LIMIT }, (_, i) => line(`${i}`));
  assert.match(refusal(full, 1, 'b', 'm', 9)!, /city/);
});

test('words with letters missing are not allowed words', () => {
  assert.deepEqual(wordsOf(['BELMONT HOTEL / BELMA? HOTEL; …TS', '25¢']), [
    'BELMONT',
    'HOTEL',
    '25',
  ]);
});

test('only what matters fails an answer', () => {
  const check = {
    columns: 4,
    storeys: 5,
    words: ['Hotel', 'BRRYNEL'],
    large: ['fire escape'],
    small: ['wire'],
    straightOn: true,
    madeUp: [],
  };
  const unsure = { storeys: { value: 6, sure: false }, columns: null };
  const counted = { columns: 5, storeys: null };
  assert.deepEqual(judge(check, unsure, ['HOTEL'], counted), {
    problems: [
      '4 columns, the photo shows 5',
      'words not read: BRRYNEL',
      'left in front: fire escape',
    ],
    notes: ['5 storeys, record 6', 'wire'],
  });
  const sure = { storeys: { value: 6, sure: true }, columns: null };
  const fine = { ...check, words: [], large: [] };
  const none = { columns: null, storeys: null };
  assert.deepEqual(judge(fine, sure, [], none).problems, [
    '5 storeys, record 6',
  ]);
  const photo = { columns: null, storeys: 5 };
  assert.deepEqual(judge(fine, sure, [], photo).problems, []);
});

test('sky and sidewalk are cut off', () => {
  // Two rows of sky, wall, and three rows of light sidewalk at the foot.
  const rows = Array.from({ length: 100 }, (_, y) =>
    y < 2 ? 250 : y < 97 ? 90 : 180
  );
  const grey = Uint8Array.from(rows.flatMap((value) => [value, value]));
  assert.deepEqual(wallRows(grey, 2, 100), [2, 97]);
});

test('the wall keeps its proportions on the canvas', () => {
  const { shape, box, canvas } = layOut(6.8, 17.8);
  assert.equal(shape, '9:16');
  assert.ok(Math.abs(box.width / box.height - 6.8 / 17.8) < 0.002);
  assert.ok(box.left > 0 && box.width < canvas.width);
});

test('words go away with the sign that sticks out', () => {
  assert.deepEqual(
    flatWords('BELMONT HOTEL; BELMONT HOTEL; STORE TO LET', ['Belmont Hotel']),
    ['BELMONT', 'HOTEL', 'STORE', 'TO', 'LET']
  );
  assert.deepEqual(flatWords('CHINESE LAUNDRY', ['CHINESE LAUNDRY']), []);
  assert.deepEqual(
    flatWords('KEE HONG NOODLE MFG CO', ['NEE HING NOODLE MFG CO']),
    []
  );
});
