/** 422: right half of the pale twin tenement. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [297 + px / 1.6026, 129 + py / 1.6026];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0038',
    start: [25.3, 1.6, 18.8],
    pairs: [at(0, 0, 0, 357, 969), at(0, 14.3, 0, 362, 318), at(7.6, 14.3, 0, 612, 199), at(7.6, 0, 0, 617, 985)],
    masks: [
      poly([[-20, 340], [195, 255], [420, 140], [478, 108], [495, -20], [-20, -20]]),
      // The fire escape and its stairs, but not the sign.
      rect(165, 385, 365, 505), rect(160, 385, 560, 695), rect(155, 382, 775, 905), rect(150, 212, 960, 1100), rect(280, 378, 965, 1115),
      poly([[235, 480], [320, 450], [330, 560], [260, 620]]),
      poly([[225, 680], [315, 645], [325, 780], [240, 830]]),
      poly([[220, 870], [300, 850], [290, 975], [225, 975]]),
      // The board.
      poly([[-20, 1355], [270, 1355], [285, 1320], [312, 1320], [330, 1355], [530, 1385], [530, 1520], [-20, 1520]]),
    ],
    levels: [44, 203],
  },
  {
    id: 'nynyma_rec0040_1_00947_0037',
    start: [24.5, 1.7, 17.8],
    pairs: [at(0, 0, 0, 450.1, 971.8), at(0, 14.3, 0, 433.3, 328), at(7.6, 14.3, 0, 678, 189.8), at(7.6, 0, 0, 708.9, 984.4)],
    masks: [
      [[250, 400], [440, 318], [668, 185], [668, -20], [250, -20]],
      [[472, 355], [615, 355], [615, 725], [472, 725]],
      [[472, 725], [510, 725], [510, 830], [472, 830]],
      [[560, 725], [615, 725], [615, 850], [560, 850]],
      [[200, 955], [520, 955], [520, 1055], [200, 1055]],
    ],
    levels: [39, 194],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, sash } = h;
const W = 7.6;
const TOP = 14.3;

const COLS: Spot[] = [[1.05, 1.92], [2.77, 3.62], [4.55, 5.4], [6.3, 7.17]];
const FLOORS: Spot[] = [[3.5, 5.05], [6.25, 7.75], [8.7, 10.12], [11.1, 12.52]];
// Blind of each window, floor by floor from the lowest: [shade, grey, glass].
const BLINDS = [
  [[0.3, 110, 40], [0.4, 100, 40], [0.35, 110, 40], [0.45, 105, 42]],
  [[0.55, 100, 45], [0.5, 120, 50], [0.4, 110, 45], [0.6, 105, 45]],
  [[0.5, 190, 70], [0.4, 170, 65], [0.55, 195, 90], [0.5, 200, 75]],
  [[0.45, 200, 100], [0.55, 195, 90], [0.6, 210, 110], [0.4, 195, 80]],
];
for (const [f, [foot, top]] of FLOORS.entries())
  for (const [c, [a, b]] of COLS.entries()) {
    const hole = arched(a, b, foot, top - 0.14, top);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    const [shade, blind, glass] = BLINDS[f][c];
    sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 80 });
    box([(a + b) / 2 - 0.012, (a + b) / 2 + 0.012], [foot, top], [-0.215, -0.19], { hidden: true, tint: 80 });
    band([a - 0.15, b + 0.15], top - 0.08, top + 0.14, 0.14, [0, 0.1]);
    box([a - 0.13, b + 0.13], [foot - 0.16, foot], [0, 0.14]);
  }

// The ground floor over its plinth.
const LOW: Spot[] = [[0.75, 1.55], [2.12, 2.92], [4.7, 5.52], [6.2, 7.02]];
for (const [i, [a, b]] of LOW.entries()) {
  const hole = block([a, b], [0.95, 2.6]);
  openings.push(hole);
  reveal(hole, [-0.18, 0]);
  sash([a, b], [0.95, 2.6], -0.18, { shade: [0.55, 0.45, 0.6, 0.5][i], blind: [145, 135, 155, 160][i], glass: 45, wood: 80 });
  for (const t of [1 / 3, 2 / 3])
    box([a + (b - a) * t - 0.012, a + (b - a) * t + 0.012], [0.95, 2.6], [-0.175, -0.15], { hidden: true, tint: 80 });
}
const [DA, DB] = [3.22, 4.38];
const way = block([DA, DB], [0.05, 2.65]);
openings.push(way);
reveal(way, [-0.5, 0]);
face(way, -0.5);
box([DA - 0.18, DA], [0, 2.65], [0, 0.07]);
box([DB, DB + 0.18], [0, 2.65], [0, 0.07]);
box([DA - 0.25, DB + 0.25], [2.65, 2.95], [0, 0.14]);
for (const x of [[0, DA - 0.18], [DB + 0.18, W]] as Spot[]) box(x, [0, 0.9], [0, 0.05]);
box([0, W], [3.2, 3.32], [0, 0.09]);
box([0, W], [12.92, 13.0], [0, 0.05]);

// The stepped parapet, railed in its two notches.
const PARAPET: [number, number][] = [[0, 14.3], [1.3, 14.3], [1.3, 13.75], [2.02, 13.75], [2.02, 14.3], [2.85, 14.3], [2.85, 14.48], [5.5, 14.48], [5.5, 14.3], [6.3, 14.3], [6.3, 13.8], [7.15, 13.8], [7.15, 14.3], [7.6, 14.3]];
face([[0, 0], [W, 0], ...[...PARAPET].reverse()], 0, {}, openings);
for (let i = 0; i + 1 < PARAPET.length; i++) {
  const [[a, y], [b, y2]] = [PARAPET[i], PARAPET[i + 1]];
  if (y !== y2 || b - a < 0.05) continue;
  box([a, b], [y - 0.02, y + 0.09], [-0.3, 0.07]);
  box([a, b], [13.6, y], [-0.3, -0.02], { hidden: true, tint: 150 });
  if (y < 14)
    for (const up of [0.2, 0.38, 0.55])
      box([a, b], [y + up, y + up + 0.04], [-0.12, -0.08], { hidden: true, tint: 70 });
}

// The iron fire escape and its stairs, down from right to left.
const iron = { hidden: true, tint: 72 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [2.35, 5.75];
const [TOPX, LOWX] = [4.8, 3.2];
const OUT = 0.9;
const DECKS = [3.3, 6.05, 8.5, 10.9];
for (const [f, y] of DECKS.entries()) {
  for (let z = 0.08; z < OUT; z += 0.11) bar([L, R], [y - 0.03, y], [z, z + 0.06]);
  bar([L, R], [y - 0.14, y - 0.04], [OUT - 0.04, OUT]);
  bar([L, R], [y + 0.9, y + 0.94], [OUT - 0.035, OUT]);
  for (let x = L; x < R; x += 0.16) bar([x, x + 0.016], [y, y + 0.92], [OUT - 0.025, OUT - 0.008]);
  for (const x of [L, R - 0.035]) {
    bar([x, x + 0.035], [y + 0.9, y + 0.94], [0, OUT]);
    for (let z = 0.05; z < OUT; z += 0.17) bar([x, x + 0.018], [y, y + 0.92], [z, z + 0.018]);
    run([[0, y - 0.75], [0.06, y - 0.75], [OUT - 0.08, y - 0.1], [OUT - 0.2, y - 0.1]], [x, x + 0.04], iron);
  }
  if (f === 0) continue;
  const low = DECKS[f - 1];
  const s = Math.sign(TOPX - LOWX) * 0.14;
  for (const z of [0.4, 0.82]) {
    slab([[LOWX, low], [LOWX + s, low], [TOPX + s, y], [TOPX, y]], [z, z + 0.035], iron);
    slab([[LOWX, low + 0.8], [LOWX + 0.04, low + 0.8], [TOPX + 0.04, y + 0.8], [TOPX, y + 0.8]], [z, z + 0.025], iron);
  }
  for (let i = 1; i < 11; i++) {
    const x = LOWX + ((TOPX - LOWX) * i) / 11;
    const step = low + ((y - low) * i) / 11;
    bar([x - 0.1, x + 0.1], [step - 0.03, step], [0.42, 0.84]);
  }
}
for (const x of [5.0, 5.55]) bar([x, x + 0.035], [2.7, 6.9], [OUT + 0.02, OUT + 0.05]);
for (let y = 2.85; y < 6.9; y += 0.3) bar([5.0, 5.55], [y, y + 0.025], [OUT + 0.025, OUT + 0.045]);

// The furnished-rooms sign, hung on the lowest balcony.
box([3.45, 4.75], [3.4, 4.65], [0.91, 0.95]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
