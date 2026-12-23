import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { askClaude } from './askClaude.ts';
import { readJson, writeJson } from './block.ts';
import { GRID_HEIGHT, GRID_WIDTH } from './camera.ts';
import { answerName } from './corrections.ts';
import { frontMarksFile, markFrontPromptFile } from './paths.ts';
import { gridOverlay } from './gridOverlay.ts';
import { photoFile } from './photoStore.ts';

const Point = z.tuple([z.number(), z.number()]);

const Box = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const Confidence = z.enum(['high', 'medium', 'low']);

const Front = z.strictObject({
  street: z.string(),
  kind: z.enum(['street', 'side-wall']),
  topLeft: Point,
  topRight: Point,
  bottomRight: Point,
  bottomLeft: Point,
  confidence: Confidence,
});
export type FrontMark = z.infer<typeof Front>;

export const ITEM_TYPES = [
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
  | 'special';

const StreetItem = z.strictObject({
  type: z.enum(ITEM_TYPES).catch('other'),
  what: z.string(),
  box: Box,
  side: z.enum(['near', 'road', 'far']).nullable().catch(null),
  hides: z.boolean(),
  confidence: Confidence,
});
export type StreetItem = Omit<z.infer<typeof StreetItem>, 'type'> & {
  type: ItemType;
};

const Facade = z.strictObject({
  windowSurround: z.string().nullable(),
  shades: z.enum(['none', 'some', 'most']).nullable(),
  cornice: z.string().nullable(),
  fireEscape: z
    .strictObject({ bays: z.array(z.number()), floors: z.array(z.number()) })
    .nullable(),
  shopfront: z.array(z.string()),
  lettering: z.array(
    z.strictObject({
      text: z.string(),
      style: z
        .enum(['serif', 'sans', 'script', 'raised letters', 'other'])
        .catch('other'),
      place: z
        .enum([
          'band',
          'blade',
          'painted wall',
          'window',
          'awning',
          'roof',
          'panel',
        ])
        .catch('panel'),
      ground: z.enum(['dark', 'light']),
    })
  ),
  awnings: z.boolean(),
  wear: z.string().nullable(),
  rooftop: z.string().nullable(),
});

export type Lettering = z.infer<typeof Facade>['lettering'][number];

const StreetScene = z.strictObject({
  road: z.string(),
  sidewalk: z.string().nullable(),
  light: z.enum(['sun', 'overcast']),
  shadows: z.string().nullable(),
});

const Answer = z.strictObject({
  fronts: z.array(Front),
  items: z.array(StreetItem),
  facade: Facade,
  scene: StreetScene,
});

/** The first version of the job asked only for what hides the building. */
const EarlierAnswer = z.strictObject({
  fronts: z.array(Front),
  obstacles: z.array(z.strictObject({ what: z.string(), box: Box })),
});

export type FrontMarks = {
  fronts: FrontMark[];
  /** Boxes around things in front of the building. */
  obstacles: z.infer<typeof Box>[];
  /** Null where the photo was read before street items were asked for. */
  street: Omit<z.infer<typeof Answer>, 'fronts'> | null;
};

const toMarks = ({
  fronts,
  ...street
}: z.infer<typeof Answer>): FrontMarks => ({
  fronts,
  obstacles: street.items.flatMap(({ hides, type, box }) =>
    hides || type === 'board' ? [box] : []
  ),
  street,
});

/** Raise this when the prompt changes, so old marks are not reused. */
const PROMPT_VERSION = 3;
const EARLIER_VERSION = 1;

type Reader = { model: string; effort: string };
const readerName = ({ model, effort }: Reader, version: number) =>
  `v${version}-${model}-${effort}`;

const savedMarks = async (
  reader: Reader,
  identifier: string
): Promise<FrontMarks | null> => {
  const file = frontMarksFile(readerName(reader, PROMPT_VERSION), identifier);
  if (existsSync(file)) return toMarks(Answer.parse(await readJson(file)));
  const earlier = frontMarksFile(
    readerName(reader, EARLIER_VERSION),
    identifier
  );
  if (!existsSync(earlier)) return null;
  const { fronts, obstacles } = EarlierAnswer.parse(await readJson(earlier));
  return { fronts, obstacles: obstacles.map(({ box }) => box), street: null };
};

/** The marks to use for a photo: corrected ones, if there are any. */
export const savedFrontMarks = async (reader: Reader, identifier: string) =>
  (await savedMarks(reader, answerName(identifier, true))) ??
  savedMarks(reader, identifier);

/** Finds the corners of a building's fronts, once per photo and model. */
export const markFronts = async (
  identifier: string,
  context: string,
  reader: Reader,
  purpose: string,
  isChecked: boolean
) => {
  const { model, effort } = reader;
  const name = answerName(identifier, isChecked);
  const saved = await savedMarks(reader, name);
  if (saved) return saved;

  const jpeg = await sharp(photoFile(identifier))
    .resize({ width: GRID_WIDTH, height: GRID_HEIGHT, fit: 'fill' })
    .composite([{ input: gridOverlay(GRID_WIDTH, GRID_HEIGHT) }])
    .jpeg()
    .toBuffer();
  const answer = await askClaude({
    model,
    effort,
    systemPrompt: await readFile(markFrontPromptFile, 'utf8'),
    jpeg,
    context,
    answer: Answer,
    log: { purpose, identifier, size: GRID_WIDTH },
  });
  if (!answer) return null;
  const file = frontMarksFile(readerName(reader, PROMPT_VERSION), name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeJson(file, answer);
  return toMarks(answer);
};
