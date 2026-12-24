import { existsSync } from 'node:fs';
import { readJson } from './block.ts';
import { answerName } from './corrections.ts';
import { readingFile } from './paths.ts';
import type { LotPhotos } from './photoContext.ts';
import { PROMPT_VERSION, type Reader } from './readPhoto.ts';
import { CONVERSATION_READER } from './readConversation.ts';
import { Reading } from './schema.ts';

export const readerName = ({ model, size, effort }: Reader) =>
  `v${PROMPT_VERSION}-${model}-${size}-${effort}`;

/** Where the answer about a lot is saved, corrected or not. */
export const recordAnswerName = ({ photo, house }: LotPhotos) =>
  answerName(photo.identifier, house?.wrong.includes('record') ?? false);

export const savedReading = async (reader: Reader, identifier: string) => {
  const file = [
    readingFile(readerName(reader), identifier),
    readingFile(CONVERSATION_READER, identifier),
  ].find(existsSync);
  if (!file) return null;
  return Reading.safeParse(await readJson(file)).data ?? null;
};
