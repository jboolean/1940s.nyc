/** 1046-63: brick tenement over the Edinburg store. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [454 + px / 1.4058, 100 + py / 1.4058];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01046_0063',
    start: [23.5, 1.5, 9.4],
    pairs: [
      at(0, 0, 0, 514, 1050),
      at(0, 13.9, 0, 527, 378),
      at(7.7, 13.9, 0, 714, 170),
      at(7.7, 0, 0, 722, 1087),
    ],
    masks: [
      poly([[-20, -20], [330, -20], [320, 12], [95, 290], [78, 325], [-20, 420]]),
      // The handcart and the board.
      poly([[40, 1340], [82, 1328], [240, 1320], [242, 1297], [314, 1302], [316, 1328], [390, 1345], [480, 1370], [480, 1520], [40, 1520]]),
    ],
    levels: [34, 227],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const W = 7.7;
const TOP = 13.9;

// Each window as read: left, right, foot, top, shade, blind, glass.
const WINDOWS = [
  [0.9, 1.91, 11.93, 13.5, 0.5, 215, 150], [2.9, 3.87, 11.93, 13.5, 0.5, 215, 140],
  [4.56, 5.52, 11.93, 13.47, 0.5, 215, 190], [6.47, 7.41, 11.96, 13.47, 0.6, 210, 165],
  [0.71, 1.71, 9.48, 11.11, 0.5, 205, 185], [2.72, 3.72, 9.5, 11.11, 0.5, 210, 185],
  [4.4, 5.41, 9.5, 11.11, 0.5, 205, 195], [6.37, 7.36, 9.53, 11.11, 0.5, 200, 205],
  [0.5, 1.57, 6.87, 8.62, 0.5, 215, 200], [2.54, 3.6, 6.92, 8.63, 0.5, 210, 205],
  [4.25, 5.29, 6.96, 8.63, 0.72, 205, 45], [6.27, 7.3, 7.0, 8.63, 0.68, 200, 25],
];
for (const [a, b, foot, top, shade, blind, glass] of WINDOWS) {
  const hole = block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.2, 0]);
  sash([a, b], [foot, top], -0.2, { shade, blind, glass, wood: 48 });
  box([a - 0.14, b + 0.08], [foot - 0.1, foot], [0, 0.12]);
}

// The foot of the store, behind cart and board.
const patch = (x: Spot, y: Spot, tint: number) => face(block(x, y), 0.01, { hidden: true, tint, of: 'wood' });
patch([0.1, 1.0], [0, 0.3], 48);
patch([1.2, 7.2], [0, 0.35], 38);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
const [C, CROWN] = [13.88, 14.8];
run([[0, CROWN - 0.28], [0.5, CROWN - 0.26], [0.53, CROWN - 0.14], [0.62, CROWN - 0.05], [0.62, CROWN], [0, CROWN + 0.03]], [0, W]);
box([0, W], [C, CROWN - 0.26], [0, 0.05]);
box([0, W], [C, C + 0.2], [0, 0.12]);
for (const x of [0.3, 2.35, 4.15, 5.9, 7.5])
  run([[0.04, C + 0.1], [0.16, C + 0.14], [0.24, C + 0.4], [0.44, C + 0.56], [0.48, CROWN - 0.26], [0.04, CROWN - 0.26]], [x - 0.15, x + 0.15]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
