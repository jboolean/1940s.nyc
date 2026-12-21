import { readJson } from './block.ts';
import { savedFrontMarks, type StreetItem } from './frontMarks.ts';
import { type Point } from './camera.ts';
import { streetTruthFile } from './paths.ts';

type Truth = {
  photos: {
    identifier: string;
    items: { type: StreetItem['type']; at: Point }[];
  }[];
};

/** Grid units between a marked and a true ground point. */
const NEAR = 90;
const READER = { model: 'sonnet', effort: 'low' };

const { photos } = await readJson<Truth>(streetTruthFile);
let found = 0;
let total = 0;
for (const { identifier, items } of photos) {
  const marks = await savedFrontMarks(READER, identifier);
  if (!marks?.street) {
    console.log(`${identifier}: not read yet`);
    continue;
  }
  const read = marks.street.items.filter(({ type }) => type !== 'board');
  for (const { type, at } of items) {
    total += 1;
    const match = read.findIndex(
      ({ type: other, box: [left, , right, bottom] }) =>
        other === type &&
        (Math.hypot((left + right) / 2 - at[0], bottom - at[1]) < NEAR ||
          (at[0] > left && at[0] < right && Math.abs(bottom - at[1]) < NEAR))
    );
    if (match >= 0) found += 1;
    else console.log(`${identifier}: missed the ${type} at ${at.join(', ')}`);
    if (match >= 0 && type !== 'railing') read.splice(match, 1);
  }
  for (const { type, what, box } of read) {
    console.log(`${identifier}: also ${type}, ${what}, ${box.join(' ')}`);
  }
}
console.log(`${found} of ${total} items found`);
