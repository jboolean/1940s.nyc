/** Right half of the brownstone pair: high stoop, arched door, radio shop below. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 19.9;
const seen = (px: number, py: number): [number, number] => [406 + px / 2.0134, 260 + py / 2.0134];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0030',
    start: [-3, 1.7, 42.4],
    pairs: [
      at(0, 0, 0, 466, 925),
      at(0, 18.8, 0, 514, 330),
      at(7.6, 18.8, 0, 738, 349),
      at(7.6, 0, 0, 714, 925),
    ],
    masks: [
      [seen(190, 1400), seen(195, 1335), seen(225, 1305), seen(420, 1290), seen(465, 1260), seen(620, 1262), seen(700, 1310), seen(730, 1345), seen(730, 1400)],
      [seen(100, 1400), seen(789, 1390), seen(789, 1500), seen(100, 1500)],
      [seen(0, 0), seen(789, 0), seen(789, 85), seen(680, 85), seen(230, 42), seen(0, 25)],
    ],
    levels: [32, 220],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

// [left, right, foot, top]
for (const [x0, x1, foot, top] of [
  [0.9, 2.0, 16.07, 17.95], [3.33, 4.42, 16.07, 17.95], [5.77, 6.87, 16.07, 17.95],
  [0.9, 2.0, 12.35, 14.45], [3.33, 4.42, 12.35, 14.45], [5.77, 6.87, 12.35, 14.45],
  [0.9, 2.0, 8.95, 10.9], [3.33, 4.42, 8.95, 10.9], [5.77, 6.87, 8.95, 10.9],
  [3.33, 4.42, 3.6, 6.75], [5.82, 6.92, 3.6, 6.75],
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
const hole = arched(0.52, 2.22, 3.0, 6.15, 7.0);
openings.push(hole);
reveal(hole, [-0.4, 0], { tint: 40 });
face(hole, -0.4, {});
band([0.52, 2.22], 6.15, 7.0, 0.18, [0, 0.1]);
for (const [a, b] of [[0.07, 0.44], [2.3, 2.67]]) {
  box([a, b], [3.0, 7.65], [0, 0.12]);
  box([a + 0.04, b - 0.04], [6.45, 7.65], [0.12, 0.3]);
}
run([[0, 7.65], [0.25, 7.7], [0.34, 7.9], [0, 7.95]], [0, 2.77]);
slab([[0, 7.95], [2.77, 7.95], [2.07, 8.18], [1.37, 8.25], [0.67, 8.18]], [0, 0.3]);

// Basement door and window.
const door = arched(3.3, 4.55, 0, 1.9, 1.9);
openings.push(door);
reveal(door, [-0.3, 0], { tint: 45 });
face(door, -0.3, {});
const low = arched(5.7, 7.2, 0.6, 2.22, 2.42);
openings.push(low);
reveal(low, [-0.25, 0], { tint: 45 });
face(low, -0.25, {});

// Shop signs.
box([2.75, 7.1], [2.62, 3.58], [0, 0.14]);
box([3.1, 4.7], [1.86, 2.6], [0, 0.1]);
box([4.72, 5.48], [1.25, 1.85], [0, 0.06]);
stoop(h, { left: 0.3, width: 2.45, landing: 3.0, steps: 15, run: 0.27 });

// Bracketed cornice.
run([[0, 18.65], [0.1, 18.65], [0.1, 18.8], [0.14, 19.35], [0.34, 19.5], [0.55, 19.8], [0.6, 20.0], [0, 20.0]], [0, W]);
for (const x of [0.66, 2.75, 5.05, 7.3])
  box([x - 0.13, x + 0.13], [18.5, 19.7], [0.1, 0.45]);
for (const x of [1.2, 1.75, 2.25, 3.35, 3.9, 4.5, 5.65, 6.2, 6.75])
  box([x - 0.09, x + 0.09], [19.55, 19.78], [0.3, 0.48]);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
