/** Block 2033 lot 9: a tenement with round-arched top floor, fire escape and bracketed cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [272 + px / 1.7921, 25 + py / 1.7921];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02033_0009',
    start: [-25.8, 1.5, 15.6],
    pairs: [
      at(0, 0, 0, 335, 782),
      at(0, 14.5, 0, 332, 95),
      at(7.6, 14.5, 0, 485, 212),
      at(7.6, 0, 0, 486, 769),
    ],
    masks: [
      // Sky.
      [seen(140, -30), seen(520, -30), seen(520, 460), seen(420, 340), seen(280, 150)],
      // Fire escape.
      [seen(170, 345), seen(250, 310), seen(365, 440), seen(362, 600), seen(380, 770), seen(382, 870), seen(376, 1075), seen(300, 1095), seen(150, 1100), seen(150, 900), seen(190, 700), seen(180, 520)],
      // Lamp post.
      [seen(358, 888), seen(415, 895), seen(440, 910), seen(440, 955), seen(415, 958), seen(395, 925), seen(388, 930), seen(395, 1360), seen(372, 1360), seen(374, 1000)],
      // The neighbour's stoop and man, the fences and board.
      [seen(-10, 990), seen(115, 990), seen(135, 1370), seen(-10, 1380)],
      [seen(-10, 1235), seen(500, 1215), seen(500, 1345), seen(-10, 1400)],
      [seen(105, 1400), seen(360, 1395), seen(360, 1510), seen(105, 1510)],
    ],
    levels: [13, 255],
  },
  {
    // The second photo: what the first does not see is taken from here.
    id: 'nynyma_rec0040_1_02033_0008',
    start: [-36.4, 1.1, 15.7],
    pairs: [
      at(0, 0, 0, 508.4, 805.1),
      at(0, 14.5, 0, 503.8, 288.5),
      at(7.6, 14.5, 0, 596.3, 358.6),
      at(7.6, 0, 0, 599.3, 799.1),
    ],
    masks: [
      [[340, 0], [1000, 0], [1000, 420], [600, 345], [503, 265], [420, 170]],
      [[505, 380], [590, 430], [592, 660], [508, 665]],
      [[325, 800], [590, 795], [590, 890], [325, 895]],
    ],
    levels: [19, 254],
  },
];

const W = 7.6;
const TOP = 14.5;
const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

const BLINDS = [0.1, 0.4, 0, 0.55, 0.25, 0, 0.35];
let n = 0;
const win = (x0: number, x1: number, foot: number, spring: number, top: number) => {
  const hole = spring < top ? arched(x0, x1, foot, spring, top) : block([x0, x1], [foot, top]);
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
const BAYS: Spot[] = [[0.4, 1.35], [2.07, 3.0], [4.1, 5.0], [5.85, 6.75]];
const DX = [0.42, 0.2, 0.1, 0];
for (const [f, [foot, top]] of [[4.2, 5.7], [6.85, 8.3], [9.5, 10.95], [12.0, 13.9]].entries())
  for (const [a, b] of BAYS) win(a + DX[f], b + DX[f], foot, f === 3 ? top - 0.45 : top, top);
// Sill courses.
box([0, W], [11.45, 11.7], [0, 0.16]);
box([0, W], [3.4, 3.6], [0, 0.14]);
// The ground floor: arched windows, the deep doorway and its hood.
for (const [a, b] of [[1.28, 2.45], [5.8, 7.0]] as Spot[]) win(a, b, 1.4, 2.9 - (b - a) / 2, 2.9);
const way = block([3.55, 5.2], [1.05, 3.0]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6, { hidden: true, tint: 35 });
box([3.25, 5.5], [3.0, 3.35], [0, 0.35]);
for (const x of [3.37, 5.38])
  run([[0, 2.2], [0.1, 2.3], [0.16, 2.7], [0.32, 2.9], [0.32, 3.0], [0, 3.0]], [x - 0.13, x + 0.13]);
// The low stoop with its iron rails, and the area fences.
const grey = { hidden: true, tint: 75 };
for (let i = 0; i < 6; i++) box([3.55, 5.2], [0, 1.05 - i * 0.17], [i * 0.27, (i + 1) * 0.27], grey);
for (const x of [3.55, 5.2]) {
  run([[0, 1.95], [0, 2.01], [1.65, 1.01], [1.65, 0.95]], [x - 0.03, x + 0.03], grey);
  for (let z = 0.15; z < 1.65; z += 0.18)
    box([x - 0.012, x + 0.012], [Math.max(0, 1.0 - z * 0.6), 1.95 - z * 0.6], [z, z + 0.024], grey);
}
for (const [a, b] of [[0.05, 3.4], [5.35, W - 0.05]] as Spot[]) {
  box([a, b], [0.95, 1.0], [1.6, 1.65], grey);
  for (let x = a; x < b; x += 0.14) box([x, x + 0.03], [0, 1.1], [1.61, 1.64], grey);
}

// The iron fire escape.
const LEFT = 2.0;
const RIGHT = 5.35;
const OUT = 1;
const iron = { tint: 70, hidden: true };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.0, 6.65, 9.35, 11.85];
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
  const from = 3.7;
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
const C = 14.2;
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
