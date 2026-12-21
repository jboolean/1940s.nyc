import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { askClaude } from './askClaude.ts';
import { readJson, writeJson } from './block.ts';
import { flattenFront, readGreyPhoto } from './flattenFront.ts';
import type { FrontPose } from './camera.ts';
import { gridOverlay } from './gridOverlay.ts';
import { answerName } from './corrections.ts';
import { frontLayoutFile, layOutFrontPromptFile } from './paths.ts';

/** Raise this when the prompt changes, so old layouts are not reused. */
const PROMPT_VERSION = 2;
/** Shown around the front, so that a wrong edge can be seen and corrected. */
export const LAYOUT_MARGIN = 1;
const MAX_SIDE_PIXELS = 1200;

const Span = z.tuple([z.number(), z.number()]);
const Box = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export type Box = z.infer<typeof Box>;

/** Positions in metres: across from the left, down from the top. */
export const FrontLayout = z.strictObject({
  wall: Box,
  columns: z.array(Span),
  rows: z.array(Span),
  cornice: Span.nullable(),
  groundFloor: z.array(
    z.strictObject({
      kind: z.enum([
        'door',
        'show-window',
        'window',
        'garage-door',
        'basement-window',
        'wall-panel',
      ]),
      box: Box,
    })
  ),
  signs: z.array(
    z.strictObject({ text: z.string(), box: Box, hanging: z.boolean() })
  ),
  fireEscape: z
    .strictObject({ box: Box, platforms: z.array(z.number()) })
    .nullable(),
  stoop: z.strictObject({ box: Box }).nullable(),
  obstacles: z.array(z.strictObject({ what: z.string(), box: Box })),
});
export type FrontLayout = z.infer<typeof FrontLayout>;

/** A layout only fits the view that was flattened with the same pose. */
export type MeasuredLayout = { pose: FrontPose; layout: FrontLayout };

/** Measures a flattened front, once per photo and model. */
export const layOutFront = async (
  identifier: string,
  pose: FrontPose,
  frontWidth: number,
  context: string,
  { model, effort }: { model: string; effort: string },
  purpose: string,
  isChecked: boolean
): Promise<MeasuredLayout | null> => {
  const file = frontLayoutFile(
    `v${PROMPT_VERSION}-${model}-${effort}`,
    answerName(identifier, isChecked)
  );
  if (existsSync(file)) return readJson<MeasuredLayout>(file);

  const flat = flattenFront(await readGreyPhoto(identifier), pose, [
    -LAYOUT_MARGIN,
    -LAYOUT_MARGIN,
    frontWidth + LAYOUT_MARGIN,
    pose.height + LAYOUT_MARGIN,
  ]);
  const widthMeters = frontWidth + 2 * LAYOUT_MARGIN;
  const heightMeters = pose.height + 2 * LAYOUT_MARGIN;
  const pixelsPerMeter = MAX_SIDE_PIXELS / Math.max(widthMeters, heightMeters);
  const width = Math.round(widthMeters * pixelsPerMeter);
  const height = Math.round(heightMeters * pixelsPerMeter);
  const jpeg = await sharp(flat.data, {
    raw: { width: flat.width, height: flat.height, channels: 1 },
  })
    .resize({
      width,
      height,
      fit: 'fill',
    })
    .toColorspace('srgb')
    .composite([{ input: gridOverlay(width, height) }])
    .jpeg()
    .toBuffer();
  const answer = await askClaude({
    model,
    effort,
    systemPrompt: await readFile(layOutFrontPromptFile, 'utf8'),
    jpeg,
    context,
    answer: FrontLayout,
    log: { purpose, identifier, size: MAX_SIDE_PIXELS },
  });
  if (!answer) return null;
  const layout = moveLayout(
    answer,
    (pixel) => pixel / pixelsPerMeter - LAYOUT_MARGIN
  );
  await mkdir(path.dirname(file), { recursive: true });
  await writeJson(file, { pose, layout });
  return { pose, layout };
};

/** Puts every position in a layout through the same change of units. */
const moveLayout = (
  layout: FrontLayout,
  move: (at: number) => number
): FrontLayout => {
  const box = (value: Box) => value.map(move) as Box;
  const span = (value: [number, number]) => value.map(move) as [number, number];
  return {
    wall: box(layout.wall),
    columns: layout.columns.map(span),
    rows: layout.rows.map(span),
    cornice: layout.cornice && span(layout.cornice),
    groundFloor: layout.groundFloor.map((part) => ({
      ...part,
      box: box(part.box),
    })),
    signs: layout.signs.map((sign) => ({ ...sign, box: box(sign.box) })),
    fireEscape: layout.fireEscape && {
      box: box(layout.fireEscape.box),
      platforms: layout.fireEscape.platforms.map(move),
    },
    stoop: layout.stoop && { box: box(layout.stoop.box) },
    obstacles: layout.obstacles.map((obstacle) => ({
      ...obstacle,
      box: box(obstacle.box),
    })),
  };
};
