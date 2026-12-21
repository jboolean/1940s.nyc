import { z } from 'zod';

/** Raise this when a change makes saved records unreadable. */
export const SCHEMA_VERSION = 1;

const Confidence = z.enum(['high', 'medium', 'low', 'not-visible']);

/**
 * A value read from the photo. It is null exactly when it is not visible;
 * where a model's answer contradicts itself, the value decides.
 */
const seen = <T>(value: z.ZodType<T>) =>
  z
    .strictObject({ value: value.nullable(), confidence: Confidence })
    .overwrite((field) => {
      if (field.value === null) return { ...field, confidence: 'not-visible' };
      return field.confidence === 'not-visible'
        ? { ...field, confidence: 'low' }
        : field;
    });

const Lightness = z.enum(['dark', 'mid', 'light']);

const Building = z.strictObject({
  floors: seen(z.int().min(0)).describe(
    'full storeys, counting the ground floor and a mansard, not a half-sunk basement'
  ),
  raisedBasement: seen(z.boolean()).describe(
    'a half-sunk basement storey shows below the main entrance floor'
  ),
  bays: seen(z.int().min(0)).describe(
    'window columns on the addressed street front, counted on an upper floor'
  ),
  sideBays: seen(z.int().min(0)).describe(
    'window columns on the second street front of a corner building'
  ),
  windowType: seen(
    z.enum(['double-hung', 'casement', 'industrial-sash', 'fixed', 'blocked'])
  ).describe('commonest upper-floor window'),
  windowPanes: seen(z.string()).describe(
    'panes per sash, for example 1-over-1, 2-over-2 or 6-over-6'
  ),
  windowHead: seen(z.enum(['flat', 'arched', 'hooded'])).describe(
    'hooded means a projecting moulding above the window'
  ),
  roofline: seen(z.enum(['flat', 'shaped-parapet', 'mansard', 'pitched'])),
  cornice: seen(z.enum(['none', 'simple', 'bracketed'])).describe(
    'bracketed covers brackets, modillions and dentils'
  ),
  stoop: seen(z.boolean()).describe('four or more outside steps to the door'),
  fireEscape: seen(z.boolean()).describe('on the addressed street front'),
  groundFloor: seen(
    z.enum(['residential', 'storefront', 'garage', 'industrial', 'open-lot'])
  ),
  signs: z
    .array(
      z.strictObject({
        text: z.string(),
        place: z.enum([
          'over-storefront',
          'projecting',
          'painted-on-wall',
          'in-window',
          'roof',
        ]),
      })
    )
    .describe('legible signs on this building only, largest first, at most 8'),
  wallMaterial: seen(
    z.enum([
      'brick',
      'brownstone',
      'limestone',
      'terra-cotta',
      'cast-iron',
      'stucco',
      'wood',
      'metal',
      'concrete',
    ])
  ),
  wallPainted: seen(z.boolean()),
  wallLightness: seen(Lightness),
  trimLightness: seen(Lightness).describe('sills, lintels and cornice'),
  storefrontLightness: seen(Lightness),
  other: z
    .string()
    .describe('one short sentence on anything else needed to draw it, or ""'),
});

const PhotoFacts = z.strictObject({
  snow: z.enum(['none', 'some', 'covered', 'not-visible']),
  trees: z.enum(['bare', 'in-leaf', 'none-in-view']),
  awnings: z.enum(['none', 'rolled-up', 'open']),
  elevatedRailway: z.enum(['none-in-view', 'intact', 'partly-demolished']),
  otherSeasonClues: z
    .string()
    .describe('coats, open windows, a dated plate or poster, or ""'),
});

/** What the reading job returns. See process/read-photo.md. */
export const Reading = z.strictObject({
  target: z.strictObject({
    leftPercent: z.number().min(0).max(100),
    rightPercent: z.number().min(0).max(100),
    why: z.string().describe('at most 12 words on how you picked it'),
    confidence: z.enum(['high', 'medium', 'low']),
  }),
  building: Building,
  photo: PhotoFacts,
});
export type Reading = z.infer<typeof Reading>;

export const BuildingRecord = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  block: z.int(),
  lot: z.number(),
  address: z.string().nullable(),
  status: z.enum(['observed', 'invented']),
  sources: z.strictObject({
    photo: z.string().nullable(),
    /** Further photos of the same lot, not read. */
    otherPhotos: z.array(z.string()),
    readBy: z.string().nullable(),
    photoWidth: z.union([z.literal('full'), z.int()]).nullable(),
    outline: z.enum(['nyc-footprint', 'atlas-1930']),
  }),
  years: z.strictObject({
    footprint: z.int().nullable(),
    pluto: z.int().nullable(),
  }),
  /** Computed by comparing the photo with the city's data, never by eye. */
  differsFromToday: z.array(z.string()),
  /** Reasons for a person or a stronger model to look again. */
  warnings: z.array(z.string()),
  reading: Reading,
});
export type BuildingRecord = z.infer<typeof BuildingRecord>;
