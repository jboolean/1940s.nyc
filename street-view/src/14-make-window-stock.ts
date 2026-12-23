/**
 * Cuts the windows and doors listed in data/window-stock.json out of the
 * photos and puts them in one picture, for the viewer's drawn fronts.
 * Usage: node src/14-make-window-stock.ts
 *        node src/14-make-window-stock.ts --candidates <part of a kind> <block ...>
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { projectToPhoto } from './camera.ts';
import { readJson, writeJson } from './block.ts';
import { flattenFront, readGreyPhoto, warp } from './flattenFront.ts';
import type { Box } from './frontLayout.ts';
import {
  readMeasuredFront,
  settledPose,
  type MeasuredFront,
} from './measuredFront.ts';
import {
  blockDir,
  compareImageFile,
  materialFile,
  windowStockFile,
} from './paths.ts';
import { seeded } from './seed.ts';
import { tint } from './tint.ts';
import {
  placeCells,
  STOCK_FILE,
  STOCK_PICTURE,
  type StockEntry,
} from './windowStock.ts';

const boxOf = ({ layout }: MeasuredFront, part: string): Box => {
  if (part.startsWith('g'))
    return layout.groundFloor[Number(part.slice(1))]!.box;
  const [row, column] = part.split('.').map(Number);
  const [top, bottom] = layout.rows[row!]!;
  const [left, right] = layout.columns[column!]!;
  return [left, top, right, bottom];
};

const cutOut = async (measured: MeasuredFront, box: Box) =>
  flattenFront(
    await readGreyPhoto(measured.identifier),
    settledPose(measured),
    box
  );

/** Where a listed opening lies in its photo. */
const placeInPhoto = async ({ block, lot, part, trim }: StockEntry) => {
  const measured = await readMeasuredFront(block, lot);
  if (!measured) throw new Error(`No measured front for ${block}-${lot}`);
  const [left, top, right, bottom] = boxOf(measured, part);
  const pose = settledPose(measured);
  const at = (across: number, down: number) =>
    projectToPhoto(pose, [
      left + (right - left) * across,
      measured.height - top - (bottom - top) * down,
    ]);
  const [a, b, c, d] = trim;
  return {
    identifier: measured.identifier,
    corners: [at(a, b), at(c, b), at(c, d), at(a, d)],
  };
};

/** Photos were exposed each in its own way; these make one family of them. */
const TONE = { low: 0.02, black: 10, window: 74, shop: 58, max: 205 };
const evenOut = (grey: Uint8Array, mean: number) => {
  const sorted = grey.toSorted();
  const low = sorted[Math.floor(sorted.length * TONE.low)]!;
  const average = grey.reduce((sum, value) => sum + value, 0) / grey.length;
  const gain = (mean - TONE.black) / Math.max(6, average - low);
  return grey.map((value) => {
    const toned = TONE.black + Math.max(0, value - low) * gain;
    // The brightest parts bend over instead of burning out.
    return toned < 128
      ? toned
      : 128 + (TONE.max - 128) * (1 - Math.exp(-(toned - 128) / 90));
  });
};

/** Shades and curtains are buff; packages and cards had every colour. */
const BLIND = [203, 186, 146];
const GOODS = [
  [168, 124, 100],
  [128, 136, 118],
  [184, 166, 122],
  [126, 128, 134],
  [170, 158, 134],
];
const PATCH_PIXELS = 44;
const colorsFor = (
  isShop: boolean,
  key: string,
  width: number,
  height: number
) => {
  const regions = new Uint8Array(width * height * 3);
  for (let index = 0; index < width * height; index += 1) {
    const patch = [
      Math.floor((index % width) / PATCH_PIXELS),
      Math.floor(index / width / PATCH_PIXELS),
    ] as const;
    regions.set(
      isShop ? GOODS[Math.floor(seeded(key, ...patch) * GOODS.length)]! : BLIND,
      index * 3
    );
  }
  return regions;
};

const OPENINGS_WITHOUT_GOODS = [
  'window',
  'loft-window',
  'shop-door',
  'garage-door',
];

const makeStock = async () => {
  const list = await readJson<{ note: string; windows: StockEntry[] }>(
    windowStockFile
  );
  const { windows } = list;
  const cells = placeCells(windows.map(({ kind }) => kind));
  const last = cells.at(-1)!;
  if (last.y + last.height > STOCK_PICTURE.height)
    throw new Error('The stock no longer fits its picture');
  const pictures = [];
  for (const [index, entry] of windows.entries()) {
    const { kind, block, lot, part } = entry;
    // Filled in on first use, so that measuring the front anew moves nothing.
    entry.photo ??= await placeInPhoto(entry);
    const { x, y, width, height } = cells[index]!;
    const cut = warp(
      await readGreyPhoto(entry.photo.identifier),
      entry.photo.corners,
      width,
      height
    );
    const grey = await sharp(cut.data, {
      raw: { width: cut.width, height: cut.height, channels: 1 },
    })
      .median(3)
      .greyscale()
      .raw()
      .toBuffer();
    const isShop = !OPENINGS_WITHOUT_GOODS.includes(kind);
    const colors = await sharp(
      colorsFor(isShop, `${block}-${lot}-${part}`, width, height),
      { raw: { width, height, channels: 3 } }
    )
      .blur(12)
      .raw()
      .toBuffer();
    const toned = evenOut(
      new Uint8Array(grey),
      isShop ? TONE.shop : TONE.window
    );
    pictures.push({
      input: Buffer.from(tint(toned, new Uint8Array(colors))),
      raw: { width, height, channels: 3 as const },
      left: x,
      top: y,
    });
  }
  const file = materialFile(STOCK_FILE);
  await sharp({
    create: { ...STOCK_PICTURE, channels: 3, background: '#303234' },
  })
    .composite(pictures)
    .jpeg({ quality: 88 })
    .toFile(file);
  await writeJson(windowStockFile, list);
  console.log(`${windows.length} windows and doors in ${file}`);
};

const SHEET = { width: 200, height: 260, columns: 9, label: 16 };
const RULES = Array.from({ length: 9 }, (_, index) => (index + 1) / 10);

/** Every opening of the measured fronts, with a ruler of tenths for `trim`. */
const showCandidates = async (wanted: string, blocks: number[]) => {
  const pictures: OverlayOptions[] = [];
  const add = async (measured: MeasuredFront, block: number, part: string) => {
    const box = boxOf(measured, part);
    if (box[2] - box[0] < 0.6 || box[3] - box[1] < 1) return;
    const cut = await cutOut(measured, box);
    const at = pictures.length / 2;
    const left = (at % SHEET.columns) * SHEET.width;
    const top =
      Math.floor(at / SHEET.columns) * (SHEET.height + SHEET.label) +
      SHEET.label;
    const { data, info } = await sharp(cut.data, {
      raw: { width: cut.width, height: cut.height, channels: 1 },
    })
      .normalise()
      .resize(SHEET.width - 6, SHEET.height - 4, { fit: 'inside' })
      .toColourspace('srgb')
      .png()
      .toBuffer({ resolveWithObject: true });
    const lines = RULES.map(
      (share) =>
        `<path d="M${info.width * share} 0V${info.height}M0 ${info.height * share}H${info.width}" stroke="${share === 0.5 ? 'red' : 'yellow'}" stroke-width=".6" opacity=".5"/>`
    ).join('');
    const text = (words: string, down: number) =>
      `<text x="1" y="${down}" font-size="12" fill="white">${words}</text>`;
    pictures.push(
      { input: data, left, top },
      {
        input: Buffer.from(
          `<svg width="${SHEET.width}" height="${SHEET.height + SHEET.label}">${text(`${block}-${measured.lot} ${part}`, 12)}<g transform="translate(0 ${SHEET.label})">${lines}</g></svg>`
        ),
        left,
        top: top - SHEET.label,
      }
    );
  };
  for (const block of blocks) {
    const files = await readdir(path.join(blockDir(block), 'fronts'));
    for (const lot of files.map((file) => parseInt(file))) {
      const measured = (await readMeasuredFront(block, lot))!;
      const { groundFloor, rows, columns } = measured.layout;
      for (const [index, { kind }] of groundFloor.entries()) {
        if (kind !== 'window' && kind.includes(wanted))
          await add(measured, block, `g${index}`);
      }
      if (wanted !== 'window') continue;
      for (const row of rows.keys()) {
        for (const column of columns.keys())
          await add(measured, block, `${row}.${column}`);
      }
    }
  }
  const file = path.join(
    path.dirname(compareImageFile(blocks[0]!, 0)),
    `candidates-${wanted}-${blocks.join('-')}.jpg`
  );
  await mkdir(path.dirname(file), { recursive: true });
  await sharp({
    create: {
      width: SHEET.width * SHEET.columns,
      height:
        Math.ceil(pictures.length / 2 / SHEET.columns) *
        (SHEET.height + SHEET.label),
      channels: 3,
      background: 'black',
    },
  })
    .composite(pictures)
    .jpeg()
    .toFile(file);
  console.log(`${pictures.length / 2} openings in ${file}`);
};

const [option, wanted, ...blocks] = process.argv.slice(2);
await (option === '--candidates' && wanted
  ? showCandidates(wanted, blocks.map(Number))
  : makeStock());
// OpenCV keeps the process alive.
process.exit();
