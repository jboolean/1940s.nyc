/** Right half of the six-bay pair: no stoop, arched hooded window over a street door. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 19.2;
const seen = (px: number, py: number): [number, number] => [640 + px / 1.9763, 329 + py / 1.9763];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0026',
    start: [-11.2, 1.7, 38],
    pairs: [
      at(0, 0, 0, 702, 1006),
      at(0, 18.1, 0, 700, 399),
      at(7.6, 18.1, 0, 924, 403),
      at(7.6, 0, 0, 960, 1008),
    ],
    masks: [
      [seen(0, 1270), seen(80, 1255), seen(170, 1330), seen(215, 1400), seen(215, 1430), seen(0, 1430)],
      [seen(215, 1400), seen(225, 1295), seen(330, 1275), seen(395, 1228), seen(590, 1228), seen(675, 1285), seen(690, 1435), seen(215, 1440)],
      [seen(652, 1150), seen(711, 1150), seen(711, 1500), seen(652, 1500)],
      [seen(562, 0), seen(711, 0), seen(711, 740), seen(600, 740), seen(590, 500), seen(562, 110)],
      [seen(130, 0), seen(562, 0), seen(562, 62), seen(130, 45)],
    ],
    levels: [31, 202],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

// [left, right, foot, top]
for (const [x0, x1, foot, top] of [
  [0.94, 1.97, 15.55, 17.3], [3.25, 4.29, 15.55, 17.33], [5.62, 6.68, 15.62, 17.38],
  [0.92, 1.97, 12.12, 14.05], [3.26, 4.33, 12.12, 14.05], [5.62, 6.68, 12.15, 14.1],
  [0.9, 1.95, 8.3, 10.6], [3.23, 4.32, 8.3, 10.6], [5.64, 6.72, 8.3, 10.62],
  [3.21, 4.31, 3.8, 6.75], [5.66, 6.75, 3.8, 6.75],
] as const) {
  const c = (x0 + x1) / 2;
  window(c, (x1 - x0) / 2, 0.08, [foot, top, top], -0.2, 110);
  sill(x0 - 0.2, x1 + 0.2, foot);
  box([x0 - 0.2, x0], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x1, x1 + 0.2], [foot, top + 0.14], [0, 0.06], { twin: c });
  box([x0, x1], [top, top + 0.14], [0, 0.06]);
  run([[0, top + 0.2], [0.08, top + 0.23], [0.1, top + 0.3], [0.18, top + 0.34], [0.18, top + 0.42], [0, top + 0.46]], [x0 - 0.28, x1 + 0.28], { twin: c });
}

// The arched, hooded former entrance.
const hole = arched(0.6, 2.2, 3.8, 6.05, 6.85);
openings.push(hole);
reveal(hole, [-0.25, 0], { tint: 40 });
face(hole, -0.25, {});
band([0.6, 2.2], 6.05, 6.85, 0.18, [0, 0.1]);
for (const [a, b] of [[0.15, 0.52], [2.28, 2.65]]) {
  box([a, b], [3.0, 7.38], [0, 0.12]);
  box([a + 0.04, b - 0.04], [6.3, 7.38], [0.12, 0.3]);
}
run([[0, 7.38], [0.25, 7.43], [0.34, 7.63], [0, 7.68]], [0.05, 2.75]);
slab([[0.05, 7.68], [2.75, 7.68], [2.1, 7.91], [1.4, 7.98], [0.7, 7.91]], [0, 0.3]);

// Street door and two low arched windows.
for (const [x0, x1, foot, spring, top, z] of [
  [0.7, 2.12, 0, 2.5, 2.5, -0.35],
  [3.25, 4.4, 0.4, 2.3, 2.52, -0.25],
  [5.72, 6.87, 0.4, 2.3, 2.5, -0.25],
] as const) {
  const low = arched(x0, x1, foot, spring, top);
  openings.push(low);
  reveal(low, [z, 0], { tint: 45 });
  face(low, z, {});
}

// Sill course.
box([0, W], [3.55, 3.7], [0, 0.11]);
box([0, W], [2.9, 3.02], [0, 0.07]);

// Bracketed cornice.
run([[0, 18.0], [0.1, 18.0], [0.1, 18.15], [0.14, 18.7], [0.34, 18.85], [0.55, 19.1], [0.6, 19.3], [0, 19.3]], [0, W]);
for (const x of [0.6, 2.75, 5.0, 7.15])
  box([x - 0.13, x + 0.13], [17.8, 19.0], [0.1, 0.45]);
for (const x of [1.15, 1.65, 2.2, 3.3, 3.85, 4.4, 5.55, 6.05, 6.6])
  box([x - 0.09, x + 0.09], [18.85, 19.08], [0.3, 0.48]);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
