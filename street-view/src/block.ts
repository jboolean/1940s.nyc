import { readFile, writeFile } from 'node:fs/promises';

/** Reads the block number every step takes as its first argument. */
export const blockFromArgs = (args = process.argv.slice(2)): number => {
  const block = Number(args[0]);
  if (!Number.isInteger(block) || block <= 0) {
    throw new Error('Pass a Manhattan tax block number, for example 621');
  }
  return block;
};

export const readJson = async <T>(file: string): Promise<T> =>
  JSON.parse(await readFile(file, 'utf8')) as T;

export const writeJson = (file: string, value: unknown) =>
  writeFile(file, JSON.stringify(value, null, 2) + '\n');
