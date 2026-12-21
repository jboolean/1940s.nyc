import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { askClaude } from './askClaude.ts';
import { readPromptFile } from './paths.ts';
import { photoFile, resizePhoto, type PhotoSize } from './photoStore.ts';
import { Reading } from './schema.ts';

/** Raise this when the prompt changes, so old readings are not reused. */
export const PROMPT_VERSION = 2;

export type Reader = { model: string; size: PhotoSize; effort: string };

export const readPhoto = async (
  identifier: string,
  context: string,
  { model, size, effort }: Reader,
  purpose: string
): Promise<Reading | null> => {
  const file =
    size === 'full'
      ? photoFile(identifier)
      : await resizePhoto(identifier, size);
  return askClaude({
    model,
    effort,
    systemPrompt: `${await readFile(readPromptFile, 'utf8')}\nJSON schema:\n${JSON.stringify(z.toJSONSchema(Reading))}`,
    jpeg: await readFile(file),
    context,
    answer: Reading,
    log: { purpose, identifier, size },
  });
};
