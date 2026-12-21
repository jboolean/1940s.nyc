import { distance } from 'fastest-levenshtein';

const letters = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Shorter pieces than this turn up in other signs by chance. */
const MIN_LETTERS = 4;
const MAX_DIFFERENCE = 0.34;

/** Whether two readings are of the same sign, allowing for misread letters. */
export const isSameSign = (one: string, other: string) => {
  const [a, b] = [letters(one), letters(other)];
  if (!a || !b) return false;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (short.length >= MIN_LETTERS && long.includes(short)) return true;
  return distance(a, b) / long.length <= MAX_DIFFERENCE;
};
