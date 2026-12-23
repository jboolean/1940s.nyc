import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { readJson, writeJson } from './block.ts';
import { answerName } from './corrections.ts';
import { readingFile } from './paths.ts';
import { photoContext, type LotPhotos } from './photoContext.ts';
import { PROMPT_VERSION, readPhoto, type Reader } from './readPhoto.ts';
import { CONVERSATION_READER } from './readConversation.ts';
import { Reading } from './schema.ts';

const CALLS_AT_ONCE = 4;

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

/** Reads the chosen lots' photos, skipping any with a valid saved reading. */
export const readMissing = async (
  lots: LotPhotos[],
  isWanted: (lot: LotPhotos) => boolean,
  reader: Reader,
  purpose: string
) => {
  const missing: { identifier: string; name: string; context: string }[] = [];
  for (const [index, lot] of lots.entries()) {
    const { identifier } = lot.photo;
    const name = recordAnswerName(lot);
    if (isWanted(lot) && !(await savedReading(reader, name))) {
      missing.push({ identifier, name, context: photoContext(lots, index) });
    }
  }
  const failed: string[] = [];
  for (let start = 0; start < missing.length; start += CALLS_AT_ONCE) {
    await Promise.all(
      missing
        .slice(start, start + CALLS_AT_ONCE)
        .map(async ({ identifier, name, context }) => {
          const reading = await readPhoto(identifier, context, reader, purpose);
          if (!reading) {
            failed.push(identifier);
            return;
          }
          const file = readingFile(readerName(reader), name);
          await mkdir(path.dirname(file), { recursive: true });
          await writeJson(file, reading);
        })
    );
  }
  return { asked: missing.length, failed };
};
