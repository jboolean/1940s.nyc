/** 285: light masonry tenement with round-arched top windows and a fire escape. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [425 + px / 2.1216, 142 + py / 2.1216];

const W = 7.6;
const TOP = 14.8;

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
      // The sky.
      [[425, 142], [660, 142], [660, 300], [590, 265], [484, 190], [425, 190]],
      // The lamp post.
      [seen(90, 800), seen(200, 800), seen(200, 890), seen(140, 900), seen(140, 1360), seen(105, 1360), seen(105, 900)],
    ],
    levels: [19, 255],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash, band, slab } = h;

const iron = { tint: 55 };
const BAYS = [0.9, 2.63, 4.68, 6.47];
const HALF = 0.45;

// Three floors of square heads, and the ground floor below.
const FLOORS: Spot[] = [[4.3, 5.75], [6.95, 8.4], [9.62, 11.05]];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = block([x - HALF, x + HALF], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.22, { glass: 45 + ((i + f) % 3) * 10, wood: 110, blind: 150 + ((i * 2 + f) % 4) * 20, shade: [0.2, 0.45, 0.35, 0.1][(i + f * 3) % 4] });
    box([x - 0.62, x + 0.62], [top + 0.16, top + 0.3], [0, 0.12]);
  });
  // The arched top floor.
  const arch = arched(x - HALF, x + HALF, 12.22, 13.55, 14.0);
  openings.push(arch);
  reveal(arch, [-0.22, 0]);
  sash([x - HALF, x + HALF], [12.22, 13.5], -0.22, { glass: 50, wood: 120, blind: 170, shade: [0.3, 0.15, 0.4, 0.55][i] });
  face(arched(x - HALF, x + HALF, 13.5, 13.55, 14.0), -0.2, {});
  band([x - 0.68, x + 0.68], 13.55, 14.22, 0.17, [0, 0.09]);
});
// Sill courses.
box([0, W], [12.0, 12.22], [0, 0.18]);
box([0, W], [9.4, 9.6], [0, 0.12]);
box([0, W], [3.6, 3.75], [0, 0.1]);

// Ground floor: an arched window either side of the door.
for (const x of [1.9, 6.45]) {
  const arch = arched(x - 0.58, x + 0.58, 1.35, 2.4, 3.0);
  openings.push(arch);
  reveal(arch, [-0.25, 0]);
  face(arch, -0.25, {});
  band([x - 0.85, x + 0.85], 2.4, 3.27, 0.25, [0, 0.07]);
}
const door = block([3.65, 5.25], [0.8, 3.05]);
openings.push(door);
reveal(door, [-0.7, 0]);
face(door, -0.7, { hidden: true, tint: 35 });
for (const x of [3.42, 5.48]) {
  box([x - 0.18, x + 0.18], [0.8, 2.6], [0, 0.18]);
  run([[0, 2.55], [0.2, 2.65], [0.45, 3.05], [0.45, 3.25], [0, 3.25]], [x - 0.17, x + 0.17]);
}
box([3.2, 5.7], [3.25, 3.55], [0, 0.45]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 15.55], [0.65, 15.6], [0.7, 15.85], [0.9, 16], [0.9, 16.15], [0, 16.2]], [0, W]);
box([0, W], [14.65, 14.85], [0, 0.14]);
box([0, W], [14.85, 15.55], [0, 0.08]);
box([0, W], [15.35, 15.55], [0, 0.3]);
for (let i = 0; i < 14; i++) {
  const x = 0.35 + (i * (W - 0.7)) / 13;
  run([[0.08, 14.95], [0.24, 15.0], [0.3, 15.2], [0.6, 15.4], [0.62, 15.57], [0.08, 15.57]], [x - 0.09, x + 0.09]);
}
for (const x of [0.13, W - 0.13])
  run([[0, 14.0], [0.14, 14.05], [0.22, 14.7], [0.62, 15.2], [0.66, 15.57], [0, 15.57]], [x - 0.13, x + 0.13]);

// Fire escape.
const LEFT = 1.75;
const RIGHT = 5.6;
const OUT = 1.1;
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.95, 6.6, 9.25, 12.0];
DECKS.forEach((y, floor) => {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.12)
    bar([z > 0.45 && floor > 0 ? 3.6 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.93], [0, OUT]);
  for (let x = LEFT; x < RIGHT; x += 0.175) bar([x, x + 0.016], [y, y + 0.9], [OUT - 0.025, OUT - 0.009]);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.016], [y, y + 0.9], [z, z + 0.016]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) return;
  const low = DECKS[floor - 1];
  const from = 2.9;
  const to = 4.4;
  for (const z of [0.5, 0.98])
    slab([[from, y], [from + 0.14, y], [to + 0.14, low], [to, low]], [z, z + 0.03], iron);
  for (let i = 1; i < 11; i++) {
    const x = to + ((from - to) * i) / 11;
    const step = low + ((y - low) * i) / 11;
    bar([x - 0.04, x + 0.16], [step - 0.03, step], [0.5, 1]);
  }
});

// Stoop with iron rails, and the areaway fence.
box([3.6, 5.3], [0, 0.8], [0, 0.5], { tint: 80, hidden: true });
for (let i = 1; i < 5; i++)
  box([3.6, 5.3], [0, 0.8 - i * 0.16], [0.5 + (i - 1) * 0.28, 0.5 + i * 0.28], { tint: 80, hidden: true });
for (const x of [3.6, 5.3]) {
  run([[0.45, 1.68], [0.5, 1.75], [1.65, 1.05], [1.65, 0.98]], [x - 0.03, x + 0.03], iron);
  for (let z = 0.1; z < 1.6; z += 0.17)
    box([x - 0.012, x + 0.012], [0, z < 0.5 ? 1.7 : 1.72 - (z - 0.5) * 0.61], [z, z + 0.02], iron);
}
for (const [a, b] of [[0.1, 3.5], [5.45, 7.5]]) {
  box([a, b], [0.95, 1.0], [1.55, 1.6], iron);
  for (let x = a; x < b; x += 0.14) box([x, x + 0.025], [0, 1.05], [1.56, 1.59], iron);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
