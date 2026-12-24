/** Left half of the six-bay pair, beside the church: no stoop, arched hooded parlor window. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 19.5;
const seen = (px: number, py: number): [number, number] => [403 + px / 1.9737, 326 + py / 1.9737];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0026',
    start: [-9.8, 6.5, 44],
    pairs: [
      at(0, 0, 0, 463, 1004),
      at(0, 18.4, 0, 477, 396),
      at(7.6, 18.4, 0, 700, 399),
      at(7.6, 0, 0, 702, 1006),
    ],
    masks: [
      [seen(150, 1440), seen(155, 1325), seen(240, 1300), seen(320, 1310), seen(350, 1240), seen(550, 1235), seen(615, 1305), seen(700, 1355), seen(700, 1440)],
      [seen(40, 1420), seen(708, 1420), seen(708, 1500), seen(40, 1500)],
      [seen(0, 0), seen(143, 0), seen(143, 60), seen(137, 350), seen(108, 500), seen(105, 900), seen(118, 1000), seen(108, 1450), seen(0, 1450)],
      [seen(143, 0), seen(708, 0), seen(708, 65), seen(143, 38)],
    ],
    levels: [54, 205],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

// [left, right, foot, top]
for (const [x0, x1, foot, top] of [
  [0.8, 1.85, 16.0, 17.75], [3.15, 4.2, 16.05, 17.8], [5.5, 6.56, 16.1, 17.86],
  [0.77, 1.84, 12.65, 14.6], [3.16, 4.24, 12.65, 14.6], [5.51, 6.61, 12.68, 14.65],
  [0.7, 1.73, 8.8, 11.08], [3.07, 4.18, 8.8, 11.08], [5.55, 6.64, 8.8, 11.12],
  [3.06, 4.24, 4.17, 7.2], [5.62, 6.8, 4.17, 7.2],
] as const) {
  const c = (x0 + x1) / 2;
  window(c, (x1 - x0) / 2, 0.08, [foot, top, top], -0.2, 110);
  sill(x0 - 0.2, x1 + 0.2, foot);
  box([x0 - 0.2, x0], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x1, x1 + 0.2], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x0, x1], [top, top + 0.14], [0, 0.06]);
  run([[0, top + 0.2], [0.08, top + 0.23], [0.1, top + 0.3], [0.18, top + 0.34], [0.18, top + 0.42], [0, top + 0.46]], [x0 - 0.28, x1 + 0.28], { twin: c });
}

// The arched, hooded parlor window.
const hole = arched(0.52, 2.15, 4.37, 6.53, 7.35);
openings.push(hole);
reveal(hole, [-0.25, 0], { tint: 40 });
face(hole, -0.25, {});
band([0.52, 2.15], 6.53, 7.35, 0.18, [0, 0.1]);
for (const [a, b] of [[0.07, 0.44], [2.23, 2.6]]) {
  box([a, b], [3.3, 7.9], [0, 0.12]);
  box([a + 0.04, b - 0.04], [6.8, 7.9], [0.12, 0.3]);
}
run([[0, 7.9], [0.25, 7.95], [0.34, 8.15], [0, 8.2]], [0, 2.7]);
slab([[0, 8.2], [2.7, 8.2], [2.04, 8.43], [1.34, 8.5], [0.64, 8.43]], [0, 0.3]);

// Street doors and the low window between.
for (const [x0, x1, foot, spring, top, z] of [
  [0.45, 1.86, 0, 2.8, 2.8, -0.35],
  [3.06, 4.24, 0.6, 2.65, 2.85, -0.25],
  [5.72, 6.95, 0.1, 2.52, 2.72, -0.25],
] as const) {
  const low = arched(x0, x1, foot, spring, top);
  openings.push(low);
  reveal(low, [z, 0], { tint: 45 });
  face(low, z, {});
}

// Sill course.
box([0, W], [3.95, 4.12], [0, 0.11]);
box([0, W], [3.18, 3.3], [0, 0.07]);

// Bracketed cornice.
run([[0, 18.3], [0.1, 18.3], [0.1, 18.45], [0.14, 19.0], [0.34, 19.15], [0.55, 19.4], [0.6, 19.6], [0, 19.6]], [0, W]);
for (const x of [0.5, 2.6, 4.9, 7.1])
  box([x - 0.13, x + 0.13], [18.1, 19.3], [0.1, 0.45]);
for (const x of [1.05, 1.55, 2.05, 3.15, 3.7, 4.3, 5.45, 5.95, 6.5])
  box([x - 0.09, x + 0.09], [19.15, 19.38], [0.3, 0.48]);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
