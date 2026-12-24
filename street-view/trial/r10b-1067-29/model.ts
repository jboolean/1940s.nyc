/** Left half of the brownstone pair: high stoop, hooded door, cleaners below. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 19.55;
const seen = (px: number, py: number): [number, number] => [154 + px / 1.9659, 242 + py / 1.9659];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0030',
    start: [10.6, 0.8, 41.3],
    pairs: [
      at(0, 0, 0, 214, 922),
      at(0, 18.4, 0, 281, 312),
      at(7.6, 18.4, 0, 514, 330),
      at(7.6, 0, 0, 466, 925),
    ],
    masks: [
      [seen(0, 1300), seen(320, 1305), seen(420, 1340), seen(560, 1345), seen(610, 1500), seen(0, 1500)],
      [seen(60, 1285), seen(215, 1240), seen(255, 1215), seen(390, 1218), seen(465, 1280), seen(545, 1305), seen(560, 1360), seen(60, 1360)],
      [seen(0, 0), seen(258, 0), seen(256, 35), seen(200, 600), seen(150, 1150), seen(135, 1300), seen(0, 1300)],
      [seen(258, 0), seen(825, 0), seen(825, 85), seen(258, 30)],
    ],
    levels: [40, 213],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

// [left, right, foot, top]
for (const [x0, x1, foot, top] of [
  [1.0, 2.02, 16.0, 17.77], [3.37, 4.4, 15.95, 17.77], [5.68, 6.7, 15.85, 17.6],
  [1.0, 2.02, 12.4, 14.38], [3.37, 4.4, 12.35, 14.36], [5.68, 6.72, 12.28, 14.27],
  [1.0, 2.02, 8.65, 10.87], [3.37, 4.4, 8.62, 10.83], [5.7, 6.74, 8.58, 10.8],
  [3.4, 4.47, 3.8, 7.0], [5.76, 6.85, 3.8, 7.0],
] as const) {
  const c = (x0 + x1) / 2;
  window(c, (x1 - x0) / 2, 0.08, [foot, top, top], -0.2, 110);
  sill(x0 - 0.2, x1 + 0.2, foot);
  box([x0 - 0.2, x0], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x1, x1 + 0.2], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x0, x1], [top, top + 0.14], [0, 0.06]);
  run([[0, top + 0.22], [0.08, top + 0.25], [0.1, top + 0.34], [0.18, top + 0.39], [0.18, top + 0.47], [0, top + 0.52]], [x0 - 0.28, x1 + 0.28], { twin: c });
}

// The arched, hooded entrance.
const hole = arched(0.66, 2.34, 3.25, 6.21, 7.05);
openings.push(hole);
reveal(hole, [-0.3, 0], { tint: 40 });
face(hole, -0.3, {});
band([0.66, 2.34], 6.21, 7.05, 0.18, [0, 0.1]);
for (const [a, b] of [[0.21, 0.58], [2.42, 2.79]]) {
  box([a, b], [3.25, 7.8], [0, 0.12]);
  box([a + 0.04, b - 0.04], [6.5, 7.8], [0.12, 0.3]);
}
run([[0, 7.8], [0.25, 7.85], [0.34, 8.05], [0, 8.1]], [0.11, 2.89]);
slab([[0.11, 8.1], [2.89, 8.1], [2.2, 8.33], [1.5, 8.4], [0.8, 8.33]], [0, 0.3]);

// Basement door and window.
for (const [x0, x1, foot] of [[3.45, 4.5, 0], [5.8, 6.9, 0.5]] as const) {
  const low = arched(x0, x1, foot, 2.45, 2.65);
  openings.push(low);
  reveal(low, [-0.25, 0], { tint: 45 });
  face(low, -0.25, {});
}

// Shop signs and boards.
box([2.85, 7.5], [3.02, 4.02], [0, 0.14]);
box([2.75, 3.25], [0.5, 2.7], [0, 0.05]);
box([4.75, 5.6], [0.65, 2.6], [0, 0.05]);
box([7.12, 7.55], [0.5, 2.7], [0, 0.05]);
stoop(h, { left: 0.4, width: 2.25, landing: 3.25, steps: 16, run: 0.27, sides: 'parapet' });

// Bracketed cornice.
run([[0, 18.35], [0.1, 18.35], [0.1, 18.5], [0.14, 19.05], [0.34, 19.2], [0.55, 19.45], [0.6, 19.65], [0, 19.65]], [0, W]);
for (const x of [0.6, 2.75, 5.05, 7.2])
  box([x - 0.13, x + 0.13], [18.15, 19.35], [0.1, 0.45]);
for (const x of [1.15, 1.65, 2.2, 3.3, 3.85, 4.4, 5.6, 6.1, 6.65])
  box([x - 0.09, x + 0.09], [19.2, 19.43], [0.3, 0.48]);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
