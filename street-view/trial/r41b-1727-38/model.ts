/** Banded-stone bay with paired windows, bracketed hood above the third floor, brick top storey. */
import type { Kit, Photo } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 4.9;
const TOP = 16.75;
const seen = (px: number, py: number): [number, number] => [272 + px / 1.8204, 78 + py / 1.8204];
const patch = (x0: number, y0: number, x1: number, y1: number) => [seen(x0, y0), seen(x1, y0), seen(x1, y1), seen(x0, y1)];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01727_0038',
    start: [3.2, 1.4, 32.7],
    pairs: [
      at(0, 0, 0, 336, 822),
      at(0, 15.7, 0, 332, 148),
      at(4.9, 15.7, 0, 540, 148),
      at(4.9, 0, 0, 546, 818),
    ],
    masks: [
      // The sky.
      [seen(-60, -60), seen(-60, 26), seen(470, 32), seen(680, 36), seen(680, -60)],
      // The neighbour's balcony.
      [seen(95, 1010), seen(118, 1010), seen(162, 1050), seen(158, 1094), seen(118, 1148), seen(95, 1148)],
      // The railing, its posts, the steps.
      patch(60, 1282, 307, 1420),
      patch(115, 1262, 166, 1300),
      patch(283, 1244, 306, 1290),
      patch(400, 1278, 680, 1420),
      patch(402, 1240, 428, 1270),
      patch(300, 1334, 410, 1420),
    ],
    levels: [24, 255],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face } = h;

// Windows: the glass set back, wearing the photo.
for (const [x0, x1, y0, y1] of [
  [0.48, 1.65, 13.98, 15.35], [2.8, 3.96, 13.95, 15.33],
  [1.05, 2.14, 10.99, 12.63], [2.46, 3.56, 10.99, 12.63],
  [1.18, 2.28, 7.36, 9.23], [2.59, 3.69, 7.36, 9.23],
  [1.28, 2.39, 3.48, 5.79], [2.74, 3.85, 3.5, 5.79],
  [3.74, 4.63, 1.09, 2.68],
]) {
  const o = block([x0, x1], [y0, y1]);
  openings.push(o);
  reveal(o, [-0.15, 0], { tint: 90 });
  face(o, -0.15, {});
}

// Feet of doors and wall behind the railing, from the like above.
for (const [x0, x1, y0, y1, dx, dy] of [
  [0, 0.68, 0, 1.25, 0, 1.25], [0, 0.6, 2.6, 3.42, 0.62, 0], [0, 0.6, 3.42, 4.4, 0, 0.99],
  [0.68, 1.6, 0, 0.86, 1.6, 0.3], [1.6, 2.09, 0, 1.2, 0, 1.0], [2.09, 2.5, 0.22, 1.35, 0, 1.12],
]) {
  const o = block([x0, x1], [y0, y1]);
  openings.push(o);
  face(o, 0, { borrow: [dx, dy] });
}

// Cornice and string course.
const T = TOP;
run([[0, T - 1], [0.06, T - 0.98], [0.1, T - 0.85], [0.16, T - 0.78], [0.16, T - 0.55], [0.4, T - 0.48], [0.42, T - 0.2], [0.5, T - 0.15], [0.5, T], [0, T]], [0, W]);
run([[0, 13.67], [0.1, 13.7], [0.18, 13.82], [0.18, 13.94], [0, 13.97]], [0, W]);

// The hood above the third floor on its carved brackets.
const B = 10.17;
run([[0, B], [0.5, B], [0.6, B + 0.3], [0.6, B + 0.42], [0.35, B + 0.6], [0, B + 0.65]], [0, 4.87]);
for (const x of [[0.15, 0.68], [4.03, 4.56]] as Spot[]) {
  run([[0, B - 0.75], [0.2, B - 0.72], [0.3, B - 0.55], [0.32, B - 0.35], [0.45, B - 0.2], [0.48, B], [0, B]], x);
  run([[0, B - 1.32], [0.06, B - 1.28], [0.16, B - 1.0], [0.2, B - 0.75], [0, B - 0.75]], [x[0] + 0.12, x[1] - 0.12]);
}

// The door's hood on its consoles.
run([[0, 3.12], [0.25, 3.14], [0.3, 3.28], [0.42, 3.36], [0.42, 3.47], [0, 3.5]], [1.36, 3.89]);
for (const x of [[1.66, 2.04], [3.3, 3.68]] as Spot[])
  run([[0, 2.16], [0.1, 2.18], [0.12, 2.7], [0.26, 2.9], [0.28, 3.13], [0, 3.13]], x);

// Steps.
const stone = { hidden: true, tint: 165, of: 'limestone' as const };
box([2.05, 3.32], [0, 0.22], [0, 0.45], stone);
box([2.05, 3.32], [0, 0.11], [0.45, 0.8], stone);

// The iron railing.
const iron = { hidden: true, tint: 62, of: 'iron' as const };
const Z = 1.5;
const rail = (x0: number, x1: number) => {
  for (const y of [0.12, 0.72, 0.86]) box([x0, x1], [y, y + 0.03], [Z - 0.02, Z + 0.02], iron);
  const n = Math.round((x1 - x0) / 0.13);
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n;
    box([x - 0.01, x + 0.01], [0, 0.98], [Z - 0.01, Z + 0.01], iron);
    slab([[x - 0.025, 0.98], [x + 0.025, 0.98], [x, 1.08]], [Z - 0.01, Z + 0.01], iron);
  }
};
const post = (c: number) => {
  for (const dx of [-0.12, 0.09]) for (const dz of [-0.12, 0.09]) box([c + dx, c + dx + 0.03], [0, 1.12], [Z + dz, Z + dz + 0.03], iron);
  for (const y of [0, 0.1, 0.95, 1.1]) box([c - 0.13, c + 0.13], [y, y + 0.03], [Z - 0.13, Z + 0.13], iron);
  for (let y = 0.13; y < 0.9; y += 0.205)
    for (const z of [Z - 0.11, Z + 0.1])
      slab([[c, y], [c + 0.09, y + 0.1], [c, y + 0.2], [c - 0.09, y + 0.1]], [z, z + 0.015], iron, [[[c, y + 0.035], [c + 0.06, y + 0.1], [c, y + 0.165], [c - 0.06, y + 0.1]]]);
  slab([[c - 0.09, 1.13], [c + 0.09, 1.13], [c + 0.03, 1.22], [c + 0.05, 1.28], [c, 1.38], [c - 0.05, 1.28], [c - 0.03, 1.22]], [Z - 0.03, Z + 0.03], iron);
};
rail(0, 2.17);
rail(3.92, W);
post(2.3);
post(3.78);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
