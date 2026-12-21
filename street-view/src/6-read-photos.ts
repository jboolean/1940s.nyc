import { readerFromArgs } from './args.ts';
import { blockFromArgs } from './block.ts';
import { readLots } from './photoContext.ts';
import { readMissing } from './readers.ts';

const { positionals, reader } = readerFromArgs();
const lots = await readLots(blockFromArgs(positionals));
const { asked, failed } = await readMissing(lots, () => true, reader, 'record');

console.log(
  `${asked} photos read, ${lots.length - asked} already had a valid reading`
);
if (failed.length > 0) {
  console.error(`No valid reading: ${failed.join(', ')}`);
  process.exitCode = 1;
}
