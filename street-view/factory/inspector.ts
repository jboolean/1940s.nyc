/** What the inspector is shown, and how its answer is read. */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { STORE_DIR } from '../src/paths.ts';

const FACTORY = path.join(STORE_DIR, 'factory');
export const VIEWS = path.join(FACTORY, 'views');

/** The photo beside the straightened front, and the sheet with the model. */
export const picturesOf = (name: string) => [
  path.join(FACTORY, 'flat', `${name}.jpg`),
  path.join(VIEWS, `${name}.jpg`),
];

/** Large enough to see what a passer-by sees: small sheets hid the faults. */
export const inspectorPictures = async (name: string) => {
  const folder = path.join(FACTORY, 'img');
  await mkdir(folder, { recursive: true });
  const [front, walk, close] = ['front', 'walk', 'close'].map((view) =>
    path.join(folder, `${name}-${view}.jpg`)
  ) as [string, string, string];
  await sharp(path.join(VIEWS, `${name}-photo0.jpg`))
    .resize({ width: 1400 })
    .jpeg({ quality: 85 })
    .toFile(front);
  // Three views over three; the first of the lower row is the close one.
  const street = sharp(path.join(VIEWS, `${name}-street.jpg`));
  const { width, height } = await street.metadata();
  const [third, half] = [Math.floor(width / 3), Math.floor(height / 2)];
  await street
    .clone()
    .extract({ left: 0, top: 0, width, height: half })
    .resize({ width: 1560 })
    .jpeg({ quality: 85 })
    .toFile(walk);
  await street
    .clone()
    .extract({ left: 0, top: half, width: third, height: half })
    .jpeg({ quality: 85 })
    .toFile(close);
  return [picturesOf(name)[0]!, front, walk, close];
};

export const Fault = z.object({ step: z.string(), fault: z.string() });
const Judged = z.object({
  models: z.array(
    z.object({
      model: z.number(),
      first: z.string(),
      faults: z.array(Fault),
      grade: z.number().min(0).max(100),
    })
  ),
});

/** The last whole object in an answer: some agents correct themselves. */
export const jsonIn = (answer: string): unknown => {
  let found: unknown;
  for (
    let from = answer.indexOf('{');
    from >= 0;
    from = answer.indexOf('{', from)
  ) {
    let end = -1;
    for (
      let to = answer.indexOf('}', from);
      to >= 0;
      to = answer.indexOf('}', to + 1)
    )
      try {
        found = JSON.parse(answer.slice(from, to + 1));
        end = to;
        break;
      } catch {
        // Not the end of this object yet.
      }
    from = (end < 0 ? from : end) + 1;
  }
  if (found === undefined) throw new Error('no JSON in the answer');
  return found;
};

export const readGrades = (answer: string) =>
  Judged.parse(jsonIn(answer)).models.sort((a, b) => a.model - b.model);
