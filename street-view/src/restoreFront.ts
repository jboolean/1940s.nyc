import { z } from 'zod';

/**
 * The image model that is asked if none is named, by its name at OpenRouter.
 * The owner took it as an example: compare others by the lines of the log.
 */
export const DEFAULT_IMAGE_MODEL = 'google/gemini-nano-banana-3';

/** The city's tax photos of 1940, and the share of them that may be made so. */
const CITY_PHOTOS = 684_728;
const SHARE = 0.01;
export const CITY_LIMIT = Math.floor(CITY_PHOTOS * SHARE);

/** A first answer, and once more if it fails the check. */
export const ATTEMPTS = 2;

export type Restored = {
  at: string;
  block: number;
  front: string;
  photo: string;
  model: string;
  attempt: number;
  cost: number;
  /** What was counted in the photo before the picture was asked for. */
  counted?: Counted;
  /** What the check saw, or null if it could not be made. */
  checks: Check | null;
  /** What counts against it, and what is only worth knowing. */
  problems: string[];
  notes?: string[];
  accepted: boolean;
  /** Every such picture is partly invented, and is marked so. */
  /** Why a person took it against the check. */
  overruled?: string;
  partlyInvented: true;
};

/**
 * Why a front may not be asked for, or null. The city's limit counts every
 * picture paid for, by any model; a block's limit counts the fronts tried.
 */
export const refusal = (
  log: Restored[],
  block: number,
  front: string,
  model: string,
  blockLimit: number,
  attempts = ATTEMPTS
): string | null => {
  const tries = log.filter((line) => line.front === front);
  if (tries.some((line) => line.accepted)) return 'already made';
  if (tries.filter((line) => line.model === model).length >= attempts) {
    return `failed the check ${attempts} times`;
  }
  if (log.length >= CITY_LIMIT) return 'the city budget is used up';
  const fronts = new Set(
    log.filter((line) => line.block === block).map((line) => line.front)
  );
  if (!fronts.has(front) && fronts.size >= blockLimit) {
    return `the block's limit of ${blockLimit} fronts is reached`;
  }
  return null;
};

/** Whole words only: a word with a letter missing is not a word. */
export const wordsOf = (texts: (string | null | undefined)[]) => [
  ...new Set(
    texts
      .flatMap((text) => (text ?? '').split(/[\s/;,|:]+/))
      .filter((word) => !/[…?]/.test(word))
      .map((word) => word.toUpperCase().replace(/[^\p{L}\p{N}&]/gu, ''))
      .filter((word) => word && word !== '&')
  ),
];

/**
 * The words of a lettering that stay on the wall. Signs that stick out are
 * taken away, and their words with them. A phrase stays only if it was read more
 * often than there are such signs that hold it: then it is flat on the wall too.
 */
export const flatWords = (
  lettering: string | null | undefined,
  hanging: (string | null | undefined)[]
) => {
  const signs = hanging.map((text) => wordsOf([text]));
  const seen = new Map<string, number>();
  return (lettering ?? '').split(/[/;|]+/).flatMap((phrase) => {
    const words = wordsOf([phrase]);
    const key = words.join(' ');
    const times = (seen.get(key) ?? 0) + 1;
    seen.set(key, times);
    // Two readings of one long sign seldom agree on every word.
    const on = signs.filter((sign) => {
      const shared = words.filter((word) => sign.includes(word)).length;
      return (
        shared === words.length || (shared >= 3 && shared > words.length / 2)
      );
    }).length;
    return times > on ? words : [];
  });
};

/** Counts in the photo; null where it cannot tell. */
export const Counted = z.object({
  columns: z.number().nullable().catch(null),
  storeys: z.number().nullable().catch(null),
});
export type Counted = z.infer<typeof Counted>;

export const Check = z.object({
  columns: z.number(),
  storeys: z.number(),
  words: z.array(z.coerce.string()),
  large: z.array(z.string()),
  small: z.array(z.string()).catch([]),
  straightOn: z.boolean(),
  madeUp: z.array(z.string()).catch([]),
});
export type Check = z.infer<typeof Check>;

/** What the records say of a count, and whether they are sure of it. */
export type Count = { value: number; sure: boolean } | null;
export type Counts = { storeys: Count; columns: Count };

/**
 * A made front has to be believable and contradict nothing that is known. It
 * need not be a true copy, so much is only noted.
 */
export const judge = (
  check: Check,
  records: Counts,
  words: string[],
  counted: Counted
) => {
  const problems: string[] = [];
  const notes: string[] = [];
  // Where the photo can be counted, it wins over the record.
  for (const name of ['storeys', 'columns'] as const) {
    const [got, seen, record] = [check[name], counted[name], records[name]];
    if (seen !== null) {
      if (got !== seen)
        problems.push(`${got} ${name}, the photo shows ${seen}`);
    } else if (record && got !== record.value) {
      // Unsure records and all column counts from records are only noted.
      (name === 'storeys' && record.sure ? problems : notes).push(
        `${got} ${name}, record ${record.value}`
      );
    }
  }
  const wrong = wordsOf(check.words).filter((word) => !words.includes(word));
  if (wrong.length) problems.push(`words not read: ${wrong.join(' ')}`);
  if (check.large.length) {
    problems.push(`left in front: ${check.large.join(', ')}`);
  }
  if (!check.straightOn) problems.push('not straight on');
  notes.push(...check.small, ...check.madeUp);
  return { problems, notes };
};

/**
 * The rows that hold the wall: the model likes to draw some sky above and the
 * sidewalk below. Sky is the near white rows at the top. The wall's foot is
 * the highest sharp step from dark to light near the bottom.
 */
export const wallRows = (
  grey: Uint8Array,
  width: number,
  height: number
): [top: number, bottom: number] => {
  const means = Array.from({ length: height }, (_, y) => {
    let sum = 0;
    for (let x = 0; x < width; x += 1) sum += grey[y * width + x]!;
    return sum / width;
  });
  let top = 0;
  while (top < height * 0.05 && means[top]! > 225) top += 1;
  const reach = Math.max(1, Math.round(height * 0.004));
  const mean = (from: number) =>
    means.slice(from, from + reach).reduce((a, b) => a + b, 0) / reach;
  const steps: [number, number][] = [];
  for (let y = Math.round(height * 0.92); y <= height - reach; y += 1) {
    steps.push([y, mean(y) - mean(y - reach)]);
  }
  const most = Math.max(...steps.map(([, step]) => step));
  const foot =
    most > 25 ? steps.find(([, step]) => step > most * 0.6)![0] : height;
  return [top, foot];
};

/** The shapes that an image model can be asked to answer in. */
const SHAPES = [
  '1:8',
  '1:4',
  '9:16',
  '2:3',
  '3:4',
  '4:5',
  '1:1',
  '5:4',
  '4:3',
  '3:2',
  '16:9',
  '21:9',
  '4:1',
  '8:1',
];

const LONG_SIDE = 2048;
/** White around the wall, so that the model has no reason to stretch it. */
const BORDER = 0.04;

/**
 * A canvas of one of the shapes with the wall's place on it, true to the
 * wall's proportions. The box is left, top, width and height in pixels.
 */
export const layOut = (width: number, height: number) => {
  const shapes = SHAPES.map((name) => {
    const [across, up] = name.split(':').map(Number);
    return { name, ratio: across! / up! };
  });
  // The narrowest shape that is at least as wide as the wall wastes least.
  const { name, ratio } =
    shapes.find((shape) => shape.ratio >= width / height) ?? shapes.at(-1)!;
  const canvas = {
    width: Math.round(LONG_SIDE * Math.min(ratio, 1)),
    height: Math.round(LONG_SIDE / Math.max(ratio, 1)),
  };
  const scale =
    (1 - 2 * BORDER) * Math.min(canvas.width / width, canvas.height / height);
  const box = {
    left: Math.round((canvas.width - width * scale) / 2),
    top: Math.round((canvas.height - height * scale) / 2),
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
  return { shape: name, canvas, box };
};
