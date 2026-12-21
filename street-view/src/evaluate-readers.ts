import { readerFromArgs } from './args.ts';
import { readJson } from './block.ts';
import { truthFile } from './paths.ts';
import { readLots } from './photoContext.ts';
import { readerName, readMissing, savedReading } from './readers.ts';
import type { Reading } from './schema.ts';

type FieldName = Exclude<keyof Reading['building'], 'signs' | 'other'>;
type Truth = {
  photos: {
    identifier: string;
    /** Left and right edge of the building, as percentages of the width. */
    target: [number, number];
    /** Acceptable answers; null where the photo does not settle it. */
    expected: Partial<Record<FieldName, unknown[] | null>>;
    signWords: string[];
  }[];
};

const { reader } = readerFromArgs();
const { photos } = await readJson<Truth>(truthFile);
const blocks = new Set(
  photos.map(({ identifier }) => Number(identifier.split('_').at(-2)))
);
const sample = new Set(photos.map(({ identifier }) => identifier));
for (const block of blocks) {
  await readMissing(
    await readLots(block),
    ({ photo }) => sample.has(photo.identifier),
    reader,
    'evaluation'
  );
}

const scores = new Map<string, { right: number; of: number }>();
const score = (field: string, right: number, of = 1) => {
  const total = scores.get(field) ?? { right: 0, of: 0 };
  scores.set(field, { right: total.right + right, of: total.of + of });
};
const lettersOnly = (value: string) =>
  value.toUpperCase().replaceAll(/[^A-Z0-9]/g, '');
const mistakes: string[] = [];

for (const { identifier, target, expected, signWords } of photos) {
  const reading = await savedReading(reader, identifier);
  const center =
    reading && (reading.target.leftPercent + reading.target.rightPercent) / 2;
  const onTarget =
    center !== null && center >= target[0] && center <= target[1];
  score('right building', Number(onTarget));
  if (!onTarget) {
    mistakes.push(`${identifier} building at ${center}, not ${target}`);
  }
  for (const [field, accepted] of Object.entries(expected)) {
    if (!accepted) continue;
    const answer = reading?.building[field as FieldName].value;
    const right = accepted.includes(answer);
    score(field, Number(right));
    if (!right) {
      mistakes.push(`${identifier} ${field} ${answer}, not ${accepted}`);
    }
  }
  const signText = lettersOnly(
    reading?.building.signs.map(({ text }) => text).join() ?? ''
  );
  const found = signWords.filter((word) =>
    signText.includes(lettersOnly(word))
  );
  if (signWords.length > 0) score('signs', found.length, signWords.length);
}

console.log(mistakes.join('\n'));
console.log(`\n${readerName(reader)}`);
for (const [field, { right, of }] of scores) {
  console.log(
    `${field.padEnd(16)} ${`${right}/${of}`.padStart(6)} ${Math.round((right / of) * 100)}%`
  );
}
