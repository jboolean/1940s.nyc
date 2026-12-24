/**
 * Block 1964 lot 60: a brick tenement of five floors over a banded stone
 * ground floor, with a columned door, a fire escape and a bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [345 + px / 1.5464, 225 + py / 1.5464];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01964_0060',
    start: [-15.2, 1.7, 15.7],
    pairs: [
      at(0, 0, 0, 405, 1115),
      at(0, 16.9, 0, 413, 295),
      at(7.6, 16.9, 0, 618, 428),
      at(7.6, 0, 0, 644, 1090),
    ],
    masks: [
      // The person on the sidewalk.
      [seen(140, 1285), seen(190, 1280), seen(208, 1330), seen(195, 1365), seen(180, 1400), seen(135, 1400), seen(150, 1350), seen(125, 1320)],
      // The board.
      [seen(192, 1400), seen(555, 1395), seen(555, 1495), seen(192, 1495)],
      // The sky.
      [seen(-20, -40), seen(92, 8), seen(452, 243), seen(448, 252), seen(560, 250), seen(560, -60), seen(-20, -60)],
      // The iron fences, modelled.
      [seen(-10, 1298), seen(315, 1294), seen(318, 1385), seen(-10, 1400)],
      [seen(430, 1275), seen(545, 1272), seen(545, 1340), seen(430, 1340)],
      // The taller neighbour.
      [seen(452, 245), seen(560, 245), seen(560, 1270), seen(468, 1270), seen(456, 900), seen(440, 320)],
      // The fire escape: balconies and stairs, modelled.
      [seen(204, 305), seen(395, 385), seen(395, 450), seen(204, 385)],
      [seen(204, 510), seen(410, 570), seen(410, 635), seen(204, 580)],
      [seen(204, 718), seen(420, 765), seen(420, 825), seen(204, 785)],
      [seen(212, 935), seen(428, 965), seen(428, 1030), seen(212, 1010)],
      [seen(340, 420), seen(365, 430), seen(285, 590), seen(255, 580)],
      [seen(345, 615), seen(372, 620), seen(295, 780), seen(265, 775)],
      [seen(350, 810), seen(380, 815), seen(310, 990), seen(280, 985)],
    ],
    levels: [14, 218],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window } = h;

const W = 7.6;
const TOP = 16.9;

// Upper floors: feet and heads; the four windows of each.
const sashes = (x0: number, x1: number, foot: number, top: number) => {
  const c = (x0 + x1) / 2;
  const half = (x1 - x0) / 2;
  window(c, half, 0.08, [foot, top, top], -0.22, 100);
  const middle = (foot + top) / 2;
  box([x0 + 0.06, x1 - 0.06], [middle - 0.04, middle + 0.04], [-0.22, -0.16]);
};

const BAYS: Spot[] = [
  [0.52, 1.48],
  [2.32, 3.28],
  [4.06, 5.02],
  [5.92, 6.92],
];
// [foot, top]
for (const [foot, top] of [
  [7.95, 9.5],
  [10.75, 12.55],
  [13.85, 15.65],
] as Spot[]) {
  for (const [x0, x1] of BAYS) {
    sashes(x0, x1, foot, top);
    const c = (x0 + x1) / 2;
    box([x0 - 0.06, x1 + 0.06], [foot - 0.12, foot], [0, 0.1]);
    // Stone lintel with its keystone.
    box([c - 0.56, c + 0.56], [top, top + 0.25], [0, 0.07]);
    slab([[c - 0.15, top], [c + 0.15, top], [c + 0.23, top + 0.55], [c - 0.23, top + 0.55]], [0, 0.14]);
    box([c - 0.27, c + 0.27], [top + 0.55, top + 0.63], [0, 0.17]);
  }
}
// The second floor: moulded frames, pediments over the middle two.
const SECOND: Spot[] = [
  [0.55, 1.5],
  [2.42, 3.38],
  [4.18, 5.05],
  [6.05, 7.02],
];
for (const [i, [x0, x1]] of SECOND.entries()) {
  sashes(x0, x1, 4.6, 6.55);
  for (const x of [x0 - 0.17, x1 + 0.04]) box([x, x + 0.13], [4.6, 6.7], [0, 0.08]);
  box([x0 - 0.17, x1 + 0.17], [6.55, 6.82], [0, 0.07]);
  if (i === 1 || i === 2) {
    slab([[x0 - 0.3, 6.95], [x1 + 0.3, 6.95], [(x0 + x1) / 2, 7.45]], [0, 0.14]);
    box([x0 - 0.3, x1 + 0.3], [6.85, 6.97], [0, 0.2]);
  } else box([x0 - 0.27, x1 + 0.27], [6.95, 7.12], [0, 0.2]);
}
// Courses.
box([0, W], [7.7, 7.85], [0, 0.1]);
box([0, W], [13.55, 13.82], [0, 0.14]);
box([0, W + 0.1], [4.2, 4.55], [0, 0.18]);
// Quoins at both ends.
for (let y = 7.9; y < 16.3; y += 0.45)
  for (const [a, b] of [[0, 0.3], [W - 0.3, W]]) {
    if (y > 13.3 && y < 13.8) continue;
    box([a, b], [y, y + 0.36], [0, 0.04]);
  }

// Ground floor: banded stone.
for (const x of [[0.55, 1.82], [5.73, 6.98]] as Spot[]) {
  sashes(x[0], x[1], 1.4, 3.35);
  box([x[0] - 0.08, x[1] + 0.08], [1.22, 1.4], [0, 0.12]);
}
box([0, W], [1.05, 1.22], [0, 0.1]);

const LANDING = 0.65;
const way = block([3.12, 4.42], [LANDING, 3.35]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7, { tint: 40 });
// Columns with bases and capitals, and the entablature.
for (const x of [2.93, 4.97]) {
  box([x - 0.25, x + 0.25], [LANDING, 1.4], [0, 0.45]);
  run([[0.12, 1.4], [0.42, 1.4], [0.38, 3.2], [0.16, 3.2]], [x - 0.13, x + 0.13]);
  box([x - 0.22, x + 0.22], [3.2, 3.45], [0, 0.48]);
}
box([2.68, 5.22], [3.45, 3.95], [0, 0.35]);
box([2.55, 5.35], [3.95, 4.2], [0, 0.55]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 17.75], [0.6, 17.8], [0.65, 17.92], [0.8, 17.98], [0.82, 18.12], [0, 18.16]], [0, W]);
box([0, W], [16.45, 16.6], [0, 0.14]);
box([0, W], [16.6, 17.75], [0, 0.08]);
box([0, W], [17.5, 17.75], [0, 0.28]);
for (let i = 0; i < 10; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 9;
  const end = i === 0 || i === 9;
  run([[0.08, end ? 16.6 : 17.1], [0.2, end ? 16.7 : 17.15], [0.52, 17.5], [0.56, 17.77], [0.08, 17.77]], [x - (end ? 0.17 : 0.09), x + (end ? 0.17 : 0.09)]);
}

// The fire escape over the two middle bays.
const LEFT = 2.0;
const RIGHT = 6.0;
const OUT = 0.95;
const iron = { hidden: true, tint: 62 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.75, 7.85, 10.7, 13.8];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.08, y], [OUT - 0.04, OUT]);
  for (const x of [LEFT, RIGHT - 0.04]) bar([x, x + 0.04], [y - 0.08, y], [0, OUT]);
  for (let z = 0.14; z < OUT - 0.08; z += 0.13)
    bar([LEFT, floor > 0 && z > 0.4 ? 4.2 : RIGHT], [y - 0.025, y], [z, z + 0.04]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT - 0.02, OUT + 0.1]);
  for (const x of [LEFT, RIGHT - 0.025]) bar([x, x + 0.025], [y + 0.9, y + 0.93], [0, OUT + 0.1]);
  // Bellied bars.
  for (let x = LEFT; x < RIGHT; x += 0.19)
    run([[OUT - 0.02, y], [OUT, y], [OUT + 0.16, y + 0.25], [OUT + 0.02, y + 0.6], [OUT + 0.06, y + 0.92], [OUT + 0.04, y + 0.92], [OUT, y + 0.6], [OUT + 0.14, y + 0.25]], [x, x + 0.018], iron);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.22) bar([x, x + 0.018], [y, y + 0.9], [z, z + 0.018]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.65], [0.05, y - 0.65], [OUT - 0.1, y - 0.08], [OUT - 0.2, y - 0.08], [0, y - 0.59]], [x, x + 0.035], iron);
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 5.4;
  const to = 3.6;
  for (const z of [0.45, 0.85])
    slab([[to, low], [to + 0.12, low], [from + 0.12, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.02, x + 0.16], [step - 0.03, step], [0.45, 0.88]);
  }
}
// The drop ladder.
for (const x of [5.15, 5.6]) bar([x, x + 0.03], [3.3, 5.7], [OUT + 0.02, OUT + 0.05]);
for (let y = 3.4; y < 4.8; y += 0.28) bar([5.15, 5.63], [y, y + 0.025], [OUT + 0.02, OUT + 0.05]);

// The stoop: three steps between low stone cheeks.
const STONE = { hidden: true, tint: 115 };
box([3.0, 4.9], [0, LANDING], [0, 0.5], STONE);
for (let i = 1; i < 4; i++)
  box([3.0, 4.9], [0, LANDING - i * 0.16], [0.5 + (i - 1) * 0.3, 0.5 + i * 0.3], { hidden: true, tint: 105 });
for (const x of [2.75, 5.15]) {
  box([x - 0.25, x + 0.25], [0, 0.75], [0, 1.0], { hidden: true, tint: 135 });
  box([x - 0.25, x + 0.25], [0, 0.55], [1.0, 1.55], { hidden: true, tint: 135 });
}

// Iron fences round the areaway.
const rail = { hidden: true, tint: 55 };
for (const [a, b] of [[0, 2.5], [5.4, W]]) {
  box([a, b], [0, 0.12], [1.4, 1.55], STONE);
  box([a, b], [0.82, 0.86], [1.46, 1.5], rail);
  box([a, b], [0.24, 0.27], [1.46, 1.5], rail);
  for (let x = a + 0.05; x < b; x += 0.14) box([x, x + 0.025], [0.12, 0.84], [1.47, 1.49], rail);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
