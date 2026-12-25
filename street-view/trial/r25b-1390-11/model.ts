/** Red brick, three windows wide, stone lintels, pedimented stone doorway at left. */
import type { Kit, Photo } from '../page.ts';
import { arc, block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 22.2;
const seen = (px: number, py: number): [number, number] => [227 + px / 1.3587, 61 + py / 1.3587];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01390_0011',
    start: [-23, 1.7, 20.4],
    pairs: [
      at(0, 0, 0, 307, 1085),
      at(0, 22.2, 0, 287, 131),
      at(7.6, 22.2, 0, 470, 260),
      at(7.6, 0, 0, 506, 1062),
    ],
    masks: [
      // The sky.
      [seen(-60, -60), seen(0, 90), seen(80, 94), seen(328, 268), seen(328, 308), seen(344, 322), seen(338, 350), seen(460, 420), seen(460, -60)],
      // The car and the board.
      [seen(-60, 1340), seen(20, 1310), seen(45, 1275), seen(110, 1251), seen(215, 1250), seen(255, 1272), seen(290, 1308), seen(345, 1338), seen(368, 1385), seen(330, 1445), seen(330, 1520), seen(-60, 1520)],
      // Its aerial.
      [seen(92, 1262), seen(114, 1216), seen(121, 1218), seen(100, 1264)],
      // The window grille.
      [seen(240, 1212), seen(302, 1212), seen(302, 1318), seen(286, 1310), seen(240, 1262)],
    ],
    levels: [15, 159],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sill, sash } = h;

const win = (x0: number, x1: number, y0: number, y1: number, rows: number[], glass: number, blind: number, shade: number) => {
  const o = block([x0, x1], [y0, y1]);
  openings.push(o);
  reveal(o, [-0.2, 0], { tint: 165 });
  sash([x0, x1], [y0, y1], -0.2, { glass, wood: 60, blind, shade });
  for (let i = 1; i < 3; i += 1) {
    const x = x0 + ((x1 - x0) * i) / 3;
    box([x - 0.011, x + 0.011], [y0 + 0.06, y1 - 0.06], [-0.19, -0.165], { tint: 68 });
  }
  for (const y of rows) box([x0 + 0.06, x1 - 0.06], [y - 0.011, y + 0.011], [-0.19, -0.165], { tint: 68 });
};

[[0.68, 2.1], [3.07, 4.5], [5.47, 6.92]].forEach(([x0, x1], i) => {
  win(x0, x1, 17.6, 19.64, [18.95], 105, [125, 120, 122][i], [0.5, 0.45, 0.5][i]);
  win(x0 + 0.02, x1, 13.24, 15.64, [14.9, 13.8], 92, [120, 125, 110][i], [0.3, 0.2, 0.35][i]);
  win(x0 + 0.06, x1 + 0.04, 8.7, 11.11, [10.3, 9.3], 66, [85, 80, 82][i], [0.45, 0.5, 0.4][i]);
  win(x0 + 0.1, x1 + 0.08, 4.29, 6.99, [6.39, 5.36, 4.85], 58, [80, 72, 76][i], [0.25, 0.4, 0.45][i]);
  sill(x0 - 0.04, x1 + 0.16, 8.7);
  // Splayed stone lintels.
  for (const [y, top, d] of [[15.64, 15.95, 0], [11.11, 11.41, 0.05]])
    slab([[x0 + d, y], [x1 + d, y], [x1 + 0.22 + d, top], [x0 - 0.14 + d, top]], [0, 0.03]);
});
// The board in the lower sash of the third floor.
box([0.8, 2.08], [8.76, 9.8], [-0.19, -0.16], { tint: 150 });

// Stone courses.
box([0, W], [4.0, 4.27], [0, 0.06]);
box([0, W], [12.98, 13.15], [0, 0.04]);
box([0, W], [17.5, 17.58], [0, 0.04]);

// Cornice.
run([[0, 19.78], [0.07, 19.8], [0.1, 19.98], [0.06, 20.02], [0.06, 20.4], [0.14, 20.45], [0.2, 20.62], [0.3, 20.7], [0.34, 20.92], [0, 20.98]], [-0.02, W + 0.02]);
box([0, W], [22.1, 22.22], [0, 0.04]);

// The stone doorway: the car hides its foot, which wears the stone above.
const door = block([0.75, 2.3], [0.05, 2.7]);
openings.push(door);
reveal(door, [-0.5, 0.1], { tint: 125 });
face(door, -0.5, { hidden: true, tint: 38 });
for (const x of [0.98, 1.6]) box([x, x + 0.48], [0.3, 1.1], [-0.5, -0.48], { hidden: true, tint: 48 });
for (const x of [0.98, 1.6]) box([x, x + 0.48], [1.25, 2.45], [-0.5, -0.48], { hidden: true, tint: 48 });
for (const x of [[0.2, 0.75], [2.3, 2.85]] as [number, number][]) {
  box(x, [2.12, 3.35], [0, 0.1]);
  box(x, [0, 2.12], [0, 0.1], { hidden: true, tint: 168 });
  const inner = x[0] < 1 ? [x[1] - 0.2, x[1]] : [x[0], x[0] + 0.2];
  box([inner[0], inner[1]], [0.3, 2.12], [0.1, 0.13], { hidden: true, tint: 176 });
  box([x[0] - 0.03, x[1] + 0.03], [0, 0.3], [0, 0.15], { hidden: true, tint: 160 });
}
box([0.75, 2.3], [2.7, 3.35], [0, 0.1]);
run([[0, 3.35], [0.12, 3.37], [0.22, 3.48], [0.22, 3.56], [0, 3.58]], [0.02, 2.95]);
slab([[0.25, 3.56], [2.72, 3.56], [1.48, 4.12]], [0, 0.1]);
slab([[0.02, 3.54], [0.3, 3.54], [1.48, 4.06], [2.67, 3.54], [2.95, 3.54], [1.48, 4.24]], [0, 0.22]);
box([0.6, 2.45], [0, 0.05], [-0.5, 0.25], { hidden: true, tint: 115 });

// The ground window behind its iron grille.
win(3.55, 4.82, 0.75, 2.07, [], 45, 60, 0.3);
box([3.45, 4.95], [2.07, 2.3], [0, 0.04], { hidden: true, tint: 120 });
box([3.45, 4.95], [0.63, 0.75], [0, 0.1], { hidden: true, tint: 120 });
const iron = { hidden: true, tint: 32 };
const G0 = 3.42;
const G1 = 4.94;
for (const y of [0.68, 1.35, 2.0, 2.12]) {
  box([G0, G1], [y, y + 0.03], [0.22, 0.25], iron);
  for (const x of [G0, G1 - 0.03]) box([x, x + 0.03], [y, y + 0.03], [0, 0.25], iron);
}
for (let i = 0; i <= 12; i += 1) {
  const x = G0 + (i * (G1 - G0 - 0.02)) / 12;
  box([x, x + 0.02], [0.68, 2.14], [0.225, 0.245], iron);
}
const scroll = (c: number, y: number, r: number) =>
  slab([...arc(c - r, c + r, y, y + r), ...arc(c - r + 0.03, c + r - 0.03, y, y + r - 0.03).reverse()], [0.22, 0.245], iron);
for (const [c, r] of [[3.58, 0.12], [3.82, 0.15], [4.18, 0.24], [4.54, 0.15], [4.78, 0.12]]) {
  scroll(c, 2.14, r);
  scroll(c, 2.14, r * 0.5);
}
scroll(4.18, 2.37, 0.1);
box([4.17, 4.19], [2.14, 2.6], [0.22, 0.245], iron);

// The small second door in its stone frame.
const small = block([5.78, 6.94], [0.04, 2.07]);
openings.push(small);
reveal(small, [-0.4, 0], { tint: 150 });
face(small, -0.4, { hidden: true, tint: 40 });
for (const y of [[0.25, 0.9], [1.05, 1.85]] as [number, number][])
  for (const x of [5.95, 6.42]) box([x, x + 0.36], y, [-0.4, -0.38], { hidden: true, tint: 50 });
box([5.63, 5.78], [1.0, 2.24], [0, 0.05]);
box([5.63, 5.78], [0, 1.0], [0, 0.05], { hidden: true, tint: 160 });
box([6.94, 7.12], [0, 2.24], [0, 0.05]);
box([5.78, 6.94], [2.07, 2.24], [0, 0.05]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
