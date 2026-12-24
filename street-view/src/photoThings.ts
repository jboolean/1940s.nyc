import { existsSync } from 'node:fs';
import { z } from 'zod';
import { readJson } from './block.ts';
import { answerName } from './corrections.ts';
import { frontMarksFile, photoReadingFile } from './paths.ts';

/** Types that the first reading of a photo gave. */
const ITEM_TYPES = [
  'tree',
  'car',
  'truck',
  'bus',
  'taxi',
  'horse-cart',
  'pushcart',
  'person',
  'lamp',
  'hydrant',
  'street-sign',
  'police-post',
  'ash-can',
  'railing',
  'goods',
  'gas-pump',
  'manhole',
  'grate',
  'elevated',
  'board',
  'other',
] as const;

/** Types that only the questions of process/read-walls.md give. */
export type ItemType =
  | (typeof ITEM_TYPES)[number]
  | 'traffic-light'
  | 'traffic-post'
  | 'newsstand'
  | 'baby-carriage'
  | 'canopy'
  | 'special'
  /** Seen, and not sorted into a kind yet. */
  | 'unsorted';

const Listed = z.object({
  items: z.array(
    z.strictObject({
      type: z.enum(ITEM_TYPES).catch('other'),
      what: z.string(),
      box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
      side: z.enum(['near', 'road', 'far']).nullable().catch(null),
      hides: z.boolean(),
      confidence: z.enum(['high', 'medium', 'low']),
    })
  ),
});

export type StreetItem = Omit<
  z.infer<typeof Listed>['items'][number],
  'type'
> & { type: ItemType };

/** The saved answers of the first reading, corrected ones first. */
const READER = 'v3-sonnet-low';

/** What the first reading of a photo listed on the street, if it was asked. */
export const listedItems = async (
  identifier: string
): Promise<StreetItem[] | null> => {
  const file = [answerName(identifier, true), identifier]
    .map((name) => frontMarksFile(READER, name))
    .find(existsSync);
  return file ? Listed.parse(await readJson(file)).items : null;
};

const Outline = z.array(z.tuple([z.number(), z.number()])).min(3);

/** The part of an answer to read-things.prompt.md that is about objects. */
const Things = z.object({
  attached: z.array(
    z.object({ type: z.string().nullish(), outline: z.array(z.any()) })
  ),
  free: z.array(
    z.object({
      /** Only in older answers, in plain words. */
      type: z.string().nullish(),
      what: z.string().nullish(),
      sure: z.boolean().nullish(),
      outline: z.array(z.any()),
      hides: z.array(z.number()).nullish(),
    })
  ),
  unusual: z
    .array(
      z.object({
        what: z.string(),
        outline: z.array(z.any()),
        landmark: z.string().nullish(),
      })
    )
    .default([]),
});

/** Older answers name things in plain words. The first match gives the type. */
const TYPES: [RegExp, ItemType][] = [
  [/lot (number )?board|board (stand|pointer)|holding the board/, 'board'],
  [/traffic light/, 'traffic-light'],
  [/\btree|\btrunk/, 'tree'],
  [/elevated/, 'elevated'],
  [/baby carriage|pram/, 'baby-carriage'],
  [/horse/, 'horse-cart'],
  [/pushcart|handcart|barrow/, 'pushcart'],
  [/gas pump/, 'gas-pump'],
  [/\b(taxi|cab)\b/, 'taxi'],
  [/\bbus\b/, 'bus'],
  [/truck|\bvan\b/, 'truck'],
  [/\b(car|cars|sedan|coupe|automobile|station wagon)\b/, 'car'],
  [/traffic (marker|post|cone)/, 'traffic-post'],
  [/lamp/, 'lamp'],
  [/hydrant/, 'hydrant'],
  [/\b(ash|trash|garbage) ?cans?\b/, 'ash-can'],
  [/newsstand|kiosk/, 'newsstand'],
  [/goods|crate|produce|barrel/, 'goods'],
  [/awning|canopy/, 'canopy'],
  [/fence|railing/, 'railing'],
  [
    /\b(man|men|woman|person|people|child|children|boy|girl|figure)\b/,
    'person',
  ],
  [/sign/, 'street-sign'],
];

export const typeOfThing = (words: string): ItemType =>
  TYPES.find(([pattern]) => pattern.test(words.toLowerCase()))?.[1] ?? 'other';

const boxOf = (outline: unknown): StreetItem['box'] | null => {
  const { data } = Outline.safeParse(outline);
  if (!data) return null;
  const xs = data.map(([x]) => x);
  const ys = data.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** Things on the street, if the photo was read with the newer questions. */
export const readThings = async (
  identifier: string
): Promise<StreetItem[] | null> => {
  const file = photoReadingFile(identifier);
  if (!existsSync(file)) return null;
  // Every reading is kept. The newest that asked for objects is used.
  const { runs } = await readJson<{ runs: { things?: unknown }[] }>(file);
  const things = runs.findLast((run) => run.things)?.things;
  if (!things) return null;
  const { attached, free, unusual } = Things.parse(things);
  const toItem = (
    type: ItemType,
    what: string,
    outline: unknown,
    hides: boolean
  ): StreetItem[] => {
    const box = boxOf(outline);
    return box
      ? [{ type, what, box, side: null, hides, confidence: 'medium' }]
      : [];
  };
  return [
    ...free.flatMap(({ type, what, sure, outline, hides }) =>
      // A survey in free words is sorted later, by what it turned up.
      toItem(
        type ? typeOfThing(type) : 'unsorted',
        `${what ?? type}${sure === false ? ' (not sure)' : ''}`,
        outline,
        Boolean(hides?.length)
      )
    ),
    ...attached
      .filter(({ type }) => type === 'canopy')
      .flatMap(({ outline }) => toItem('canopy', 'canopy', outline, true)),
    ...unusual.flatMap(({ what, outline, landmark }) =>
      toItem('special', landmark ? `${landmark}: ${what}` : what, outline, true)
    ),
  ];
};
