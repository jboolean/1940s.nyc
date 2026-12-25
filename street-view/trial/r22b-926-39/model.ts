/** Tall brick tenement: front fire escapes, hooded windows, bracketed cornice, awninged shop. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [427 + px / 1.6094, 0 + py / 1.6094];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00926_0039',
    start: [0.2, 3.1, 0.6],
    pairs: [at(0, 0, 0, 490, 852), at(0, 20.5, 0, 487, 22), at(7.6, 20.5, 0, 690, 369), at(7.6, 0, 0, 678, 843)],
    masks: [
      // Sky.
      poly([[234, 0], [519, 0], [519, 1150], [416, 1150], [410, 700], [432, 575], [232, 30]]),
      // The two fire escapes and the pole.
      poly([[190, 230], [272, 230], [308, 760], [315, 1130], [262, 1150], [225, 1100], [195, 900], [192, 500]]),
      poly([[306, 470], [370, 480], [395, 1175], [345, 1175], [318, 1000], [308, 700]]),
      // Awning, ash cans, people, car and the board's post.
      poly([[195, 1160], [345, 1205], [345, 1275], [300, 1270], [195, 1175]]),
      poly([[95, 1335], [370, 1335], [440, 1310], [455, 1160], [519, 1150], [519, 1500], [95, 1500]]),
    ],
    levels: [28, 244],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const W = 7.6;
const TOP = 20.5;
// What sticks out is seen too aslant to wear the photo: plain greys.
const trim = { hidden: true, tint: 112 };
const dark = { hidden: true, tint: 78 };

const COLS = [0.5, 1.35, 2.8, 4.8, 6.25, 7.1];
const FEET = [5.5, 8.85, 12.15, 15.45, 18.3];
const BLINDS: [number, number, number][] = [[0.45, 145, 50], [0.3, 120, 42], [0.55, 160, 55], [0.2, 100, 38], [0.4, 135, 60], [0.35, 170, 48], [0.5, 110, 45]];
let n = 0;
for (const foot of FEET)
  for (const c of COLS) {
    const [a, b]: Spot = [c - 0.3, c + 0.3];
    const top = foot + (foot > 18 ? 1.6 : 1.95);
    const hole = block([a, b], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    const [shade, blind, glass] = BLINDS[(n += 3) % BLINDS.length];
    sash([a, b], [foot, top], -0.2, { shade, blind, glass, wood: 90 });
    // Carved hood with a keystone on two consoles, and the sill.
    run([[0, top + 0.05], [0.12, top + 0.1], [0.2, top + 0.26], [0.2, top + 0.32], [0, top + 0.34]], [a - 0.12, b + 0.12], trim);
    box([c - 0.07, c + 0.07], [top + 0.02, top + 0.38], [0, 0.22], trim);
    for (const x of [a - 0.11, b + 0.02]) run([[0, top - 0.22], [0.06, top - 0.18], [0.15, top + 0.1], [0, top + 0.1]], [x, x + 0.09], trim);
    box([a - 0.08, b + 0.08], [foot - 0.16, foot], [0, 0.13], trim);
  }

// The two iron fire escapes.
const iron = { hidden: true, tint: 50 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.85;
const FLOORS = [5.4, 8.75, 12.05, 15.35];
for (const [L, R] of [[1.0, 3.2], [4.4, 6.6]]) {
  for (const y of FLOORS) {
    for (let z = 0.08; z < OUT; z += 0.13) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
    bar([L, R], [y - 0.12, y - 0.07], [OUT - 0.04, OUT]);
    for (const up of [-0.02, 0.45, 0.9]) {
      bar([L, R], [y + up, y + up + 0.04], [OUT - 0.03, OUT]);
      for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.04], [0, OUT]);
    }
    for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.02, OUT - 0.005]);
    for (const x of [L, R - 0.03]) run([[0, y - 0.75], [0.05, y - 0.75], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1]], [x, x + 0.035], iron);
  }
  // Ladders from balcony to balcony.
  for (let i = 0; i + 1 < FLOORS.length; i++) {
    const [y0, y1] = [FLOORS[i], FLOORS[i + 1]];
    const [x0, x1] = [L + 0.35, R - 0.35];
    for (const z of [0.3, 0.65]) h.slab([[x1 - 0.06, y0], [x1, y0], [x0 + 0.06, y1], [x0, y1]], [z, z + 0.04], iron);
    for (let k = 1; k < 11; k++) {
      const x = x1 - 0.03 - ((x1 - x0 - 0.06) * k) / 11;
      const y = y0 + ((y1 - y0) * k) / 11;
      bar([x - 0.09, x + 0.09], [y, y + 0.025], [0.3, 0.69]);
    }
  }
}

// The shopfront, its cornice and the awning.
const shop = block([0.35, 7.25], [0.7, 3.8]);
openings.push(shop);
reveal(shop, [-0.3, 0]);
face(shop, -0.3);
for (const x of [0, 2.0, 4.6, 7.35]) box([x, x + 0.25], [0, 3.8], [0, 0.14], dark);
box([0, W], [0, 0.7], [0, 0.1], dark);
box([0, W], [3.8, 4.25], [0, 0.14], dark);
run([[0, 4.25], [0.25, 4.3], [0.45, 4.6], [0.45, 4.75], [0, 4.8]], [0, W], trim);
for (const x of [0.05, 7.3]) run([[0, 3.4], [0.15, 3.5], [0.4, 4.3], [0, 4.3]], [x, x + 0.25], trim);
const cloth = { hidden: true, tint: 75 };
run([[0.05, 3.95], [0.05, 4.0], [1.0, 3.35], [1.0, 3.3]], [1.6, 4.9], cloth);
box([1.6, 4.9], [3.12, 3.33], [0.98, 1.02], cloth);

// The iron rail before the cellar.
for (let x = 0.1; x < 4; x += 0.65) box([x, x + 0.04], [0, 1.05], [1.3, 1.34], iron);
for (const y of [0.6, 1.02]) box([0.1, 4], [y, y + 0.035], [1.3, 1.34], iron);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
const C = 20.3;
box([0, W], [C - 0.12, C], [0, 0.11], trim);
box([0, W], [C, C + 0.45], [0, 0.08], dark);
run([[0, C + 0.7], [0.55, C + 0.72], [0.6, C + 0.87], [0.75, C + 1.0], [0.75, C + 1.1], [0, C + 1.15]], [0, W], trim);
box([0, W], [C + 0.45, C + 0.7], [0, 0.17], dark);
for (let i = 0; i < 11; i++) {
  const x = 0.14 + (i * (W - 0.28)) / 10;
  run([[0.05, C], [0.17, C + 0.05], [0.25, C + 0.42], [0.55, C + 0.55], [0.57, C + 0.72], [0.05, C + 0.72]], [x - 0.1, x + 0.1], trim);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
