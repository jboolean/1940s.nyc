import { PIXELS_PER_METER } from './flattenFront.ts';
import type { FrontLayout } from './frontLayout.ts';
import type { StockWindow } from './stockWindows.ts';

/** A window counts as seen if this much of it is. */
const SEEN = 0.3;
const DARKER = 0.62;
/** The wall below the last sill, in metres. */
const BELOW = 0.4;

/**
 * Under a railway only the shops show in the photos. The storeys above get
 * photographed windows from the stock, one kind for the whole house, on the
 * wall's own brightness. Works in place, and marks the windows as covered.
 */
export const addUnseenStoreys = (
  grey: Uint8Array,
  covered: Uint8Array,
  { rows, columns }: Pick<FrontLayout, 'rows' | 'columns'>,
  wall: number,
  stock: StockWindow[],
  width: number,
  height: number
) => {
  if (stock.length === 0) return;
  const px = (meters: number) => Math.round(meters * PIXELS_PER_METER);
  // Window by window: along a slanted wall one end of a row shows, not all.
  const unseen = rows.flatMap(([top, bottom]) =>
    columns.flatMap(([left, right]) => {
      let [seen, count] = [0, 0];
      for (
        let y = Math.max(0, px(top));
        y < Math.min(height, px(bottom));
        y += 4
      )
        for (
          let x = Math.max(0, px(left));
          x < Math.min(width, px(right));
          x += 4
        ) {
          count += 1;
          seen += covered[y * width + x]!;
        }
      return count > 0 && seen < count * SEEN
        ? [{ top, bottom, left, right }]
        : [];
    })
  );
  if (unseen.length === 0) return;
  const kind = stock[(width * 7 + height) % stock.length]!;
  const steps = [0.1, 0.3, 0.5, 0.7, 0.9];
  const usual =
    steps.reduce(
      (sum, down) =>
        sum + steps.reduce((row, at) => row + kind.at(at, down), 0),
      0
    ) /
    steps.length ** 2;
  // By day a window is darker than its wall.
  const light = (wall * DARKER) / Math.max(1, usual);
  // What little shows of such a window would only be a torn piece of it.
  for (const { top, bottom, left, right } of unseen)
    for (let y = Math.max(0, px(top)); y < Math.min(height, px(bottom)); y += 1)
      covered.fill(
        0,
        y * width + Math.max(0, px(left)),
        y * width + Math.min(width, px(right))
      );
  // The wall itself first, or the light of the windows would spread into it.
  const isHole = covered.map((value) => 1 - value);
  const paint = (
    [x0, x1]: [number, number],
    [y0, y1]: [number, number],
    valueAt: (across: number, down: number) => number
  ) => {
    for (let y = Math.max(0, y0); y < Math.min(height, y1); y += 1)
      for (let x = Math.max(0, x0); x < Math.min(width, x1); x += 1) {
        const at = y * width + x;
        if (!isHole[at]) continue;
        const value = valueAt((x - x0) / (x1 - x0), (y - y0) / (y1 - y0));
        grey[at] = Math.min(255, value);
        covered[at] = 1;
      }
  };
  paint(
    [0, width],
    [0, px(Math.max(...unseen.map(({ bottom }) => bottom)) + BELOW)],
    () => wall
  );
  for (const { top, bottom, left, right } of unseen) {
    const across: [number, number] = [px(left), px(right)];
    paint(across, [px(top), px(bottom)], (x, y) => kind.at(x, y) * light);
    const [sill, lintel] = [px(bottom), px(top)];
    const wider: [number, number] = [px(left - 0.08), px(right + 0.08)];
    paint(wider, [sill, sill + px(0.11)], () => wall * 1.12);
    paint(wider, [sill + px(0.11), sill + px(0.18)], () => wall * 0.72);
    paint(wider, [lintel - px(0.2), lintel], () => wall * 1.08);
  }
};
