/** Block 2033 lot 8: an ornate brick tenement over a stone base, fire escape and bracketed cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [302 + px / 1.943, 130 + py / 1.943];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02033_0008',
    start: [-28.4, 1.8, 18.2],
    pairs: [
      at(0, 0, 0, 362, 822),
      at(0, 15, 0, 362, 200),
      at(7.6, 15, 0, 503, 292),
      at(7.6, 0, 0, 505, 809),
    ],
    masks: [
      // Sky.
      [seen(150, -30), seen(520, -30), seen(520, 480), seen(400, 255), seen(250, 60)],
      // Fire escape.
      [seen(245, 360), seen(320, 335), seen(425, 420), seen(420, 560), seen(435, 650), seen(430, 780), seen(442, 890), seen(422, 1060), seen(340, 1075), seen(250, 1040), seen(240, 940), seen(280, 800), seen(245, 600)],
      // Areaway fence, the man and the board.
      [seen(-10, 1170), seen(345, 1150), seen(405, 1150), seen(520, 1185), seen(520, 1330), seen(-10, 1350)],
      [seen(40, 1370), seen(520, 1350), seen(520, 1470), seen(40, 1480)],
    ],
    levels: [11, 248],
  },
  {
    // The second photo: what the first does not see is taken from here.
    id: 'nynyma_rec0040_1_02033_0009',
    start: [-17.1, 2, 17.9],
    pairs: [
      at(0, 0, 0, 66.8, 809.5),
      at(0, 15, 0, 66.9, -77.8),
      at(7.6, 15, 0, 329.7, 98.1),
      at(7.6, 0, 0, 329.6, 785.1),
    ],
    masks: [
      [[100, -90], [1000, -90], [1000, 420], [330, 95]],
      [[188, 80], [345, 150], [350, 610], [190, 600]],
      [[0, 690], [340, 690], [340, 815], [0, 815]],
      [[330, 800], [590, 795], [590, 890], [330, 895]],
    ],
    levels: [0, 252],
  },
];

const W = 7.6;
const TOP = 15;
const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

const BLINDS = [0.4, 0.15, 0.6, 0, 0.3, 0.5, 0.2];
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
const BAYS: Spot[] = [[0.52, 1.45], [2.2, 3.08], [4.25, 5.1], [5.88, 6.72]];
const DX = [0.33, 0.18, 0.06, 0];
for (const [f, [foot, top]] of [[4.55, 6.3], [7.4, 9.1], [10.2, 11.9], [12.95, 14.6]].entries())
  for (const [a, b] of BAYS) win(a + DX[f], b + DX[f], foot, f === 2 ? top - 0.22 : top, top);
// Sills, and the courses that run through.
for (const [a, b] of BAYS) box([a - 0.05, b + 0.15], [10.02, 10.2], [0, 0.18]);
box([0, W], [12.3, 12.55], [0, 0.2]);
box([0, W], [3.95, 4.15], [0, 0.18]);
// The ground floor: windows and the doorway under its hood.
for (const [a, b] of [[1.0, 1.9], [3.35, 4.1], [4.25, 5.0]] as Spot[]) win(a, b, 1.85, 3.4, 3.4);
const way = block([6.1, 7.3], [1.2, 3.5]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6, { hidden: true, tint: 35 });
box([5.8, 7.6], [3.5, 3.8], [0, 0.35]);
const grey = { hidden: true, tint: 70 };
for (let i = 0; i < 6; i++) box([6.1, 7.3], [0, 1.2 - i * 0.2], [i * 0.27, (i + 1) * 0.27], grey);
// The areaway fence.
for (const y of [0.25, 1.75]) box([0, 6], [y, y + 0.05], [1.7, 1.75], grey);
for (let x = 0.02; x < 6; x += 0.14) box([x, x + 0.03], [0, 2.0], [1.71, 1.74], grey);

// The iron fire escape, over the two right bays.
const LEFT = 3.9;
const RIGHT = 7.3;
const OUT = 1;
const iron = { tint: 70, hidden: true };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.3, 7.15, 10.0, 12.75];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.08; z < OUT - 0.08; z += 0.13)
    bar([LEFT, z > 0.45 && floor > 0 ? RIGHT - 1.6 : RIGHT], [y - 0.03, y], [z, z + 0.05]);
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
  const from = 5.6;
  const to = 6.8;
  for (const z of [0.47, 0.92])
    slab([[to, low], [to - 0.14, low], [from - 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const s = low + ((y - low) * i) / 12;
    bar([x - 0.1, x + 0.08], [s - 0.03, s], [0.47, 0.95]);
  }
}
// The drop ladder.
for (const x of [6.5, 6.95]) bar([x, x + 0.04], [2.9, DECKS[0] + 0.9], [OUT, OUT + 0.04]);
for (let y = 3; y < DECKS[0]; y += 0.3) bar([6.5, 6.95], [y, y + 0.03], [OUT, OUT + 0.03]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice: crown, frieze, mouldings and brackets.
const C = 14.95;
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
