/** York Avenue: the middle section of the ornate tenement, radio service and laundry. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [555 + px / 1.816, 103 + py / 1.816];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, b: number, c: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [15.7, 1.7, 35.7],
    pairs: [at(0, 0, 0, 616, 843), at(0, 17.1, 0, 615, 229), at(7.6, 17.1, 0, 891, 173), at(7.6, 0, 0, 894, 849)],
    masks: [
      poly([[540, 60], [920, 60], [920, 160], [615, 222], [540, 240]]),
      // Fire escape, the man in the hat, people and the car.
      rect(228, 470, 330, 440), rect(228, 468, 545, 645), rect(228, 468, 765, 840), rect(225, 465, 1000, 1065),
      rect(225, 290, 840, 1064), rect(280, 440, 420, 1000), rect(385, 440, 1000, 1140),
      // The laundry sign, half hidden by the ladders.
      rect(392, 620, 1068, 1118),
      rect(388, 540, 1145, 1470), rect(115, 262, 1228, 1370), rect(302, 345, 1238, 1345), rect(560, 724, 1270, 1500),
    ],
    levels: [18, 254],
  },
  {
    id: 'nynyma_rec0040_1_01581_0002',
    start: [25.6, 1.1, 33.9],
    pairs: [at(0, 0, 0, 496.6, 814.5), at(0, 17.1, 0, 493.3, 270.9), at(7.6, 17.1, 0, 711, 208.3), at(7.6, 0, 0, 713.6, 818.1)],
    masks: [
      [[300, -20], [1010, -20], [1010, 90], [712, 200], [492, 262], [300, 280]],
      own(530, 660, 318, 372), own(530, 660, 420, 475), own(530, 660, 528, 585), own(525, 665, 640, 700),
      own(275, 360, 20, 1000), own(245, 345, 300, 640), own(245, 320, 730, 1000), own(405, 775, 880, 1000), own(570, 600, 755, 820), own(612, 712, 674, 702),
    ],
    levels: [31, 255],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, sash, slab } = h;
const W = 7.6;
const TOP = 17.1;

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
const HIGH: Spot[] = [[0.85, 1.6], [2.55, 3.35], [4.45, 5.2], [6.23, 7.02]];
const LOW: Spot[] = [[0.8, 1.55], [2.55, 3.3], [4.42, 5.18], [6.2, 6.98]];
windows(HIGH, 13.6, 15.9, [0.15, 0.55, 0.4, 0.3], true);
windows(LOW, 10.6, 12.35, [0.5, 0.35, 0.2, 0.55]);
windows(LOW, 7.55, 9.35, [0.5, 0.3, 0.45, 0.35]);
windows(LOW, 4.3, 6.2, [0.9, 0.85, 0.2, 0.45]);

const iron = { hidden: true, tint: 180 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.8;
const [L, R] = [1.9, 5.5];
const LEVELS = [4.25, 7.45, 10.6, 13.65];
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
  const [x0, x1] = [2.8, 4.45];
  for (const [z, up] of [[0.3, 0], [0.72, 0], [0.72, 0.85]])
    slab([[x0, low + up], [x0 + 0.12, low + up], [x1 + 0.12, y + up], [x1, y + up]], [z, z + 0.035], iron);
  for (let k = 1; k < 11; k++) {
    const x = x0 + ((x1 - x0) * k) / 11, t = low + ((y - low) * k) / 11;
    bar([x, x + 0.18], [t - 0.015, t + 0.015], [0.3, 0.72]);
  }
}
// The two ladders hung below.
for (const x of [1.95, 2.45, 4.5, 5.0]) bar([x, x + 0.04], [3.0, 7.45], [OUT + 0.02, OUT + 0.06]);
for (let y = 3.2; y < 7.4; y += 0.3) for (const x of [1.95, 4.5]) bar([x, x + 0.5], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);

for (const [a, b, c, d] of [[0.2, 1.65, 0.7, 2.6], [2.0, 3.0, 0.05, 2.6], [3.25, 4.3, 0.05, 3.35], [4.6, 5.6, 0.05, 2.9], [5.85, 7.35, 0.7, 2.9]]) {
  const hole = block([a, b], [c, d]);
  openings.push(hole);
  reveal(hole, [-0.25, 0]);
  face(hole, -0.25);
  for (const x of [a - 0.08, b]) box([x, x + 0.08], [0, d], [0, 0.1]);
}
box([0.08, 3.0], [2.62, 3.75], [0, 0.14]);
box([4.45, W], [3.25, 3.85], [0, 0.14]);
box([0, W], [3.85, 3.98], [0, 0.18]);
face(block([0, W], [0, TOP]), 0, {}, openings);

for (const [a, b] of [[13.2, 13.5], [12.65, 12.85], [10.0, 10.35], [6.8, 7.2]]) {
  box([0, W], [a, b], [0, 0.09]);
  box([0, W], [b - 0.08, b], [0, 0.16]);
}
// Hood arches, keystone drops and the bracketed cornice.
for (const [a, b] of HIGH) band([a - 0.42, b + 0.42], 15.45, 16.17, 0.16, [0, 0.12]);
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
