/** Boarded dark brick house, two windows wide. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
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
      poly([[0, 0], [656, 0], [656, 30], [545, 38], [125, 64], [0, 80]]),
      poly([[0, 1275], [150, 1285], [172, 1400], [172, 1500], [0, 1500]]),
      poly([[130, 1405], [656, 1400], [656, 1500], [130, 1500]]),
      poly([[415, 1305], [500, 1305], [500, 1405], [415, 1405]]),
      poly([[145, 1285], [368, 1285], [368, 1390], [145, 1390]]),
      poly([[358, 1210], [395, 1210], [395, 1390], [358, 1390]]),
      poly([[505, 1260], [532, 1260], [532, 1390], [505, 1390]]),
    ],
    levels: [17, 169],
  },
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [8.2, 0.9, 25.8],
    pairs: [at(0, 0, 0, 637.3, 948.3), at(0, 15.7, 0, 631.5, 173.4), at(5.6, 15.7, 0, 918.7, 112.6), at(5.6, 0, 0, 940.4, 952.1)],
    masks: [
      [[0, 0], [1000, 0], [1000, 50], [620, 140], [0, 200]],
      [[270, 845], [700, 845], [700, 1055], [270, 1055]],
      [[670, 895], [930, 895], [930, 970], [670, 970]],
    ],
    levels: [15, 173],
  },
];

const h = maker();
const { openings, box, run, reveal, face } = h;
const W = 5.6;
const TOP = 15.7;

const hole = (x: Spot, y: Spot, z: number) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0], {});
  face(o, z, {});
};
for (const x of [[0.95, 2.05], [3.4, 4.5]] as Spot[])
  for (const y of [[12.88, 14.72], [9.43, 11.5], [5.15, 7.95]] as Spot[]) {
    hole(x, y, -0.16);
    box([x[0] - 0.1, x[1] + 0.1], [y[0] - 0.14, y[0]], [0, 0.08]);
  }
hole([0.75, 2.38], [1.75, 4.2], -0.18);
box([0.65, 2.48], [1.6, 1.75], [0, 0.12]);
hole([3.68, 5.06], [1.0, 4.22], -0.28);

const hood = (x: Spot, y: number, out = 0.18) =>
  run([[0, y], [out * 0.5, y + 0.04], [out * 0.6, y + 0.12], [out, y + 0.15], [out, y + 0.23], [0, y + 0.25]], x);
for (const x of [[0.6, 2.33], [3.08, 4.82]] as Spot[]) {
  hood(x, 14.72);
  hood(x, 11.75);
  hood(x, 8.2);
}
hood([0.42, 2.68], 4.45);
hood([3.25, 5.5], 4.47, 0.3);
for (const x of [[3.45, 3.68], [5.06, 5.3]] as Spot[])
  run([[0, 3.85], [0.1, 3.95], [0.12, 4.25], [0.25, 4.35], [0.25, 4.47], [0, 4.47]], x);

// Cornice and its three brackets.
run([[0, 15.45], [0.1, 15.5], [0.12, 15.75], [0.4, 15.85], [0.45, 16.0], [0.55, 16.1], [0.55, 16.28], [0, 16.32]], [0, W]);
for (const x of [0.37, 2.7, 5.18])
  run([[0, 14.95], [0.12, 15.05], [0.15, 15.4], [0.36, 15.65], [0.38, 15.85], [0, 15.85]], [x - 0.13, x + 0.13]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

// Stoop, rails and area fence.
const stone = { hidden: true, tint: 75, of: 'brownstone' as const };
box([3.6, 5.3], [0, 1.0], [0, 0.35], stone);
for (let i = 1; i < 4; i++) box([3.6, 5.3], [0, 1.0 - i * 0.25], [0.35 + (i - 1) * 0.3, 0.35 + i * 0.3], stone);
const iron = { hidden: true, tint: 45, of: 'iron' as const };
for (const x of [3.64, 5.24]) {
  run([[0.1, 1.95], [1.2, 1.15], [1.2, 1.2], [0.1, 2.0]], [x - 0.025, x + 0.025], iron);
  box([x - 0.05, x + 0.05], [0, 1.25], [1.17, 1.27], iron);
  box([x - 0.02, x + 0.02], [1.0, 1.97], [0.1, 0.14], iron);
  box([x - 0.02, x + 0.02], [0.5, 1.55], [0.64, 0.68], iron);
}
for (let x = 0.15; x < 3.5; x += 0.17) box([x, x + 0.025], [0, 0.95], [0.95, 0.975], iron);
for (const y of [0.15, 0.85]) box([0.1, 3.55], [y, y + 0.04], [0.94, 0.98], iron);

export const build = (kit: Kit) => house(kit, h, photos);
