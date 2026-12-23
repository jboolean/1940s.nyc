import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { askClaude } from './askClaude.ts';
import { promptFile } from './paths.ts';
import { Check } from './restoreFront.ts';

/*
 * Lets a second model say what a made picture shows. What counts against it
 * is decided in restoreFront.ts.
 */

/** The checker reads both pictures at this height. */
const CHECK_HEIGHT = 1400;

/** The photo and the answer side by side. */
const sideBySide = async (photo: Buffer, wall: Buffer) => {
  const [first, second] = await Promise.all(
    [photo, wall].map((jpeg) =>
      sharp(jpeg)
        .resize({ height: CHECK_HEIGHT })
        .toBuffer({ resolveWithObject: true })
    )
  );
  const gap = 40;
  return sharp({
    create: {
      width: first!.info.width + gap + second!.info.width,
      height: CHECK_HEIGHT,
      channels: 3,
      background: '#ff0000',
    },
  })
    .composite([
      { input: first!.data, left: 0, top: 0 },
      { input: second!.data, left: first!.info.width + gap, top: 0 },
    ])
    .jpeg({ quality: 90 })
    .toBuffer();
};

export const checkPicture = async (
  photo: Buffer,
  wall: Buffer,
  identifier: string
) =>
  askClaude({
    model: 'sonnet',
    effort: 'low',
    systemPrompt: await readFile(promptFile('check-front'), 'utf8'),
    jpeg: await sideBySide(photo, wall),
    context: 'Describe the right picture and count in both.',
    answer: Check,
    log: { purpose: 'restore-check', identifier, size: CHECK_HEIGHT },
  });
