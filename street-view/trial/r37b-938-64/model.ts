/** Dark brick house, boarded upper windows, low stoop on the right. */
import type { Kit } from '../page.ts';
import { block, fence, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [249 + px / 1.6009, 99 + py / 1.6009];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00938_0064',
    start: [6.8, 1.5, 27.5],
    pairs: [at(0, 0, 0, 309, 956), at(0, 15.7, 0, 329, 180), at(5.6, 15.7, 0, 599, 169), at(5.6, 0, 0, 594, 954)],
    masks: [
      poly([[0, 0], [656, 0], [656, 36], [552, 42], [126, 66], [110, 100], [0, 105]]),
      // Car, board, marker.
      poly([[0, 1278], [140, 1285], [172, 1360], [180, 1500], [0, 1500]]),
      poly([[128, 1405], [656, 1400], [656, 1500], [128, 1500]]),
      poly([[416, 1340], [455, 1308], [497, 1340], [497, 1410], [416, 1410]]),
      // Fence, rails, steps.
      poly([[145, 1288], [365, 1288], [365, 1375], [145, 1375]]),
      poly([[362, 1215], [392, 1215], [398, 1285], [510, 1285], [508, 1250], [530, 1250], [532, 1395], [360, 1395]]),
    ],
    levels: [17, 169],
  },
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [8.2, 0.9, 25.8],
    pairs: [at(0, 0, 0, 637.3, 948.3), at(0, 15.7, 0, 631.5, 173.4), at(5.6, 15.7, 0, 918.7, 112.6), at(5.6, 0, 0, 940.4, 952.1)],
    masks: [
      [[0, 0], [1000, 0], [1000, 55], [620, 145], [0, 280]],
      [[270, 850], [660, 885], [700, 940], [700, 1055], [270, 1055]],
      [[665, 895], [810, 895], [810, 855], [830, 855], [830, 895], [905, 895], [912, 885], [930, 885], [930, 965], [665, 955]],
    ],
    levels: [15, 173],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sill } = h;
const W = 5.6;
const TOP = 15.95;

const WINDOWS: [Spot, Spot][] = [
  [[0.94, 2.05], [12.87, 14.74]], [[3.38, 4.51], [12.9, 14.75]],
  [[0.94, 2.04], [9.42, 11.52]], [[3.4, 4.52], [9.45, 11.54]],
  [[0.95, 2.01], [5.17, 7.99]], [[3.45, 4.5], [5.2, 7.99]],
  [[0.74, 2.36], [1.75, 4.22]],
];
for (const [x, y] of WINDOWS) {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [-0.18, 0], {});
  face(o, -0.18, {});
  sill(x[0] - 0.1, x[1] + 0.1, y[0]);
}
// Lintel hoods.
const hood = (x0: number, x1: number, y0: number, y1: number, out: number) =>
  run([[0, y0], [out * 0.5, y0 + 0.04], [out, y1 - 0.08], [out, y1], [0, y1]], [x0, x1]);
for (const [a, b, y] of [
  [0.59, 2.33, 15.0], [3.08, 4.81, 15.0],
  [0.64, 2.29, 11.77], [3.1, 4.78, 11.77],
  [0.59, 2.33, 8.22], [3.14, 4.85, 8.22],
]) hood(a, b, y, y + 0.25, 0.16);
hood(0.4, 2.68, 4.45, 4.68, 0.18);
hood(3.23, 5.48, 4.48, 4.75, 0.32);
for (const x of [3.56, 5.17])
  run([[0, 3.9], [0.1, 3.95], [0.14, 4.25], [0.26, 4.48], [0, 4.48]], [x - 0.11, x + 0.11]);

// Cornice and brackets.
run([[0, 15.6], [0.08, 15.63], [0.1, 15.82], [0.4, 15.9], [0.45, 16.08], [0.55, 16.15], [0.55, 16.28], [0, 16.3]], [0, W]);
for (const x of [0.42, 2.72, 5.17])
  run([[0, 15.0], [0.12, 15.05], [0.16, 15.4], [0.36, 15.65], [0.4, 15.9], [0, 15.9]], [x - 0.13, x + 0.13]);

// Low stone stoop.
const stone = { hidden: true, tint: 85, of: 'brownstone' as const };
box([3.45, 5.3], [0, 1.0], [0, 0.3], stone);
for (let i = 1; i < 4; i++)
  box([3.45, 5.3], [0, 1.0 - i * 0.25], [0.3 + (i - 1) * 0.3, 0.3 + i * 0.3], stone);
const iron = { hidden: true, tint: 40, of: 'iron' as const };
for (const x of [3.47, 5.27]) {
  box([x - 0.05, x + 0.05], [0, 1.3], [1.15, 1.27], iron);
  box([x - 0.07, x + 0.07], [1.3, 1.42], [1.14, 1.28], iron);
  run([[0, 1.95], [1.2, 1.2], [1.2, 1.25], [0, 2.0]], [x - 0.025, x + 0.025], iron);
  for (const [z, y0, y1] of [[0.25, 1.0, 1.82], [0.6, 0.75, 1.6], [0.9, 0.5, 1.42]])
    box([x - 0.012, x + 0.012], [y0, y1], [z, z + 0.024], iron);
}
// Area fence.
const before = h.parts.length;
fence(h, { from: 0.05, to: 3.3, out: 0.9, posts: [0.08, 3.27] });
for (const p of h.parts.slice(before)) p.look = { ...iron };

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
