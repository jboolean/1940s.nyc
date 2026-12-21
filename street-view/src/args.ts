import { parseArgs } from 'node:util';
import type { Reader } from './readPhoto.ts';

/** The setting that won the comparison in process/read-photo.md. */
const DEFAULT_READER = { model: 'sonnet', size: '720', effort: 'low' };

export const readerFromArgs = (): { positionals: string[]; reader: Reader } => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      model: { type: 'string', default: DEFAULT_READER.model },
      size: { type: 'string', default: DEFAULT_READER.size },
      effort: { type: 'string', default: DEFAULT_READER.effort },
    },
  });
  const { model, size, effort } = values;
  return {
    positionals,
    reader: { model, size: size === 'full' ? size : Number(size), effort },
  };
};
