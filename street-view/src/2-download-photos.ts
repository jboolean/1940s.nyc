import { blockFromArgs, readJson } from './block.ts';
import { photosFile } from './paths.ts';
import { downloadPhoto } from './photoStore.ts';
import type { Photo } from './types.ts';

const photos = await readJson<Photo[]>(photosFile(blockFromArgs()));

let downloaded = 0;
for (const { identifier } of photos) {
  if (await downloadPhoto(identifier)) downloaded += 1;
}
console.log(`${downloaded} downloaded, ${photos.length} photos in the store`);
