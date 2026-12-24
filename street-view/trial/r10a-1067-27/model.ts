/** Right half of a paired house: five floors, stoop removed, door at the street. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from './cameras.ts';
import { at, body, course } from '../row.ts';

const W = 6.4;
const TOP = 16.5;

const seen = (px: number, py: number): [number, number] => [647 + px / 1.9608, 324 + py / 1.9608]; // from picture 3, for masks
const mask = (points: Spot[]) => points.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0026',
    start: [-10.3, 0.9, 34.3],
    pairs: [
      at(0, 0, 0, 715, 1006),
      at(0, 16.5, 0, 707, 394),
      at(6.4, 16.5, 0, 919, 400),
      at(6.4, 0, 0, 956, 1009),
    ],
    masks: [
      // sky
      mask([[0, 0], [665, 0], [665, 700], [583, 700], [562, 350], [546, 130], [562, 74], [115, 58], [0, 55]]),
      // left car
      mask([[0, 1250], [30, 1262], [60, 1305], [150, 1335], [195, 1375], [200, 1430], [0, 1435]]),
      // right car
      mask([[205, 1400], [215, 1315], [285, 1288], [345, 1280], [385, 1245], [465, 1232], [575, 1234], [630, 1270], [650, 1340], [645, 1435], [215, 1435]]),
      // board
      mask([[0, 1425], [225, 1428], [225, 1500], [0, 1500]]),
      // passer-by
      mask([[650, 1150], [668, 1150], [668, 1500], [632, 1500]]),
    ],
    levels: [31, 202],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

// Three upper floors: openings, hoods and sills.
for (const [wins, foot, top] of [
  [[[0.54, 1.49], [2.65, 3.64], [4.79, 5.79]], 14.03, 15.67],
  [[[0.53, 1.5], [2.65, 3.64], [4.79, 5.8]], 10.95, 12.72],
  [[[0.48, 1.45], [2.62, 3.61], [4.78, 5.76]], 7.48, 9.55],
] as const) {
  for (const [x0, x1] of wins) {
    window((x0 + x1) / 2, (x1 - x0) / 2, 0.08, [foot, top, top], -0.18, 110);
    sill(x0 - 0.22, x1 + 0.22, foot - 0.02);
    box([x0 - 0.17, x1 + 0.17], [top, top + 0.2], [0, 0.05], {});
    box([x0 - 0.25, x1 + 0.25], [top + 0.2, top + 0.35], [0, 0.17], {});
  }
}
// Parlor floor: two tall windows.
for (const [x0, x1] of [[2.6, 3.56], [4.79, 5.8]] as const) {
  window((x0 + x1) / 2, (x1 - x0) / 2, 0.08, [3.45, 6.1, 6.1], -0.18, 90);
  sill(x0 - 0.15, x1 + 0.15, 3.43);
  box([x0 - 0.17, x1 + 0.17], [6.1, 6.33], [0, 0.05], {});
  box([x0 - 0.27, x1 + 0.27], [6.33, 6.48], [0, 0.18], {});
}

// The former parlor entrance: arched, under a pediment on consoles.
const entry = arched(0.25, 1.69, 3.42, 5.4, 6.15);
openings.push(entry);
reveal(entry, [-0.28, 0], { twin: 0.97 });
face(entry, -0.28, {});
band([0.25, 1.69], 5.4, 6.15, 0.13, [0, 0.07], {});
box([0.25, 1.69], [5.32, 5.46], [-0.28, -0.18], {});
for (const x of [-0.08, 1.82]) {
  box([x, x + 0.3], [2.3, 6.65], [0, 0.1], {});
  box([x, x + 0.3], [5.75, 6.65], [0.1, 0.26], {});
}
box([-0.14, 2.2], [6.65, 6.78], [0, 0.34], {});
h.slab([[-0.2, 6.78], [2.26, 6.78], [2.26, 6.86], [1.6, 7.02], [1.03, 7.08], [0.46, 7.02], [-0.2, 6.86]], [0, 0.36], {});

// Ground floor: door, two segmental windows.
const low: Spot[][] = [];
const door = block([0.32, 1.62], [0.02, 2.22]);
low.push(door);
reveal(door, [-0.35, 0], { twin: 0.97, tint: 55 });
face(door, -0.35, {});
for (const [x0, x1] of [[2.65, 3.62], [4.82, 5.82]] as const) {
  const c = (x0 + x1) / 2;
  const hole = arched(x0, x1, 0.55, 2.02, 2.24);
  low.push(hole);
  reveal(hole, [-0.22, 0], { twin: c });
  face(hole, -0.22, {});
  band([x0, x1], 2.02, 2.24, 0.1, [0, 0.05], {});
  box([c - 0.13, c + 0.13], [2.24, 2.55], [0, 0.12], {});
  box([x0 - 0.08, x1 + 0.08], [0.43, 0.55], [0, 0.09], {});
}

// Rusticated base: raised courses between the openings.
for (let y = 0.02; y < 2.6; y += 0.37)
  for (const [x0, x1] of [[0, 0.32], [1.62, 2.55], [3.72, 4.72], [5.92, 6.3]] as const)
    box([x0, x1], [y, y + 0.33], [0, 0.04], {});
course(h, [0, W], 2.72, 0.12);
course(h, [1.7, W], 3.25, 0.1);

// Bracketed cornice.
box([0, W], [16.22, 16.32], [0, 0.1], {});
box([0, W], [16.32, 16.92], [0, 0.07], {});
run([[0, 16.92], [0.35, 16.92], [0.35, 17.05], [0.55, 17.1], [0.62, 17.32], [0, 17.32]], [0, W], {});
for (const x of [0.45, 2.27, 4.3, 6.15]) {
  box([x - 0.14, x + 0.14], [16.55, 16.92], [0.07, 0.4], {});
  box([x - 0.11, x + 0.11], [16.2, 16.55], [0.07, 0.2], {});
}
for (let x = 0.9; x < 6; x += 0.45)
  if (![2.27, 4.3].some((b) => Math.abs(b - x) < 0.25))
    box([x - 0.08, x + 0.08], [16.78, 16.92], [0.07, 0.3], {});

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);

export const build = (kit: Kit) => house(kit, h, photos);
