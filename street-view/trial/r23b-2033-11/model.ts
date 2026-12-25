/** 283: six-floor light masonry tenement with a shop, fire escape and heavy cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [371 + px / 1.8094, 8 + py / 1.8094];

const W = 7.6;
const TOP = 17.5;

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
      // The sky.
      [seen(-20, -20), seen(340, -20), seen(340, 40), seen(285, 25), seen(65, 250), seen(105, 310), seen(105, 420), seen(-20, 420)],
      // The car, the van and the board.
      [seen(135, 1350), seen(210, 1340), seen(240, 1225), seen(330, 1210), seen(470, 1215), seen(470, 1500), seen(135, 1500)],
      [seen(-10, 1260), seen(95, 1260), seen(95, 1410), seen(-10, 1410)],
      [seen(-10, 1370), seen(220, 1370), seen(220, 1500), seen(-10, 1500)],
    ],
    levels: [28, 244],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash, slab } = h;

const iron = { tint: 55 };
const BAYS = [1.3, 2.95, 4.6, 6.35];
const HALF = 0.45;
const FLOORS: Spot[] = [[3.9, 5.45], [6.7, 8.3], [9.5, 11.15], [12.35, 14.0], [15.22, 16.78]];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = block([x - HALF, x + HALF], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.22, { glass: 50 + ((i + f) % 3) * 12, wood: 130, blind: 165 + ((i * 3 + f) % 4) * 18, shade: [0.45, 0.2, 0.6, 0.3, 0.1][(i * 2 + f) % 5] });
    // Flat lintel with its keystone, and the sill.
    box([x - 0.58, x + 0.58], [top, top + 0.26], [0, 0.05]);
    box([x - 0.13, x + 0.13], [top, top + 0.42], [0, 0.11]);
    box([x - 0.54, x + 0.54], [foot - 0.12, foot], [0, 0.1]);
  });
});
box([0, W], [14.7, 14.9], [0, 0.2]);
box([0, W], [6.05, 6.2], [0, 0.08]);

// The shopfront, which the car hides: plain windows, doors and piers.
const shop = block([0.3, 7.3], [0, 2.5]);
openings.push(shop);
reveal(shop, [-0.25, 0], { hidden: true, tint: 90 });
face(shop, -0.25, { hidden: true, tint: 55 });
box([0.3, 7.3], [0, 0.55], [-0.25, -0.08], { hidden: true, tint: 95 });
box([0.3, 7.3], [2.05, 2.15], [-0.25, -0.15], { hidden: true, tint: 115 });
for (const x of [0.3, 1.7, 3.1, 3.7, 4.7, 6.0, 7.22])
  box([x, x + 0.08], [0, 2.5], [-0.25, -0.12], { hidden: true, tint: 120 });
box([3.78, 4.7], [0, 2.05], [-0.25, -0.2], { hidden: true, tint: 40 });
for (const x of [0, 7.3]) box([x, x + 0.3], [0, 2.55], [0, 0.08], { hidden: true, tint: 150 });

face(block([0, W], [0, TOP]), 0, {}, openings);

// The shop's cornice and its two signs.
box([0, W], [2.55, 2.78], [0, 0.45]);
box([5.6, 7.6], [2.82, 3.55], [0.45, 0.55]);
box([1.85, 3.4], [2.6, 3.6], [0.6, 0.68]);

// The cornice.
run([[0, 18.3], [0.65, 18.35], [0.7, 18.6], [0.95, 18.75], [0.95, 18.95], [0, 19]], [0, W]);
box([0, W], [17.35, 17.55], [0, 0.14]);
box([0, W], [17.55, 18.3], [0, 0.08]);
box([0, W], [18.1, 18.3], [0, 0.32]);
for (let i = 0; i < 11; i++) {
  const x = 0.4 + (i * (W - 0.8)) / 10;
  run([[0.08, 17.65], [0.24, 17.7], [0.3, 17.95], [0.62, 18.15], [0.66, 18.32], [0.08, 18.32]], [x - 0.11, x + 0.11]);
}
for (const x of [0.14, W - 0.14])
  run([[0, 16.9], [0.15, 16.95], [0.24, 17.6], [0.65, 18], [0.7, 18.32], [0, 18.32]], [x - 0.14, x + 0.14]);

// Fire escape.
const LEFT = 2.3;
const RIGHT = 6.0;
const OUT = 1.1;
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.65, 6.5, 9.3, 12.15, 15.0];
DECKS.forEach((y, floor) => {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.12)
    bar([z > 0.45 && floor > 0 ? 3.9 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.95, y + 0.98], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.95, y + 0.98], [0, OUT]);
  for (let x = LEFT; x < RIGHT; x += 0.175) bar([x, x + 0.016], [y, y + 0.95], [OUT - 0.025, OUT - 0.009]);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.016], [y, y + 0.95], [z, z + 0.016]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) return;
  const low = DECKS[floor - 1];
  const from = 4.5;
  const to = 2.9;
  for (const z of [0.5, 0.98])
    slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.04, x + 0.16], [step - 0.03, step], [0.5, 1]);
  }
});
// The drop ladder.
for (const x of [4.3, 4.75]) bar([x, x + 0.04], [2.5, 6.5], [OUT + 0.02, OUT + 0.06]);
for (let y = 2.6; y < 6.4; y += 0.3) bar([4.3, 4.75], [y, y + 0.025], [OUT + 0.02, OUT + 0.05]);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
