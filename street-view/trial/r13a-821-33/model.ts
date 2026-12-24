/** Block 821 lot 33: a five floor loft, paired wide windows, a window band in a stone frame, bracketed cornice. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [262 + px / 1.3636, 115 + py / 1.3636];
const W = 7.6;
const TOP = 19.2;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00821_0033a',
    start: [8.6, -2.4, 25.4],
    pairs: [
      at(0, 0, 0, 322, 1135),
      at(0, 19.2, 0, 385, 225),
      at(7.6, 19.2, 0, 736, 185),
      at(7.6, 0, 0, 764, 1135),
    ],
    masks: [
      // The sky and the house behind, above the cornice and to the right.
      [seen(-30, -200), seen(800, -200), seen(800, 430), seen(668, 430), seen(645, 140), seen(640, 0), seen(160, 76), seen(-30, 76)],
      // The truck roof, the cars and the board.
      [seen(100, 1390), seen(105, 1350), seen(145, 1335), seen(145, 1295), seen(265, 1288), seen(330, 1312), seen(335, 1375), seen(440, 1390), seen(455, 1362), seen(500, 1370), seen(520, 1410), seen(670, 1400), seen(672, 1300), seen(720, 1275), seen(780, 1280), seen(780, 1520), seen(100, 1520)],
    ],
    levels: [75, 248],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab } = h;

// Three floors of two wide windows, sash in pairs.
const WINDOWS: [Spot, Spot][] = [
  [[0.95, 3.32], [15.2, 17.32]],
  [[4.2, 6.63], [15.33, 17.48]],
  [[0.95, 3.32], [11.82, 13.95]],
  [[4.2, 6.63], [11.92, 14.05]],
  [[0.95, 3.32], [8.47, 10.6]],
  [[4.2, 6.65], [8.5, 10.65]],
];
for (const [[a, b], [foot, top]] of WINDOWS) {
  const hole = block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.2, 0]);
  face(hole, -0.2);
  const mid = (a + b) / 2;
  box([mid - 0.07, mid + 0.07], [foot, top], [-0.2, -0.12]);
  box([a, b], [(foot + top) / 2 - 0.04, (foot + top) / 2 + 0.04], [-0.2, -0.15]);
  box([a - 0.12, b + 0.12], [foot - 0.17, foot], [0, 0.15]);
  // The carved keystone.
  box([mid - 0.17, mid + 0.17], [top + 0.4, top + 0.5], [0, 0.18]);
  slab([[mid - 0.11, top + 0.04], [mid + 0.11, top + 0.04], [mid + 0.15, top + 0.4], [mid - 0.15, top + 0.4]], [0, 0.11]);
}

// The string course under the third floor.
run([[0, 8.0], [0.1, 8.05], [0.12, 8.2], [0.2, 8.25], [0.2, 8.33], [0, 8.36]], [0, W]);

// The window band of the second floor, in its stone frame.
const band = block([0.72, 6.95], [4.38, 7.0]);
openings.push(band);
reveal(band, [-0.28, 0]);
face(band, -0.28);
for (const [a, b] of [[2.02, 2.36], [3.66, 3.98], [5.3, 5.6]])
  box([a, b], [4.38, 7.0], [-0.28, -0.08]);
box([0.72, 6.95], [6.18, 6.3], [-0.28, -0.18]);
for (const x of [1.4, 3.0, 4.65, 6.25])
  box([x - 0.035, x + 0.035], [4.38, 6.2], [-0.28, -0.22]);
// The frame.
box([0.45, 0.72], [4.35, 7.3], [0, 0.12]);
box([6.95, 7.22], [4.35, 7.3], [0, 0.12]);
box([0.45, 7.22], [7.0, 7.3], [0, 0.12]);
box([0.35, 7.32], [7.3, 7.42], [0, 0.18]);
// The cartouche: a shield among scrolls.
slab([[2.95, 7.25], [3.3, 7.0], [3.7, 6.92], [4.1, 7.0], [4.55, 7.25], [4.3, 7.45], [4.5, 7.7], [4.1, 7.75], [3.95, 8.0], [3.7, 8.1], [3.45, 8.0], [3.3, 7.75], [2.9, 7.7], [3.1, 7.45]], [0.12, 0.22]);
slab([[3.45, 7.3], [3.55, 7.15], [3.85, 7.15], [3.98, 7.3], [3.98, 7.6], [3.85, 7.75], [3.55, 7.75], [3.45, 7.6]], [0.22, 0.34]);

// The dentilled sill cornice under the band.
run([[0, 4.04], [0.1, 4.08], [0.1, 4.18], [0.24, 4.26], [0.24, 4.36], [0, 4.38]], [0.6, 7.05]);
for (let x = 0.68; x < 6.95; x += 0.2) box([x, x + 0.1], [3.96, 4.1], [0.05, 0.17]);

// The shopfront: a dark recess with posts, under a hood.
const shop = block([0.6, 6.95], [0, 3.85]);
openings.push(shop);
const dark = { hidden: true, tint: 24 };
const post = { hidden: true, tint: 42 };
reveal(shop, [-0.45, 0], dark);
face(shop, -0.45, dark);
for (const x of [0.6, 1.9, 3.15, 3.85, 5.3, 6.85])
  box([x, x + 0.1], [0, 3.45], [-0.45, -0.3], post);
box([0.6, 6.95], [0.55, 0.68], [-0.45, -0.28], post);
box([0.6, 6.95], [2.65, 2.75], [-0.45, -0.32], post);
box([0.6, 6.95], [3.45, 3.85], [-0.45, -0.05]);
// The hood over the left bay, and its flat run to the right.
run([[0, 3.92], [0.25, 3.86], [0.75, 3.48], [0.75, 3.38], [0, 3.38]], [0.55, 4.65]);
run([[0, 3.74], [0.2, 3.7], [0.2, 3.45], [0, 3.45]], [4.65, 6.98]);

// The hanging sign on its bracket.
box([3.02, 3.1], [4.2, 4.75], [0.3, 0.85]);
box([3.04, 3.08], [4.75, 4.8], [0, 1.0]);

// The piers of the ground floor.
for (const [a, b] of [[0, 0.6], [6.95, W]]) {
  box([a, b], [0, 3.6], [0, 0.08]);
  box([a, b], [3.6, 3.95], [0, 0.14]);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
run([[0, 18.12], [0.08, 18.15], [0.1, 18.3], [0, 18.34]], [0, W]);
box([0, W], [18.34, 18.75], [0, 0.07]);
run([[0, 18.72], [0.12, 18.76], [0.15, 18.88], [0, 18.92]], [0, W]);
for (let x = 0.75; x < 6.95; x += 0.17) box([x, x + 0.09], [18.94, 19.12], [0, 0.18]);
box([0, W], [19.12, 19.2], [0, 0.22]);
run([[0, 19.62], [0.58, 19.65], [0.6, 19.78], [0.72, 19.98], [0.74, 20.08], [0, 20.12]], [0, W]);
const BIG: Spot[] = [[0.12, 0.72], [3.4, 4.0], [6.85, 7.45]];
for (const [a, b] of BIG)
  run([[0, 17.85], [0.14, 17.9], [0.24, 18.15], [0.18, 18.5], [0.24, 18.9], [0.5, 19.2], [0.62, 19.65], [0, 19.65]], [a + 0.08, b - 0.08]);
for (const x of [1.15, 1.75, 2.35, 2.95, 4.65, 5.45, 6.25])
  run([[0, 19.2], [0.2, 19.24], [0.5, 19.45], [0.52, 19.64], [0, 19.64]], [x - 0.12, x + 0.12]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
