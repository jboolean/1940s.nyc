import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { DataUtils } from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { readJson } from './block.ts';
import { fetchOnce } from './fetchOnce.ts';
import { materialFile, materialsFile } from './paths.ts';
import { SKY_RANGE } from './skyRange.ts';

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

/**
 * Relief and shine need less than color does. Half the size is a pixel every
 * 1 to 3 mm, and a tenth of the bytes.
 */
const RELIEF = { pixels: 1024, normalQuality: 84, roughQuality: 72 };
/** The sky as light: soft light from all round needs few pixels. */
const LIGHT_WIDTH = 1024;

const { textures, skies } = await readJson<Materials>(materialsFile);
let downloaded = 0;
const fetchTo = async (url: string, file: string) => {
  await mkdir(path.dirname(file), { recursive: true });
  if (await fetchOnce(url, file)) downloaded += 1;
};

/** Written aside and moved, so that a viewer never reads half a picture. */
const save = async (picture: Buffer, file: string) => {
  await writeFile(`${file}.new`, picture);
  await rename(`${file}.new`, file);
};

const makeSmaller = async (from: string, to: string, quality: number) =>
  save(
    await sharp(from)
      .resize(RELIEF.pixels)
      .jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toBuffer(),
    to
  );

/** A picture in the RGBE format, which keeps the sun far brighter than white. */
const asRgbe = (values: Float32Array, width: number, height: number) => {
  const pixels = Buffer.alloc(width * height * 4);
  for (let at = 0; at < width * height; at += 1) {
    const color = [0, 1, 2].map((part) => values[at * 3 + part]!);
    const most = Math.max(...color);
    if (most < 1e-32) continue;
    const exponent = Math.ceil(Math.log2(most) + 1e-9);
    const scale = 256 / 2 ** exponent;
    pixels.set(
      color.map((value) => Math.min(255, Math.floor(value * scale))),
      at * 4
    );
    pixels[at * 4 + 3] = exponent + 128;
  }
  const head = `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`;
  return Buffer.concat([Buffer.from(head), pixels]);
};

/**
 * The sky comes as one file of 20 MB. The viewer needs it twice: small with
 * its full range of light, and sharp but no brighter than the eye can tell.
 */
const splitSky = async (name: string) => {
  const file = await readFile(materialFile(`${name}.hdr`));
  const { data, width, height } = new HDRLoader().parse(
    Uint8Array.from(file).buffer
  ) as { data: Uint16Array; width: number; height: number };
  const read = (at: number) => DataUtils.fromHalfFloat(data[at]!);

  const step = width / LIGHT_WIDTH;
  const small = new Float32Array(LIGHT_WIDTH * (height / step) * 3);
  const shown = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const into =
        (Math.floor(y / step) * LIGHT_WIDTH + Math.floor(x / step)) * 3;
      for (let part = 0; part < 3; part += 1) {
        const value = read((y * width + x) * 4 + part);
        small[into + part]! += value / step ** 2;
        const share = Math.min(1, value / SKY_RANGE);
        shown[(y * width + x) * 3 + part] = Math.round(
          255 *
            (share < 0.0031308
              ? share * 12.92
              : 1.055 * share ** (1 / 2.4) - 0.055)
        );
      }
    }
  }
  await save(
    asRgbe(small, LIGHT_WIDTH, height / step),
    materialFile(`${name}-light.hdr`)
  );
  await save(
    await sharp(shown, { raw: { width, height, channels: 3 } })
      .jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toBuffer(),
    materialFile(`${name}-view.jpg`)
  );
};

for (const { name, contrast, files } of textures) {
  for (const [kind, quality] of [
    ['normal', RELIEF.normalQuality],
    ['rough', RELIEF.roughQuality],
  ] as const) {
    const large = materialFile(`${name}-${kind}-original.jpg`);
    await fetchTo(files[kind], large);
    await makeSmaller(large, materialFile(`${name}-${kind}.jpg`), quality);
  }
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
  const picture = await sharp(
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
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  await save(picture, materialFile(`${name}-color.jpg`));
}
for (const { name, file } of skies) {
  await fetchTo(file, materialFile(`${name}.hdr`));
  await splitSky(name);
}
console.log(
  `${downloaded} files downloaded, ${textures.length} surfaces and ${skies.length} skies ready`
);
