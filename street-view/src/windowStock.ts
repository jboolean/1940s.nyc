import type { Point } from './camera.ts';
import type { Trade } from './shopNames.ts';

/**
 * Real windows and doors, cut from the photos, that drawn fronts wear. All are
 * in one picture, each in a cell of its own, so that a whole front costs one
 * draw for its glass.
 */
export type StockKind =
  'window' | 'loft-window' | Trade | 'shop-door' | 'garage-door';

export type StockEntry = {
  kind: StockKind;
  block: number;
  lot: number;
  part: string;
  trim: [number, number, number, number];
  /** The opening's corners in the photo, in grid units. */
  photo?: { identifier: string; corners: Point[] };
};

export const STOCK_PICTURE = { width: 2048, height: 2048 };
export const STOCK_FILE = 'window-stock.jpg';

type Size = { width: number; height: number };
const CELLS: Partial<Record<StockKind, Size>> & { shop: Size } = {
  window: { width: 96, height: 176 },
  'loft-window': { width: 128, height: 176 },
  shop: { width: 256, height: 224 },
  'shop-door': { width: 128, height: 224 },
  'garage-door': { width: 256, height: 256 },
};

export type Cell = Size & { x: number; y: number };

/** Lays the cells out in rows, in the order of the list. */
export const placeCells = (kinds: StockKind[]): Cell[] => {
  let [x, y, tall] = [0, 0, 0];
  return kinds.map((kind) => {
    const { width, height } = CELLS[kind] ?? CELLS.shop;
    if (x + width > STOCK_PICTURE.width || (tall > 0 && height !== tall)) {
      y += tall;
      x = 0;
    }
    tall = height;
    const cell = { x, y, width, height };
    x += width;
    return cell;
  });
};
