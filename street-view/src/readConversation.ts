import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { writeJson } from './block.ts';
import { GRID_HEIGHT, GRID_WIDTH } from './camera.ts';
import { converse } from './converse.ts';
import { gridOverlay } from './gridOverlay.ts';
import {
  photoReadingFile,
  promptFile,
  readingFile,
  readPromptFile,
} from './paths.ts';
import { photoFile } from './photoStore.ts';
import { Reading } from './schema.ts';
import {
  Businesses,
  readRuns,
  readWalls,
  Things,
  Walls,
  type Wall,
} from './wallReading.ts';

const READER = { model: 'sonnet', effort: 'low' };
/** Where records from the conversation are kept, beside the earlier ones. */
export const CONVERSATION_READER = 'conversation-sonnet-low';

/** How much of the foot of the fronts the close-ups show, in grid units. */
const CLOSE_UP = { height: 330, below: 10, widest: 500 };

/** The shops at full size, with the grid's numbers along their edges. */
const closeUps = async (identifier: string, walls: Wall[]) => {
  const points = walls
    .filter(({ kind }) => kind === 'front')
    .flatMap(({ outline }) => outline);
  if (points.length === 0) return [];
  const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis]!));
  const bottom = Math.min(GRID_HEIGHT, Math.max(...ys!) + CLOSE_UP.below);
  const top = Math.max(0, bottom - CLOSE_UP.height);
  const left = Math.max(0, Math.min(...xs!));
  const right = Math.min(GRID_WIDTH, Math.max(...xs!));
  const meta = await sharp(photoFile(identifier)).metadata();
  const scale = meta.width / GRID_WIDTH;
  const down = meta.height / GRID_HEIGHT;
  const parts = right - left > CLOSE_UP.widest ? 2 : 1;
  return Promise.all(
    Array.from({ length: parts }, async (_, index) => {
      const width = (right - left) / parts;
      const from = left + index * width;
      const box = {
        left: Math.round(from * scale),
        top: Math.round(top * down),
        width: Math.floor(width * scale),
        height: Math.floor((bottom - top) * down),
      };
      box.width = Math.min(box.width, meta.width - box.left);
      box.height = Math.min(box.height, meta.height - box.top);
      const labels: string[] = [];
      for (let at = Math.ceil(from / 100) * 100; at < from + width; at += 100)
        labels.push(`<text x="${(at - from) * scale}" y="24">${at}</text>`);
      for (let at = Math.ceil(top / 100) * 100; at < bottom; at += 100)
        labels.push(`<text x="2" y="${(at - top) * down}">${at}</text>`);
      return sharp(photoFile(identifier))
        .extract(box)
        .toColourspace('srgb')
        .composite([
          {
            input: Buffer.from(
              `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}" font-size="26" font-family="sans-serif" fill="yellow">${labels.join('')}</svg>`
            ),
          },
        ])
        .jpeg({ quality: 85 })
        .toBuffer();
    })
  );
};

const recordFile = (name: string) => readingFile(CONVERSATION_READER, name);

export const isRead = async (identifier: string) =>
  Boolean(await readWalls(identifier));

/**
 * Reads everything from one photo in one conversation: walls, things,
 * businesses and, if it is asked for, the building's record.
 */
export const readConversation = async (
  identifier: string,
  record: { name: string; context: string } | null
) => {
  const [system, things, businesses, building] = await Promise.all(
    [
      promptFile('read-walls'),
      promptFile('read-things'),
      promptFile('read-businesses'),
      readPromptFile,
    ].map((file) => readFile(file, 'utf8'))
  );
  const photo = await sharp(photoFile(identifier))
    .resize({ width: GRID_WIDTH, height: GRID_HEIGHT, fit: 'fill' })
    .toColourspace('srgb')
    .composite([{ input: gridOverlay(GRID_WIDTH, GRID_HEIGHT) }])
    .jpeg()
    .toBuffer();
  const thread = converse(READER, system!, identifier, GRID_WIDTH);
  try {
    const walls = await thread.ask({
      purpose: 'read walls',
      text: 'Read this photo.',
      jpegs: [photo],
      answer: Walls,
      prompt: system!,
    });
    if (!walls) return false;
    const found = await thread.ask({
      purpose: 'read things',
      text: things!,
      answer: Things,
    });
    if (!found) return false;
    const pictures = await closeUps(identifier, walls.walls);
    const shops =
      pictures.length > 0
        ? await thread.ask({
            purpose: 'read businesses',
            text: businesses!,
            jpegs: pictures,
            answer: Businesses,
          })
        : { businesses: [] };
    const file = photoReadingFile(identifier);
    await mkdir(path.dirname(file), { recursive: true });
    const run = {
      trial: 'step 6',
      reader: READER.model,
      walls,
      things: found,
      ...(shops && { businesses: shops }),
    };
    await writeJson(file, { runs: [...(await readRuns(identifier)), run] });
    if (!record || existsSync(recordFile(record.name))) return true;
    const answer = await thread.ask({
      purpose: 'record',
      text: `Now a last question about the same photo. ${building!}\nJSON schema:\n${JSON.stringify(z.toJSONSchema(Reading))}\n\n${record.context}`,
      answer: Reading,
      prompt: building!,
    });
    if (!answer) return false;
    await mkdir(path.dirname(recordFile(record.name)), { recursive: true });
    await writeJson(recordFile(record.name), answer);
    return true;
  } finally {
    thread.end();
  }
};
