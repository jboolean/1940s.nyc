/** York Avenue: the northern section of the ornate tenement, pork and beef. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [329 + px / 1.9634, 159 + py / 1.9634];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, b: number, c: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [23, 1.6, 37.6],
    pairs: [at(0, 0, 0, 389, 840), at(0, 17.7, 0, 389, 272), at(7.6, 17.7, 0, 615, 229), at(7.6, 0, 0, 616, 843)],
    masks: [
      poly([[-20, -20], [700, -20], [700, 0], [550, 14], [106, 118], [-20, 120]]),
      // Fire escape, car and the man with the shovel.
      rect(208, 432, 350, 450), rect(208, 432, 555, 650), rect(208, 432, 765, 855), rect(205, 430, 985, 1062),
      rect(0, 185, 1250, 1420), rect(440, 500, 1280, 1400),
    ],
    levels: [36, 254],
  },
  {
    id: 'nynyma_rec0040_1_01581_0004',
    start: [11, 1.7, 34.6],
    pairs: [at(0, 0, 0, 649, 787.1), at(0, 17.7, 0, 635.5, 106.2), at(7.6, 17.7, 0, 942, 41.9), at(7.6, 0, 0, 952.4, 785.8)],
    masks: [
      [[600, -20], [1010, -20], [1010, 30], [942, 38], [635, 102], [600, 110]],
      own(708, 855, 170, 225), own(708, 855, 315, 368), own(708, 855, 445, 510), own(705, 850, 575, 620),
      own(580, 790, 730, 830), own(300, 720, 885, 980),
    ],
    levels: [14, 254],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, sash, slab } = h;
const W = 7.6;
const TOP = 17.7;

const windows = (cols: Spot[], foot: number, top: number, shades: number[], round = false) => {
  for (const [i, [a, b]] of cols.entries()) {
    const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([a, b], [foot, top], -0.22, { shade: shades[i], blind: 165 + ((i * 37 + Math.round(foot) * 13) % 50), glass: 55 + ((i * 23) % 35), wood: 175 });
    box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.14]);
    if (!round) box([a - 0.06, b + 0.06], [top, top + 0.18], [0, 0.06]);
  }
};
const HIGH: Spot[] = [[0.85, 1.6], [2.55, 3.35], [4.4, 5.18], [6.15, 6.95]];
const LOW: Spot[] = [[0.75, 1.5], [2.45, 3.25], [4.25, 5.02], [6.05, 6.85]];
windows(HIGH, 14.0, 16.2, [0.3, 0.45, 0.2, 0.5], true);
windows(LOW, 10.85, 12.7, [0.55, 0.3, 0.5, 0.45]);
windows(LOW, 7.8, 9.6, [0.4, 0.2, 0.5, 0.55]);
windows(LOW, 4.45, 6.45, [0.1, 0.35, 0.6, 0.65]);

const iron = { hidden: true, tint: 75 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.8;
const [L, R] = [1.7, 5.4];
const LEVELS = [4.3, 7.85, 10.9, 13.95];
for (const [i, y] of LEVELS.entries()) {
  for (let z = 0.08; z < OUT; z += 0.14) bar([L, R], [y - 0.03, y], [z, z + 0.04]);
  bar([L, R], [y - 0.1, y - 0.05], [OUT - 0.04, OUT]);
  for (const up of [0, 0.9]) {
    bar([L, R], [y + up, y + up + 0.035], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.035], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.02, OUT - 0.005]);
  for (const x of [L + 0.1, R - 0.14]) run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.08], [OUT - 0.2, y - 0.08]], [x, x + 0.035], iron);
  if (i === 0) continue;
  // The stair, rising to the right.
  const low = LEVELS[i - 1];
  const [x0, x1] = [2.5, 4.3];
  for (const [z, up] of [[0.3, 0], [0.72, 0], [0.72, 0.85]])
    slab([[x0, low + up], [x0 + 0.12, low + up], [x1 + 0.12, y + up], [x1, y + up]], [z, z + 0.035], iron);
  for (let k = 1; k < 11; k++) {
    const x = x0 + ((x1 - x0) * k) / 11, t = low + ((y - low) * k) / 11;
    bar([x, x + 0.18], [t - 0.015, t + 0.015], [0.3, 0.72]);
  }
}
for (const x of [4.0, 4.5]) bar([x, x + 0.04], [3.5, 7.8], [OUT + 0.02, OUT + 0.06]);

for (const [a, b, c, d] of [[0.25, 2.3, 0.7, 2.7], [2.6, 3.5, 0.05, 2.7], [3.7, 4.9, 0.05, 2.7], [5.4, 7.3, 0.7, 2.7]]) {
  const hole = block([a, b], [c, d]);
  openings.push(hole);
  reveal(hole, [-0.25, 0]);
  face(hole, -0.25);
  for (const x of [a - 0.08, b]) box([x, x + 0.08], [0, d], [0, 0.1]);
}
box([0, 7.35], [3.5, 4.15], [0, 0.16]);
// The striped awning with its valance and cheeks.
run([[0, 3.45], [1.3, 2.2], [1.3, 1.9], [1.26, 1.9], [1.26, 2.17], [0, 3.38]], [0.05, 7.35]);
for (const x of [0.05, 7.31]) run([[0, 3.4], [1.28, 2.18], [1.28, 1.95], [0, 2.7]], [x, x + 0.04]);
// The small awning over the left window, and the little hanging sign.
run([[0, 6.5], [0.55, 5.6], [0.55, 5.4], [0.52, 5.4], [0.52, 5.58], [0, 6.43]], [0.65, 1.6]);
box([0.3, 1.1], [4.55, 5.0], [0.6, 0.66]);
face(block([0, W], [0, TOP]), 0, {}, openings);

for (const [a, b] of [[13.55, 13.85], [13.0, 13.2], [10.35, 10.65], [7.2, 7.55]]) {
  box([0, W], [a, b], [0, 0.09]);
  box([0, W], [b - 0.08, b], [0, 0.16]);
}
// The stone frame of the first floor's middle windows.
box([2.25, 5.25], [6.55, 6.85], [0, 0.18]);
for (const x of [2.25, 3.55, 5.1]) box([x, x + 0.15], [4.3, 6.55], [0, 0.09]);
// Hood arches, keystone drops and the bracketed cornice.
for (const [a, b] of HIGH) band([a - 0.42, b + 0.42], 15.8, 16.52, 0.16, [0, 0.12]);
const BRK = [1.2, 2.95, 4.8, 6.6];
const C = TOP;
for (const x of BRK) slab([[x - 0.08, C - 1], [x + 0.08, C - 1], [x + 0.18, C], [x - 0.18, C]], [0, 0.14]);
box([0, W], [C, C + 0.55], [0, 0.08]);
box([0, W], [C + 0.55, C + 1.05], [0, 0.14]);
run([[0, C + 1.05], [0.5, C + 1.08], [0.55, C + 1.22], [0.68, C + 1.35], [0.68, C + 1.42], [0, C + 1.45]], [0, W]);
for (const x of [0.12, ...BRK, W - 0.12])
  run([[0.05, C], [0.2, C + 0.05], [0.25, C + 0.6], [0.55, C + 0.9], [0.58, C + 1.1], [0.05, C + 1.1]], [x - 0.11, x + 0.11]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
