/** 289: ornate brick tenement with carved hoods, pediments and a fire escape. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 15;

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
      // The sky.
      [[280, 0], [620, 0], [620, 330], [503, 250], [362, 150], [280, 90]],
    ],
    levels: [11, 248],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_02033_0009',
    start: [-17.1, 2, 17.9],
    pairs: [
      at(0, 0, 0, 66.8, 809.5),
      at(0, 15, 0, 66.9, -77.8),
      at(7.6, 15, 0, 329.7, 98.1),
      at(7.6, 0, 0, 329.6, 785.1),
    ],
    masks: [
      // The man on the stoop.
      [[293, 678], [318, 678], [322, 705], [290, 705]],
      // The sky.
      [[300, 0], [620, 0], [620, 200], [400, 90], [300, 20]],
    ],
    levels: [0, 252],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash, band, slab } = h;

const iron = { tint: 55 };
const HALF = 0.45;
// Foot, head and window centres of each floor, from the second floor up.
const FLOORS: { y: Spot; x: number[] }[] = [
  { y: [4.5, 6.25], x: [1.3, 2.95, 4.95, 6.6] },
  { y: [7.35, 9.05], x: [1.18, 2.85, 4.82, 6.5] },
  { y: [10.18, 11.9], x: [1.08, 2.75, 4.72, 6.4] },
  { y: [12.95, 14.68], x: [0.98, 2.65, 4.65, 6.35] },
];
FLOORS.forEach(({ y: [foot, top], x: bays }, f) => {
  bays.forEach((x, i) => {
    const hole = f === 2 ? arched(x - HALF, x + HALF, foot, top - 0.25, top) : block([x - HALF, x + HALF], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([x - HALF, x + HALF], [foot, f === 2 ? top - 0.2 : top], -0.22, { glass: 45 + ((i + f) % 3) * 10, wood: 100, blind: 150 + ((i + f * 3) % 4) * 22, shade: [0.35, 0.15, 0.5, 0.25][(i * 3 + f) % 4] });
    if (f === 2) face(arched(x - HALF, x + HALF, top - 0.2, top - 0.25, top), -0.2, {});
    box([x - 0.6, x + 0.6], [foot - 0.14, foot], [0, 0.14]);
    if (f === 0) {
      // Segmental pediment over a carved head.
      band([x - 0.72, x + 0.72], top + 0.3, top + 0.72, 0.14, [0, 0.22]);
      box([x - 0.18, x + 0.18], [top + 0.12, top + 0.48], [0, 0.14]);
      for (const s of [-0.58, 0.58]) box([x + s - 0.09, x + s + 0.09], [top, top + 0.34], [0, 0.18]);
    } else if (f === 2) {
      box([x - 0.62, x + 0.62], [top + 0.04, top + 0.34], [0, 0.1]);
    } else {
      // Keystone hood with its head.
      slab([[x - 0.68, top + 0.3], [x - 0.5, top + 0.02], [x + 0.5, top + 0.02], [x + 0.68, top + 0.3]], [0, 0.1], {});
      box([x - 0.2, x + 0.2], [top + 0.08, top + 0.55], [0, 0.17]);
    }
  });
});

// Ground floor: windows and the door.
for (const [a, b] of [[0.95, 1.9], [3.35, 5.1]]) {
  const hole = block([a, b], [1.75, 3.4]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  if (b - a > 1.2) {
    const m = (a + b) / 2;
    sash([a, m - 0.05], [1.75, 3.4], -0.22, { glass: 45, wood: 90, blind: 175, shade: 0.45 });
    sash([m + 0.05, b], [1.75, 3.4], -0.22, { glass: 50, wood: 90, blind: 160, shade: 0.55 });
    box([m - 0.05, m + 0.05], [1.75, 3.4], [-0.22, -0.1]);
  } else sash([a, b], [1.75, 3.4], -0.22, { glass: 45, wood: 90, blind: 150, shade: 0.3 });
}
const door = block([5.95, 7.25], [1.1, 3.5]);
openings.push(door);
reveal(door, [-0.7, 0]);
face(door, -0.7, { hidden: true, tint: 35 });
for (const x of [5.75, 7.42]) {
  box([x - 0.15, x + 0.15], [1.1, 3.5], [0, 0.22]);
  box([x - 0.18, x + 0.18], [3.25, 3.5], [0, 0.32]);
}
box([5.5, 7.6], [3.5, 3.8], [0, 0.4]);

face(block([0, W], [0, TOP]), 0, {}, openings);

box([0, W], [4.0, 4.2], [0, 0.16]);
box([0, W], [12.3, 12.55], [0, 0.18]);
box([0, W], [3.4, 3.6], [0, 0.04]);

// The cornice.
run([[0, 15.8], [0.65, 15.85], [0.7, 16.05], [0.9, 16.2], [0.9, 16.38], [0, 16.45]], [0, W]);
box([0, W], [15.0, 15.15], [0, 0.14]);
box([0, W], [15.15, 15.8], [0, 0.08]);
box([0, W], [15.62, 15.8], [0, 0.3]);
for (let i = 0; i < 12; i++) {
  const x = 0.35 + (i * (W - 0.7)) / 11;
  run([[0.08, 15.2], [0.24, 15.25], [0.3, 15.45], [0.6, 15.65], [0.62, 15.82], [0.08, 15.82]], [x - 0.1, x + 0.1]);
}
for (const x of [0.13, W - 0.13])
  run([[0, 14.6], [0.14, 14.65], [0.22, 15.2], [0.62, 15.55], [0.66, 15.82], [0, 15.82]], [x - 0.13, x + 0.13]);

// Fire escape.
const LEFT = 3.95;
const RIGHT = 7.4;
const OUT = 1.1;
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.2, 7.05, 9.9, 12.65];
DECKS.forEach((y, floor) => {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.12)
    bar([z > 0.45 && floor > 0 ? 5.5 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.95, y + 0.98], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.95, y + 0.98], [0, OUT]);
  for (let x = LEFT; x < RIGHT; x += 0.175) bar([x, x + 0.016], [y, y + 0.95], [OUT - 0.025, OUT - 0.009]);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.016], [y, y + 0.95], [z, z + 0.016]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) return;
  const low = DECKS[floor - 1];
  const from = 4.6;
  const to = 6.1;
  for (const z of [0.5, 0.98])
    slab([[from, y], [from + 0.14, y], [to + 0.14, low], [to, low]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.04, x + 0.16], [step - 0.03, step], [0.5, 1]);
  }
});

// Low stoop and the areaway fence.
for (let i = 0; i < 6; i++)
  box([5.9, 7.3], [0, 1.1 - i * 0.18], [i * 0.27, (i + 1) * 0.27], { tint: 80, hidden: true });
for (const [a, b] of [[0.05, 5.75], [7.45, 7.58]]) {
  for (const y of [0.35, 1.6]) box([a, b], [y, y + 0.05], [1.6, 1.65], iron);
  for (let x = a; x < b; x += 0.14) box([x, x + 0.025], [0, 1.85], [1.61, 1.64], iron);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
