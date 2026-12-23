import letters from '../data/sign-letters.json' with { type: 'json' };

/**
 * Sets lines in the lettering of Manhattan's enamelled street signs. It was
 * never a typeface. How data/sign-letters.json was made is in
 * process/street-signs.md. Letters are 1 high, with y up from their feet.
 */
type Dot = [x: number, y: number];
export type Letter = { width: number; outlines: Dot[][] };
export type PlacedLetter = { letter: Letter; x: number };
export type Line = {
  /** How far letters are pressed together sideways: 1 is their own width. */
  condensed: number;
  /** Height of a capital. */
  size: number;
  width: number;
  letters: PlacedLetter[];
};

/** An outline is written as "x,y x,y …". */
const LETTERS = Object.fromEntries(
  Object.entries(letters).map(([character, { width, outlines }]) => [
    character,
    {
      width,
      outlines: outlines.map((outline) =>
        outline.split(' ').map((dot) => dot.split(',').map(Number) as Dot)
      ),
    },
  ])
) as Record<string, Letter | undefined>;
const ROWS = 24;
/** The ground that shows between two upright letters, as a share of a capital. */
const SPACE = { usual: 0.27, closest: 0.11, word: 0.5, deepest: 0.32 };
const NARROWEST = 0.45;

/** How far in the ink begins, from the left or the right, by height. */
const sideOf = ({ outlines, width }: Letter, isRight: boolean) =>
  Array.from({ length: ROWS }, (_, row) => {
    const y = (row + 0.5) / ROWS;
    let nearest = width;
    for (const outline of outlines) {
      outline.forEach(([ax, ay], index) => {
        const [bx, by] = outline[(index + 1) % outline.length]!;
        if (ay > y === by > y) return;
        const x = ax + ((y - ay) / (by - ay)) * (bx - ax);
        nearest = Math.min(nearest, isRight ? width - x : x);
      });
    }
    return nearest;
  });

/**
 * The space between two letters, set so that about the same amount of ground
 * shows between each pair. That is what the eye goes by, not the boxes.
 */
const spaceBetween = (left: Letter, right: Letter) => {
  const [a, b] = [sideOf(left, true), sideOf(right, false)];
  const open = a.map((value, row) => value + b[row]!);
  const mean =
    open.reduce((sum, value) => sum + Math.min(value, SPACE.deepest), 0) / ROWS;
  return Math.max(SPACE.usual - mean, SPACE.closest - Math.min(...open));
};

/** Sets a line in the space there is: narrower letters before smaller ones. */
export const fitLine = (text: string, room: number, height: number): Line => {
  const placed: PlacedLetter[] = [];
  let x = 0;
  let before: Letter | null = null;
  for (const character of text) {
    if (character === ' ') {
      x += SPACE.word;
      before = null;
      continue;
    }
    const letter = LETTERS[character];
    if (!letter) throw new Error(`Street signs have no letter ${character}`);
    if (before) x += spaceBetween(before, letter);
    placed.push({ letter, x });
    x += letter.width;
    before = letter;
  }
  const condensed = Math.max(NARROWEST, Math.min(1, room / (x * height)));
  const size = Math.min(height, room / (x * condensed));
  return { condensed, size, width: x * condensed * size, letters: placed };
};
