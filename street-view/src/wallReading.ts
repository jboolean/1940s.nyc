import { existsSync } from 'node:fs';
import { z } from 'zod';
import { readJson } from './block.ts';
import { photoReadingFile } from './paths.ts';
import { inside } from './planMath.ts';

const Point = z.tuple([z.number(), z.number()]);
const Pair = z.tuple([Point, Point]);
/** A pair that was not given in full is left out, not the whole answer. */
const Pairs = z
  .array(z.unknown())
  .nullish()
  .transform((pairs) =>
    (pairs ?? []).flatMap((pair) => {
      const { data } = Pair.safeParse(pair);
      return data ? [data] : [];
    })
  );
const Outline = z.array(Point).min(3);

const Wall = z.object({
  id: z.number(),
  building: z.string(),
  kind: z.enum(['front', 'side', 'rear']).catch('front'),
  shape: z.enum(['flat', 'curved', 'bays', 'angled']).catch('flat'),
  outline: Outline,
  level: Pairs,
  upright: Pairs,
  folds: Pairs,
  splits: Pairs,
  cut: z.array(z.enum(['left', 'right', 'top', 'bottom'])).catch([]),
  lettering: z.string().nullish().catch(null),
});

export const Walls = z.object({
  walls: z.array(Wall),
  road: z
    .enum(['stone block', 'asphalt', 'asphalt over block'])
    .nullable()
    .catch(null),
  roadSure: z.boolean().catch(false),
  tracks: z.boolean().catch(false),
});

const Free = z.object({
  /** Only in older answers. */
  type: z.string().nullish(),
  what: z.string().nullish(),
  sure: z.boolean().nullish(),
  outline: Outline,
  hides: z.array(z.number()).nullish(),
});
const Attached = z.object({
  /** Only in older answers. */
  type: z.string().nullish(),
  what: z.string().nullish(),
  sure: z.boolean().nullish(),
  wall: z.number().nullish(),
  outline: Outline,
  out: z.number().nullish(),
  facing: z.enum(['street', 'along']).nullish().catch(null),
  text: z.string().nullish(),
});
/** Leaves out the entries that are broken and keeps the rest. */
const listOf = <T>(entry: z.ZodType<T>) =>
  z.array(z.unknown()).transform((entries) =>
    entries.flatMap((one) => {
      const { data } = entry.safeParse(one);
      return data ? [data] : [];
    })
  );
export const Things = z.object({
  attached: listOf(Attached),
  free: listOf(Free),
  unusual: listOf(
    z.object({
      what: z.string(),
      why: z.string().nullish(),
      outline: Outline,
      landmark: z.string().nullish(),
    })
  ).catch([]),
  notes: z.array(z.string()).optional(),
});

export const Businesses = z.object({
  businesses: listOf(
    z.object({
      name: z.string().nullish(),
      lettering: z.string().nullish(),
      full: z.string().nullish(),
      trade: z.string().nullish(),
      details: z.string().nullish(),
      wall: z.number().nullish(),
      number: z.union([z.string(), z.number()]).nullish(),
      at: Point.nullish(),
      sure: z.enum(['high', 'medium', 'low']).catch('low'),
    })
  ),
  /** All other writing in the photo: advertisements, trucks, notices. */
  lettering: listOf(
    z.object({
      text: z.string(),
      on: z.string().nullish(),
      at: Point.nullish(),
      sure: z.enum(['high', 'medium', 'low']).catch('low'),
    })
  ).optional(),
});

export type Wall = z.infer<typeof Wall>;
export type Attached = z.infer<typeof Attached>;
export type Free = z.infer<typeof Free>;
export type WallReading = z.infer<typeof Walls> & z.infer<typeof Things>;

export type ReadingRun = {
  trial: string;
  reader: string;
  walls?: unknown;
  things?: unknown;
  businesses?: unknown;
};

export const readRuns = async (identifier: string): Promise<ReadingRun[]> => {
  const file = photoReadingFile(identifier);
  return existsSync(file)
    ? (await readJson<{ runs: ReadingRun[] }>(file)).runs
    : [];
};

/** The newest whole reading of a photo's walls and things, or null. */
export const readWalls = async (
  identifier: string
): Promise<WallReading | null> => {
  const runs = await readRuns(identifier);
  for (const run of runs.toReversed()) {
    const walls = Walls.safeParse(run.walls).data;
    const things = Things.safeParse(run.things).data;
    if (walls && things) return { ...walls, ...things };
  }
  return null;
};
