/** York Avenue at 84th Street: the corner tenement with the turret. */
import { CylinderGeometry } from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [245 + px / 1.457, 184 + py / 1.457];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0001',
    start: [31.1, 1.5, 35.5],
    pairs: [at(0, 0, 0, 309, 808), at(0, 16.2, 0, 305, 298), at(7.6, 16.2, 0, 504, 254), at(7.6, 0, 0, 505, 808)],
    masks: [
      // Sky.
      poly([[0, 0], [325, 0], [325, 30], [75, 95], [0, 125]]),
      poly([[400, 0], [1100, 0], [1100, 800], [990, 800], [720, 690], [730, 372], [405, 45]]),
      // The front fire escape, the rear one, lights, post, board, cars and people.
      rect(138, 250, 275, 305), rect(140, 385, 278, 440), rect(140, 510, 275, 575), rect(112, 672, 280, 718),
      poly([[160, 300], [185, 300], [250, 420], [225, 425]]), poly([[160, 436], [185, 436], [250, 555], [225, 560]]),
      rect(160, 575, 232, 750), rect(660, 450, 722, 760),
      rect(146, 550, 192, 600), rect(255, 545, 282, 915), poly([[280, 885], [320, 930], [320, 1025], [240, 1025], [240, 930]]),
      rect(588, 845, 1080, 930), rect(478, 848, 532, 920),
    ],
    levels: [106, 251],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const W = 7.6;

// The windows behind the fire escape: [x0, x1, foot, top, arched, shade, blind, glass].
for (const [a, b, foot, top, round, shade, blind, glass] of [
  [0.75, 1.52, 12.75, 14.9, 1, 0.45, 170, 70], [2.45, 3.22, 12.75, 14.9, 1, 0.6, 185, 80], [4.1, 4.87, 12.75, 14.9, 1, 0.7, 180, 75],
  [0.8, 1.55, 10.0, 11.65, 0, 0.3, 150, 70], [2.5, 3.2, 10.0, 11.65, 0, 0.4, 140, 75], [4.15, 4.9, 10.0, 11.65, 0, 0.7, 190, 90],
  [0.8, 1.55, 7.15, 8.85, 0, 0.5, 170, 80], [2.5, 3.2, 7.15, 8.85, 0, 0.4, 160, 75], [4.15, 4.9, 7.15, 8.85, 0, 0.6, 185, 85],
  [0.8, 1.55, 4.3, 6.0, 0, 0.4, 150, 55], [2.5, 3.2, 4.3, 6.0, 0, 0.3, 140, 60], [4.15, 4.9, 4.3, 6.0, 0, 0.55, 165, 70],
]) {
  const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 165 });
  box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.12]);
}

// The fire escape.
const iron = { hidden: true, tint: 85 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [1.95, 5.6];
const OUT = 0.8;
const FLOORS = [4.15, 7.0, 9.85, 12.7];
for (const y of FLOORS) {
  for (let z = 0.08; z < OUT; z += 0.14) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.12, y - 0.07], [OUT - 0.04, OUT]);
  for (const up of [-0.03, 0.9]) {
    bar([L, R], [y + up, y + up + 0.04], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.04], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.02, OUT - 0.005]);
  for (const x of [L + 0.1, R - 0.15]) run([[0, y - 0.65], [0.06, y - 0.65], [OUT - 0.1, y - 0.1], [OUT - 0.22, y - 0.1]], [x, x + 0.04], iron);
}
for (let i = 1; i < FLOORS.length; i++) {
  const [low, high] = [FLOORS[i - 1], FLOORS[i]];
  const [foot, head] = [L + 1.9, L + 0.65];
  for (const z of [0.3, 0.72]) {
    slab([[foot, low], [foot + 0.12, low], [head + 0.12, high], [head, high]], [z, z + 0.04], iron);
    slab([[foot, low + 0.8], [foot + 0.04, low + 0.8], [head + 0.04, high + 0.8], [head, high + 0.8]], [z, z + 0.03], iron);
  }
  for (let k = 1; k < 11; k++) {
    const x = foot + ((head - foot) * k) / 11;
    const y = low + ((high - low) * k) / 11;
    bar([x - 0.06, x + 0.18], [y - 0.02, y + 0.015], [0.3, 0.76]);
  }
}
for (const x of [2.0, 2.45]) bar([x, x + 0.04], [3.2, 7.0], [OUT + 0.02, OUT + 0.06]);
for (let y = 3.35; y < 7.0; y += 0.3) bar([2.0, 2.45], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);

// The bracketed cornice.
const C = 16.1;
run([[0, C + 1.12], [0.45, C + 1.15], [0.48, C + 1.28], [0.6, C + 1.4], [0.6, C + 1.48], [0, C + 1.5]], [0, W]);
box([0, W], [C + 0.95, C + 1.12], [0, 0.14]);
box([0, W], [C - 0.02, C + 0.1], [0, 0.12]);
for (let i = 0; i < 6; i++) {
  const x = 0.14 + (i * (W - 0.28)) / 5;
  run([[0, C], [0.14, C + 0.05], [0.18, C + 0.65], [0.4, C + 0.9], [0.45, C + 1.15], [0, C + 1.15]], [x - 0.1, x + 0.1]);
}

// The pent roof over the shopfront.
const PENT: Spot[] = [[0, 4.15], [0.7, 3.25], [0.7, 3.08], [0.64, 3.08], [0.64, 3.2], [0, 3.95]];
run(PENT, [0, W + 0.6]);

// The corner turret: corbel, shaft, rings and cap.
const turret = (r0: number, r1: number, y0: number, y1: number) => h.add(new CylinderGeometry(r1, r0, y1 - y0, 20).translate(W - 0.08, (y0 + y1) / 2, 0.02));
turret(0.05, 0.48, 8.7, 9.75);
turret(0.48, 0.48, 9.75, 9.92);
turret(0.31, 0.31, 9.92, 16.3);
for (const y of [12.6, 14.8]) turret(0.37, 0.37, y, y + 0.2);
turret(0.33, 0.68, 16.3, 17.25);
turret(0.72, 0.72, 17.25, 17.65);
turret(0.45, 0.45, 17.65, 18.0);

// The 84th Street side. Its heights are read off its ruler, which falls away to the far end.
const D = 16;
const fall = (x: number) => 1 - 0.0122 * x;
corner(h, 'right', W, (wall) => {
  wall.face([[0, 0], [D, 0], [D, 17.6 * fall(D)], [0, 17.6]], 0, {}, []);
  const slope = (x0: number, x1: number, y0: number, y1: number, z: number) =>
    wall.slab([[x0, y0 * fall(x0)], [x1, y0 * fall(x1)], [x1, y1 * fall(x1)], [x0, y1 * fall(x0)]], [0, z]);
  // Cornice and its brackets.
  slope(0, D, 17.25, 17.6, 0.55);
  slope(0, D, 17.05, 17.25, 0.3);
  for (let x = 0.7; x < D; x += 1.27) slope(x, x + 0.18, 16.1, 17.05, 0.35);
  // The two gables above the cornice.
  for (const [a, b, up] of [[4.0, 6.4, 1.0], [9.4, 11.7, 1.1]])
    wall.slab([[a, 17.55 * fall(a)], [b, 17.55 * fall(b)], [(a + b) / 2, 17.55 * fall((a + b) / 2) + up]], [0, 0.3]);
  // String courses and the pent roof at the corner.
  slope(0, D, 9.75, 9.95, 0.1);
  slope(0, D, 12.4, 12.6, 0.1);
  wall.run(PENT, [0, 1.7]);
  // The rear fire escape.
  const dark = { hidden: true, tint: 70 };
  const [a, b] = [12.9, 15.5];
  for (const y of [5.7, 8.0, 10.3]) {
    wall.box([a, b], [y - 0.1, y], [0, 0.8], dark);
    wall.box([a, b], [y + 0.85, y + 0.9], [0.77, 0.8], dark);
    for (const x of [a, b - 0.03]) wall.box([x, x + 0.03], [y + 0.85, y + 0.9], [0, 0.8], dark);
    for (let x = a; x < b; x += 0.2) wall.box([x, x + 0.02], [y, y + 0.9], [0.77, 0.79], dark);
  }
  for (const y of [5.7, 8.0])
    for (const z of [0.3, 0.7]) wall.slab([[14.6, y], [14.75, y], [13.75, y + 2.3], [13.6, y + 2.3]], [z, z + 0.04], dark);
  for (const x of [14.2, 14.65]) wall.box([x, x + 0.04], [3.4, 5.7], [0.78, 0.82], dark);
});

face(block([0, W], [0, 17.6]), 0, {}, openings);
body(h, W, 17.6, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
