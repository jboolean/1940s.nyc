import { readerFromArgs } from './args.ts';
import { blockFromArgs, readJson } from './block.ts';
import { photosFile } from './paths.ts';
import { photoContext, readLots } from './photoContext.ts';
import { isRead, readConversation } from './readConversation.ts';
import { recordAnswerName, savedReading } from './readers.ts';
import type { Photo } from './types.ts';

/**
 * Asks everything about each photo of a block, once. Lots may follow the
 * block number. A photo that has its answers is never sent again.
 */
const CALLS_AT_ONCE = 5;

const { positionals, reader } = readerFromArgs();
const block = blockFromArgs(positionals);
const only = positionals.slice(1).map(Number);
const lots = await readLots(block);
const photos = await readJson<Photo[]>(photosFile(block));

const waiting: { identifier: string; record: Record | null }[] = [];
type Record = { name: string; context: string };
for (const { identifier, lot } of photos) {
  if (only.length > 0 && !only.includes(lot)) continue;
  const index = lots.findIndex(({ photo }) => photo.identifier === identifier);
  const name = index < 0 ? null : recordAnswerName(lots[index]!);
  const record =
    name && !(await savedReading(reader, name))
      ? { name, context: photoContext(lots, index) }
      : null;
  if (record || !(await isRead(identifier)))
    waiting.push({ identifier, record });
}
const failed: string[] = [];
const asked = waiting.length;
await Promise.all(
  Array.from({ length: CALLS_AT_ONCE }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const { identifier, record } = next;
      const isDone = await readConversation(identifier, record).catch(
        (error: Error) => {
          console.error(`${identifier}: ${error.message}`);
          return false;
        }
      );
      console.log(`${identifier}: ${isDone ? 'read' : 'NOT READ'}`);
      if (!isDone) failed.push(identifier);
    }
  })
);
console.log(
  `${asked} photos read, ${photos.length - asked} already had their answers`
);
if (failed.length > 0) {
  console.error(`No valid reading: ${failed.join(', ')}`);
  process.exitCode = 1;
}
