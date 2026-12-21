import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { readJson } from './block.ts';
import { fetchOnce } from './fetchOnce.ts';
import { materialFile, materialsFile } from './paths.ts';

type Materials = {
  textures: {
    name: string;
    /** How much of the picture's light and dark to keep, from 0 to 1. */
    contrast: number;
    files: { color: string; normal: string; rough: string };
  }[];
  skies: { name: string; file: string }[];
};

/** The mean of every color picture, so that one color can stand for it. */
const MIDDLE = 128;
/** How much of its own color variation a surface keeps. */
const OWN_COLOR = 0.3;
/** Stains wider than this repeat visibly, so they are evened out. */
const EVEN_OUT_PIXELS = 260;

const { textures, skies } = await readJson<Materials>(materialsFile);
let downloaded = 0;
const fetchTo = async (url: string, file: string) => {
  await mkdir(path.dirname(file), { recursive: true });
  if (await fetchOnce(url, file)) downloaded += 1;
};

for (const { name, contrast, files } of textures) {
  await fetchTo(files.normal, materialFile(`${name}-normal.jpg`));
  await fetchTo(files.rough, materialFile(`${name}-rough.jpg`));
  const original = materialFile(`${name}-original.jpg`);
  await fetchTo(files.color, original);

  const { data, info } = await sharp(original)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const light = await sharp(original)
    .removeAlpha()
    .blur(EVEN_OUT_PIXELS)
    .raw()
    .toBuffer();
  await sharp(
    Uint8ClampedArray.from(data, (_, index) => {
      const pixel = index - (index % 3);
      const even = (at: number) =>
        (data[at]! * MIDDLE) / Math.max(1, light[at]!);
      const grey = (even(pixel) + even(pixel + 1) + even(pixel + 2)) / 3;
      const value = grey + (even(index) - grey) * OWN_COLOR;
      return MIDDLE + (value - MIDDLE) * contrast;
    }),
    { raw: { width: info.width, height: info.height, channels: 3 } }
  )
    .jpeg({ quality: 88 })
    .toFile(materialFile(`${name}-color.jpg`));
}
for (const { name, file } of skies) {
  await fetchTo(file, materialFile(`${name}.hdr`));
}
console.log(
  `${downloaded} files downloaded, ${textures.length} surfaces and ${skies.length} skies ready`
);
