import { existsSync } from 'node:fs';
import { z } from 'zod';
import { readJson } from './block.ts';
import type { ItemType, StreetItem } from './frontMarks.ts';
import { photoReadingFile } from './paths.ts';

const Outline = z.array(z.tuple([z.number(), z.number()])).min(3);

/** The part of an answer to read-things.prompt.md that is about objects. */
const Things = z.object({
  attached: z.array(z.object({ type: z.string(), outline: z.array(z.any()) })),
  free: z.array(
    z.object({
      type: z.string(),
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

/** The reader names things in plain words. The first match gives the type. */
const TYPES: [RegExp, ItemType][] = [
  [/lot (number )?board|board (stand|pointer)|holding the board/, 'board'],
  [/traffic light/, 'traffic-light'],
  [/\btree|\btrunk/, 'tree'],
  [/elevated/, 'elevated'],
  [/baby carriage|pram/, 'baby-carriage'],
  [/horse|wagon/, 'horse-cart'],
  [/pushcart|handcart|barrow/, 'pushcart'],
  [/gas pump/, 'gas-pump'],
  [/\b(taxi|cab)\b/, 'taxi'],
  [/\bbus\b/, 'bus'],
  [/truck|\bvan\b/, 'truck'],
  [/\b(car|cars|sedan|coupe|automobile)\b/, 'car'],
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
    ...free.flatMap(({ type, outline, hides }) =>
      toItem(typeOfThing(type), type, outline, Boolean(hides?.length))
    ),
    ...attached
      .filter(({ type }) => type === 'canopy')
      .flatMap(({ type, outline }) => toItem('canopy', type, outline, true)),
    ...unusual.flatMap(({ what, outline, landmark }) =>
      toItem('special', landmark ? `${landmark}: ${what}` : what, outline, true)
    ),
  ];
};
