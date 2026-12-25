/** 426: dark brick tenement over shopfronts. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [268 + px / 1.773, 162 + py / 1.773];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0036',
    start: [-21.5, 1.2, 15.9],
    pairs: [at(0, 0, 0, 328, 928), at(0, 14.1, 0, 368, 232), at(7.6, 14.1, 0, 540, 362), at(7.6, 0, 0, 517, 923)],
    masks: [
      poly([[120, -20], [190, 60], [520, 305], [600, 360], [600, -20]]),
      // The fire escape.
      rect(250, 470, 325, 500), rect(238, 462, 530, 700), rect(225, 448, 745, 895), rect(208, 442, 950, 1088), rect(325, 375, 1070, 1115),
      // The lamp post, the person by it and the board.
      poly([[262, 815], [335, 825], [335, 915], [268, 920], [268, 1330], [285, 1400], [215, 1400], [235, 1320], [235, 900]]),
      rect(385, 412, 1222, 1355),
      poly([[0, 1400], [360, 1400], [385, 1335], [410, 1335], [440, 1405], [590, 1412], [590, 1500], [0, 1500]]),
    ],
    levels: [9, 187],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, sash } = h;
const W = 7.6;
const TOP = 14.1;

const COLS: Spot[] = [[0.4, 1.25], [2.3, 3.1], [4.12, 4.95], [5.98, 6.82]];
const FLOORS: Spot[] = [[3.65, 5.35], [6.5, 8.05], [9.2, 10.6], [11.65, 13.05]];
// Blind of each window, floor by floor from the lowest: [shade, grey, glass].
const BLINDS = [
  [[0.45, 110, 40], [0.3, 100, 38], [0.35, 90, 40], [0.5, 125, 45]],
  [[0.5, 160, 60], [0.4, 140, 55], [0.3, 130, 50], [0.45, 165, 65]],
  [[0.3, 170, 95], [0.5, 180, 80], [0.4, 160, 80], [0.55, 175, 85]],
  [[0.5, 170, 90], [0.35, 160, 75], [0.45, 150, 70], [0.3, 165, 80]],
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
const [L, R] = [1.95, 5.45];
const OUT = 0.8;
for (const y of [3.45, 6.3, 8.95, 11.35]) {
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
for (const x of [3.35, 3.8]) bar([x, x + 0.035], [2.9, 6.4], [OUT + 0.02, OUT + 0.055]);
for (let y = 3.05; y < 6.4; y += 0.3) bar([3.35, 3.8], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);

// The shopfronts: their glass stands a little before the wall.
for (const [a, b] of [[0.2, 2.1], [4.95, 5.6], [5.85, 7.4]]) {
  const hole = block([a, b], [0.6, 2.75]);
  openings.push(hole);
  face(hole, 0.06);
  for (const x of [a - 0.1, b]) box([x, x + 0.1], [0.5, 2.8], [0, 0.12]);
  box([a - 0.1, b + 0.1], [0.46, 0.6], [0, 0.18]);
  box([a - 0.1, b + 0.1], [2.75, 2.85], [0, 0.12]);
  box([a, b], [0, 0.46], [0, 0.08]);
}
// The recessed doorway.
const way = block([3.0, 4.7], [0.05, 2.8]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6);
box([3.0, 4.7], [2.2, 2.27], [-0.6, -0.52]);
box([2.9, 3.0], [0, 2.8], [0, 0.12]);
box([4.7, 4.8], [0, 2.8], [0, 0.12]);
box([0, W], [2.85, 3.25], [0, 0.14]);
run([[0, 3.25], [0.25, 3.28], [0.34, 3.4], [0.34, 3.47], [0, 3.5]], [0, W]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
const C = 13.6;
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
