/** 287: light masonry tenement with arched top and ground floors and a fire escape. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [272 + px / 1.7921, 25 + py / 1.7921];

const W = 7.6;
const TOP = 14.5;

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
      // The sky.
      [[272, 25], [545, 25], [545, 250], [485, 190], [332, 70], [272, 60]],
      // The lamp post.
      [[470, 515], [520, 515], [520, 560], [497, 570], [497, 785], [475, 785], [480, 570]],
    ],
    levels: [13, 255],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_02033_0008',
    start: [-36.4, 1.1, 15.7],
    pairs: [
      at(0, 0, 0, 508.4, 805.1),
      at(0, 14.5, 0, 503.8, 288.5),
      at(7.6, 14.5, 0, 596.3, 358.6),
      at(7.6, 0, 0, 599.3, 799.1),
    ],
    masks: [
      // The sky.
      [[440, 0], [700, 0], [700, 380], [600, 330], [500, 240], [440, 230]],
      // The lamp post.
      [[610, 600], [660, 600], [660, 650], [640, 660], [640, 810], [622, 810], [622, 650]],
    ],
    levels: [19, 254],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash, band, slab } = h;

const iron = { tint: 55 };
const BAYS = [0.9, 2.6, 4.65, 6.42];
const HALF = 0.46;

// Three floors of square heads.
const FLOORS: Spot[] = [[4.25, 5.7], [6.88, 8.3], [9.55, 11.02]];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = block([x - HALF, x + HALF], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.22, { glass: 42 + ((i + f * 2) % 3) * 12, wood: 105, blind: 145 + ((i + f) % 4) * 22, shade: [0.4, 0.15, 0.25, 0.5][(i * 3 + f) % 4] });
    box([x - 0.62, x + 0.62], [top + 0.16, top + 0.3], [0, 0.12]);
  });
  // The arched top floor.
  const arch = arched(x - HALF, x + HALF, 12.0, 13.38, 13.83);
  openings.push(arch);
  reveal(arch, [-0.22, 0]);
  sash([x - HALF, x + HALF], [12.0, 13.33], -0.22, { glass: 48, wood: 120, blind: 175, shade: [0.2, 0.35, 0.15, 0.4][i] });
  face(arched(x - HALF, x + HALF, 13.33, 13.38, 13.83), -0.2, {});
  band([x - 0.68, x + 0.68], 13.38, 14.05, 0.17, [0, 0.09]);
});
box([0, W], [11.75, 12.0], [0, 0.18]);
box([0, W], [9.3, 9.5], [0, 0.12]);
box([0, W], [3.55, 3.7], [0, 0.1]);

// Ground floor: an arched window either side of the door.
for (const x of [1.82, 6.4]) {
  const arch = arched(x - 0.6, x + 0.6, 1.35, 2.4, 3.0);
  openings.push(arch);
  reveal(arch, [-0.25, 0]);
  face(arch, -0.25, {});
  band([x - 0.88, x + 0.88], 2.4, 3.27, 0.25, [0, 0.07]);
}
const door = block([3.5, 5.15], [0.8, 3.0]);
openings.push(door);
reveal(door, [-0.7, 0]);
face(door, -0.7, { hidden: true, tint: 35 });
for (const x of [3.28, 5.37]) {
  box([x - 0.18, x + 0.18], [0.8, 2.55], [0, 0.18]);
  run([[0, 2.5], [0.2, 2.6], [0.45, 3.0], [0.45, 3.2], [0, 3.2]], [x - 0.17, x + 0.17]);
}
box([3.05, 5.6], [3.2, 3.5], [0, 0.45]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 15.25], [0.65, 15.3], [0.7, 15.55], [0.9, 15.7], [0.9, 15.85], [0, 15.9]], [0, W]);
box([0, W], [14.35, 14.55], [0, 0.14]);
box([0, W], [14.55, 15.25], [0, 0.08]);
box([0, W], [15.05, 15.25], [0, 0.3]);
for (let i = 0; i < 14; i++) {
  const x = 0.35 + (i * (W - 0.7)) / 13;
  run([[0.08, 14.65], [0.24, 14.7], [0.3, 14.9], [0.6, 15.1], [0.62, 15.27], [0.08, 15.27]], [x - 0.09, x + 0.09]);
}
for (const x of [0.13, W - 0.13])
  run([[0, 13.7], [0.14, 13.75], [0.22, 14.4], [0.62, 14.9], [0.66, 15.27], [0, 15.27]], [x - 0.13, x + 0.13]);

// Fire escape.
const LEFT = 1.75;
const RIGHT = 5.6;
const OUT = 1.1;
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.9, 6.55, 9.2, 11.75];
DECKS.forEach((y, floor) => {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.12)
    bar([LEFT, z > 0.45 && floor > 0 ? 3.6 : RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.93], [0, OUT]);
  for (let x = LEFT; x < RIGHT; x += 0.175) bar([x, x + 0.016], [y, y + 0.9], [OUT - 0.025, OUT - 0.009]);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.016], [y, y + 0.9], [z, z + 0.016]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) return;
  const low = DECKS[floor - 1];
  const from = 4.3;
  const to = 2.8;
  for (const z of [0.5, 0.98])
    slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 11; i++) {
    const x = to + ((from - to) * i) / 11;
    const step = low + ((y - low) * i) / 11;
    bar([x - 0.04, x + 0.16], [step - 0.03, step], [0.5, 1]);
  }
});

// Stoop with iron rails, and the areaway fence.
box([3.5, 5.2], [0, 0.8], [0, 0.5], { tint: 80, hidden: true });
for (let i = 1; i < 5; i++)
  box([3.5, 5.2], [0, 0.8 - i * 0.16], [0.5 + (i - 1) * 0.28, 0.5 + i * 0.28], { tint: 80, hidden: true });
for (const x of [3.5, 5.2]) {
  run([[0.45, 1.68], [0.5, 1.75], [1.65, 1.05], [1.65, 0.98]], [x - 0.03, x + 0.03], iron);
  for (let z = 0.1; z < 1.6; z += 0.17)
    box([x - 0.012, x + 0.012], [0, z < 0.5 ? 1.7 : 1.72 - (z - 0.5) * 0.61], [z, z + 0.02], iron);
}
for (const [a, b] of [[0.1, 3.4], [5.35, 7.5]]) {
  box([a, b], [0.95, 1.0], [1.55, 1.6], iron);
  for (let x = a; x < b; x += 0.14) box([x, x + 0.025], [0, 1.05], [1.56, 1.59], iron);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
