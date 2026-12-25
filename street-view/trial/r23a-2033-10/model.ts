/** Block 2033 lot 10: a tenement with round-arched top floor, fire escape and bracketed cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [425 + px / 2.1216, 142 + py / 2.1216];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02033_0009',
    start: [-36.2, 1.8, 16.8],
    pairs: [
      at(0, 0, 0, 486, 769),
      at(0, 14.8, 0, 485, 212),
      at(7.6, 14.8, 0, 587, 283),
      at(7.6, 0, 0, 589, 761),
    ],
    masks: [
      // Sky.
      [seen(100, -30), seen(520, -30), seen(520, 340), seen(372, 238), seen(200, 70)],
      // Fire escape.
      [seen(185, 400), seen(255, 345), seen(345, 440), seen(345, 640), seen(352, 790), seen(357, 1035), seen(322, 1040), seen(318, 1080), seen(200, 1100), seen(165, 1080), seen(185, 900), seen(150, 750), seen(150, 580)],
      // Lamp post.
      [seen(95, 830), seen(140, 820), seen(175, 808), seen(195, 865), seen(188, 888), seen(160, 882), seen(150, 845), seen(130, 850), seen(138, 1150), seen(150, 1360), seen(108, 1360), seen(112, 1150)],
      // Fences, stoops and board.
      [seen(-10, 1230), seen(480, 1215), seen(480, 1345), seen(-10, 1390)],
      [seen(-10, 1390), seen(350, 1395), seen(355, 1510), seen(-10, 1510)],
    ],
    levels: [19, 255],
  },
];

const W = 7.6;
const TOP = 14.8;
const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

const BLINDS = [0.3, 0, 0.5, 0.2, 0.6, 0.1, 0.4];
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
const BAYS: Spot[] = [[0.38, 1.3], [2.1, 3.0], [4.0, 4.9], [5.8, 6.72]];
const DX = [0.42, 0.2, 0.1, 0];
for (const [f, [foot, top]] of [[4.25, 5.75], [6.9, 8.4], [9.65, 11.1], [12.2, 14.1]].entries())
  for (const [a, b] of BAYS) win(a + DX[f], b + DX[f], foot, f === 3 ? top - 0.45 : top, top);
// Sill courses.
box([0, W], [11.6, 11.85], [0, 0.16]);
box([0, W], [3.45, 3.65], [0, 0.14]);
// The ground floor: arched windows, the deep doorway and its hood.
for (const [a, b] of [[1.45, 2.5], [6.1, 7.15]] as Spot[]) win(a, b, 1.4, 2.95 - (b - a) / 2, 2.95);
const way = block([3.65, 5.3], [1.1, 3.0]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6, { hidden: true, tint: 35 });
box([3.35, 5.6], [3.0, 3.35], [0, 0.35]);
for (const x of [3.47, 5.48])
  run([[0, 2.2], [0.1, 2.3], [0.16, 2.7], [0.32, 2.9], [0.32, 3.0], [0, 3.0]], [x - 0.13, x + 0.13]);
// The low stoop with its iron rails, and the area fences.
const grey = { hidden: true, tint: 75 };
for (let i = 0; i < 6; i++) box([3.65, 5.3], [0, 1.1 - i * 0.18], [i * 0.27, (i + 1) * 0.27], grey);
for (const x of [3.65, 5.3]) {
  run([[0, 2.0], [0, 2.06], [1.65, 1.06], [1.65, 1.0]], [x - 0.03, x + 0.03], grey);
  for (let z = 0.15; z < 1.65; z += 0.18)
    box([x - 0.012, x + 0.012], [Math.max(0, 1.05 - z * 0.6), 2.0 - z * 0.6], [z, z + 0.024], grey);
}
for (const [a, b] of [[0.05, 3.5], [5.45, W - 0.05]] as Spot[]) {
  box([a, b], [0.95, 1.0], [1.6, 1.65], grey);
  for (let x = a; x < b; x += 0.14) box([x, x + 0.03], [0, 1.1], [1.61, 1.64], grey);
}

// The iron fire escape.
const LEFT = 2.0;
const RIGHT = 5.35;
const OUT = 1;
const iron = { tint: 70, hidden: true };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.05, 6.75, 9.55, 12.1];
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
const C = 14.5;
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
