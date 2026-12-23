import sharp from 'sharp';
import { readJson } from './block.ts';
import { materialFile, windowStockFile } from './paths.ts';
import {
  placeCells,
  STOCK_FILE,
  STOCK_PICTURE,
  type StockEntry,
} from './windowStock.ts';

/** One photographed window; at() gives its brightness, from 0 to 1 each way. */
export type StockWindow = { at: (across: number, down: number) => number };

let stock: Promise<StockWindow[]> | null = null;

/** The windows that step 14 cut out, in grey, for mending photo fronts. */
export const readStockWindows = () => {
  stock ??= load();
  return stock;
};

const load = async () => {
  const { windows } = await readJson<{ windows: StockEntry[] }>(
    windowStockFile
  );
  const cells = placeCells(windows.map(({ kind }) => kind));
  const picture = await sharp(materialFile(STOCK_FILE))
    .greyscale()
    .raw()
    .toBuffer();
  return windows.flatMap(({ kind }, index): StockWindow[] => {
    if (kind !== 'window') return [];
    const { x, y, width, height } = cells[index]!;
    return [
      {
        at: (across, down) =>
          picture[
            (y + Math.min(height - 1, Math.floor(down * height))) *
              STOCK_PICTURE.width +
              x +
              Math.min(width - 1, Math.floor(across * width))
          ]!,
      },
    ];
  });
};
