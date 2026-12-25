/** 420: dark brick tenement over an electric shop. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [239 + px / 1.7007, 148 + py / 1.7007];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0039',
    start: [-19.8, 1.1, 16.6],
    pairs: [at(0, 0, 0, 299, 950), at(0, 13.5, 0, 342, 218), at(7.6, 13.5, 0, 549, 356), at(7.6, 0, 0, 522, 948)],
    masks: [
      poly([[150, -20], [215, 15], [400, 150], [640, 335], [640, -20]]),
      // The fire escape.
      rect(262, 480, 325, 500), rect(248, 474, 505, 672), rect(236, 464, 735, 890), rect(222, 464, 975, 1110), rect(328, 395, 1090, 1122),
      // The two men and the board.
      poly([[285, 1228], [318, 1228], [330, 1260], [325, 1370], [270, 1370], [268, 1270]]),
      poly([[398, 1250], [420, 1250], [432, 1280], [428, 1378], [388, 1378], [388, 1290]]),
      poly([[35, 1400], [385, 1400], [410, 1345], [430, 1345], [452, 1410], [640, 1420], [640, 1500], [35, 1500]]),
    ],
    levels: [1, 210],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, sash } = h;
const W = 7.6;
const TOP = 13.5;

const COLS: Spot[] = [[0.35, 1.23], [2.2, 3.05], [4.08, 4.93], [5.95, 6.83]];
const FLOORS: Spot[] = [[3.6, 5.3], [6.4, 7.95], [9.05, 10.45], [11.45, 12.85]];
// Blind of each window, floor by floor from the lowest: [shade, grey, glass].
const BLINDS = [
  [[0.45, 95, 45], [0.55, 150, 45], [0.3, 120, 40], [0.4, 100, 40]],
  [[0.3, 160, 75], [0.5, 175, 50], [0.6, 160, 55], [0.45, 185, 70]],
  [[0.4, 185, 110], [0.3, 190, 120], [0.55, 165, 60], [0.5, 180, 100]],
  [[0.45, 185, 100], [0.6, 190, 90], [0.4, 175, 65], [0.35, 165, 60]],
];
for (const [f, [foot, top]] of FLOORS.entries())
  for (const [c, [a, b]] of COLS.entries()) {
    const hole = arched(a, b, foot, top - 0.14, top);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    const [shade, blind, glass] = BLINDS[f][c];
    sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 105 });
    box([(a + b) / 2 - 0.012, (a + b) / 2 + 0.012], [foot, top], [-0.215, -0.19], { hidden: true, tint: 105 });
    band([a - 0.15, b + 0.15], top - 0.08, top + 0.14, 0.14, [0, 0.13]);
    box([a - 0.13, b + 0.13], [foot - 0.18, foot], [0, 0.14]);
  }

// The iron fire escape: balconies with braced rails, and the ladder.
const iron = { hidden: true, tint: 52 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [1.9, 5.4];
const OUT = 0.8;
for (const y of [3.35, 6.2, 8.75, 11.15]) {
  for (let z = 0.08; z < OUT; z += 0.12) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.12, y - 0.08], [OUT - 0.04, OUT]);
  for (const up of [-0.03, 0.85]) {
    bar([L, R], [y + up, y + up + 0.035], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.035], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.2) bar([x, x + 0.015], [y, y + 0.87], [OUT - 0.02, OUT - 0.005]);
  // The crossed end panels and the struts.
  for (const x of [L, R - 0.03]) {
    for (const z of [0.02, OUT - 0.03]) bar([x, x + 0.03], [y, y + 0.87], [z, z + 0.03]);
    for (const [a, b] of [[y, y + 0.85], [y + 0.85, y]])
      run([[0, a], [0, a + 0.035], [OUT, b + 0.035], [OUT, b]], [x, x + 0.025], iron);
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1]], [x, x + 0.035], iron);
  }
}
for (const x of [3.3, 3.75]) bar([x, x + 0.035], [2.7, 6.2], [OUT + 0.02, OUT + 0.055]);
for (let y = 2.85; y < 6.2; y += 0.3) bar([3.3, 3.75], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);

// The wooden shopfront: two show windows, the middle door and the house door.
for (const [a, b] of [[0.35, 2.4], [4.15, 6.15]]) {
  const hole = block([a, b], [0.6, 2.65]);
  openings.push(hole);
  reveal(hole, [-0.15, 0]);
  face(hole, -0.15);
  for (const x of [a - 0.1, b]) box([x, x + 0.1], [0.5, 2.7], [0, 0.14]);
  box([a - 0.1, b + 0.1], [0.46, 0.6], [0, 0.2]);
  box([a - 0.1, b + 0.1], [2.65, 2.75], [0, 0.14]);
  box([a, b], [0, 0.46], [0, 0.08]);
}
for (const [a, b, d] of [[2.65, 3.95, 0.6], [6.35, 7.4, 0.45]]) {
  const hole = block([a, b], [0.05, 2.68]);
  openings.push(hole);
  reveal(hole, [-d, 0]);
  face(hole, -d);
  box([a, b], [2.15, 2.22], [-d, -d + 0.08]);
  box([a - 0.1, a], [0, 2.68], [0, 0.12]);
  box([b, b + 0.1], [0, 2.68], [0, 0.12]);
}
box([0, W], [2.75, 3.15], [0, 0.14]);
run([[0, 3.15], [0.25, 3.18], [0.34, 3.3], [0.34, 3.37], [0, 3.4]], [0, W]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
const C = 13.35;
run([[0, C + 0.82], [0.52, C + 0.85], [0.55, C + 1.0], [0.68, C + 1.15], [0.68, C + 1.22], [0, C + 1.25]], [0, W]);
box([0, W], [C + 0.55, C + 0.82], [0, 0.16]);
box([0, W], [C, C + 0.55], [0, 0.07]);
box([0, W], [C - 0.2, C - 0.08], [0, 0.11]);
for (let i = 0; i < 9; i++) {
  const x = 0.18 + (i * (W - 0.36)) / 8;
  run([[0.05, C + 0.1], [0.18, C + 0.15], [0.25, C + 0.5], [0.5, C + 0.65], [0.52, C + 0.85], [0.05, C + 0.85]], [x - 0.11, x + 0.11]);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
