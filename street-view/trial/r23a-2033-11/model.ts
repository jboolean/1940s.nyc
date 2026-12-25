/** Block 2033 lot 11: a six-storey tenement with front fire escape and bracketed cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [371 + px / 1.8094, 8 + py / 1.8094];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02033_0010',
    start: [36.6, 2.1, 18.1],
    pairs: [
      at(0, 0, 0, 432, 742),
      at(0, 17.5, 0, 431, 180),
      at(7.6, 17.5, 0, 557, 78),
      at(7.6, 0, 0, 564, 757),
    ],
    masks: [
      // Sky.
      [seen(0, -20), seen(480, -20), seen(480, 10), seen(335, 32), seen(292, 22), seen(60, 250), seen(66, 300), seen(0, 300)],
      // Fire escape.
      [seen(185, 286), seen(258, 290), seen(256, 380), seen(232, 420), seen(262, 500), seen(265, 690), seen(266, 880), seen(272, 1060), seen(268, 1140), seen(225, 1175), seen(135, 1125), seen(125, 930), seen(122, 730), seen(125, 550), seen(118, 390)],
      // Cars, van and board.
      [seen(135, 1335), seen(180, 1300), seen(230, 1290), seen(250, 1225), seen(340, 1210), seen(470, 1215), seen(470, 1510), seen(135, 1510)],
      [seen(-10, 1250), seen(95, 1260), seen(100, 1400), seen(220, 1430), seen(220, 1510), seen(-10, 1510)],
    ],
    levels: [28, 244],
  },
];

const W = 7.6;
const TOP = 17.5;
const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

const BLINDS = [0.5, 0.2, 0.7, 0.45, 0, 0.6, 0.3];
let n = 0;
const win = (x0: number, x1: number, foot: number, top: number) => {
  const hole = block([x0, x1], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  sash([x0, x1], [foot, top], -0.22, {
    glass: 45 + ((n * 17) % 30),
    wood: 165,
    blind: 185 - ((n * 23) % 40),
    shade: BLINDS[n % BLINDS.length],
  });
  n++;
};
const BAYS = [1.32, 2.95, 4.57, 6.32];
const DY = [-0.3, -0.2, -0.1, 0];
for (const [foot, top] of [[3.9, 5.5], [6.7, 8.4], [9.55, 11.25], [12.4, 14.1], [15.25, 16.95]])
  for (const [i, x] of BAYS.entries()) win(x - 0.42, x + 0.42, foot + DY[i], top + DY[i]);
// The string course under the top floor, and the one over the shop.
box([0, W], [14.75, 15.0], [0, 0.18]);
box([0, W], [3.3, 3.55], [0, 0.18]);
// The awning board and the two signs, wearing the photo.
box([0.2, 7.5], [2.55, 2.75], [0, 0.45]);
box([1.3, 2.8], [2.65, 3.55], [0.3, 0.38]);
box([5.5, 7.55], [2.8, 3.5], [0.3, 0.38]);

// The iron fire escape.
const LEFT = 2.0;
const RIGHT = 5.4;
const OUT = 1;
const iron = { tint: 70, hidden: true };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.75, 6.55, 9.4, 12.25, 15.1];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.08; z < OUT - 0.08; z += 0.13)
    bar([z > 0.45 && floor > 0 ? LEFT + 1.6 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  for (const up of [0.45, 0.9]) {
    bar([LEFT, RIGHT], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 20; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 20;
    bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.022, OUT - 0.004]);
  }
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.018], [y, y + 0.9], [z, z + 0.018]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 3.6;
  const to = 2.5;
  for (const z of [0.47, 0.92])
    slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const s = low + ((y - low) * i) / 12;
    bar([x - 0.08, x + 0.1], [s - 0.03, s], [0.47, 0.95]);
  }
}
// The drop ladder.
for (const x of [2.5, 2.95]) bar([x, x + 0.04], [2.9, DECKS[0] + 0.9], [OUT, OUT + 0.04]);
for (let y = 3; y < DECKS[0]; y += 0.3) bar([2.5, 2.95], [y, y + 0.03], [OUT, OUT + 0.03]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice: crown, frieze, mouldings and brackets.
const C = 17.3;
run([[0, C + 0.75], [0.62, C + 0.78], [0.66, C + 0.95], [0.8, C + 1.1], [0, C + 1.15]], [0, W]);
box([0, W], [C, C + 0.14], [0, 0.14]);
box([0, W], [C + 0.14, C + 0.75], [0, 0.08]);
box([0, W], [C + 0.6, C + 0.75], [0, 0.3]);
for (let i = 0; i < 13; i++) {
  const x = 0.55 + (i * (W - 1.1)) / 12;
  run([[0.08, C + 0.12], [0.2, C + 0.16], [0.26, C + 0.4], [0.58, C + 0.6], [0.6, C + 0.76], [0.08, C + 0.76]], [x - 0.11, x + 0.11]);
}
for (const x of [0.14, W - 0.14])
  run([[0, C - 0.4], [0.16, C - 0.3], [0.24, C + 0.2], [0.68, C + 0.6], [0.7, C + 0.76], [0, C + 0.76]], [x - 0.14, x + 0.14]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
