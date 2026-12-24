/** Block 821 lot 34: old painted-brick house over a raised shopfront, stoop at the left. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [163 + px / 1.7564, 418 + py / 1.7564];
const W = 7.6;
const TOP = 12.7;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00821_0034',
    start: [4.5, 1.7, 23.7],
    pairs: [
      at(0, 0, 0, 223, 1192),
      at(0, 12.7, 0, 254, 488),
      at(7.6, 12.7, 0, 652, 488),
      at(7.6, 0, 0, 678, 1192),
    ],
    masks: [
      // The sky.
      [seen(150, -30), seen(870, -30), seen(870, 42), seen(150, 42)],
      // The truck at the right and the board.
      [seen(440, 1362), seen(445, 1300), seen(462, 1245), seen(490, 1232), seen(680, 1236), seen(690, 1180), seen(708, 1160), seen(712, 1085), seen(830, 1085), seen(828, 985), seen(858, 918), seen(1040, 912), seen(1040, 1540), seen(236, 1540), seen(246, 1366)],
      // The truck at the left.
      [seen(-30, 940), seen(104, 948), seen(124, 1010), seen(118, 1090), seen(104, 1310), seen(88, 1395), seen(-30, 1420)],
      // The rail and post of the stoop.
      [seen(226, 1378), seen(228, 1225), seen(266, 1078), seen(284, 1082), seen(286, 1378)],
    ],
    levels: [9, 198],
  },
];

const h = maker();
const { openings, box, run, reveal, face, band } = h;

const hole = (x: Spot, y: Spot, z: number) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
};
// The top floor, under segmental hoods with ears.
for (const [a, b] of [[0.75, 1.85], [3.04, 4.14], [5.44, 6.53]] as Spot[]) {
  const o = arched(a, b, 10.2, 11.8, 11.95);
  openings.push(o);
  reveal(o, [-0.18, 0]);
  face(o, -0.18);
  box([a, b], [10.95, 11.02], [-0.18, -0.12]);
  band([a, b], 11.85, 12.0, 0.2, [0, 0.12]);
  box([a - 0.13, a + 0.02], [11.83, 12.07], [0, 0.13]);
  box([b - 0.02, b + 0.13], [11.83, 12.07], [0, 0.13]);
  box([a - 0.1, b + 0.08], [10.05, 10.2], [0, 0.14]);
}
// The second floor, under flat hoods.
for (const [a, b] of [[0.72, 1.81], [3.04, 4.14], [5.47, 6.58]] as Spot[]) {
  hole([a, b], [6.68, 8.72], -0.18);
  box([a, b], [7.63, 7.7], [-0.18, -0.12]);
  box([a - 0.08, b + 0.08], [8.74, 8.92], [0, 0.06]);
  run([[0, 8.92], [0.1, 8.94], [0.18, 9.02], [0.18, 9.08], [0, 9.12]], [a - 0.15, b + 0.15]);
}

// The cornice of the shopfront.
box([0, W], [5.72, 6.2], [0, 0.08]);
run([[0, 6.15], [0.12, 6.18], [0.18, 6.3], [0.32, 6.4], [0.34, 6.52], [0, 6.6]], [-0.02, W + 0.02]);

// The entrance.
const LAND = 1.8;
hole([0.08, 1.44], [LAND, 5.7], -0.9);
// The pilasters.
box([1.46, 1.7], [0, 5.72], [0, 0.1]);
box([1.43, 1.73], [5.5, 5.72], [0, 0.14]);
box([7.5, W], [0, 5.72], [0, 0.08]);
// The shop window with its bars.
hole([1.72, 7.5], [2.17, 5.7], -0.16);
box([1.72, 7.5], [4.76, 4.84], [-0.16, -0.04]);
for (const x of [3.02, 6.22]) box([x - 0.035, x + 0.035], [2.17, 5.7], [-0.16, -0.04]);
box([4.58, 4.62], [2.17, 4.76], [-0.16, -0.12]);
box([1.7, 7.52], [2.03, 2.17], [0, 0.14]);
// The way to the basement, and the panels under the window.
hole([1.75, 3.08], [0, 1.1], -0.6);
box([1.75, 3.08], [1.5, 1.92], [0, 0.04]);
box([3.12, 3.28], [0, 2.03], [0, 0.08]);
const plain = { hidden: true, tint: 42 };
box([3.28, 7.5], [0, 2.03], [0, 0.03], plain);
box([3.28, 7.5], [0, 0.25], [0, 0.08], plain);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The plain boxed cornice.
box([0, W], [12.62, 13.0], [0, 0.07]);
run([[0, 12.98], [0.46, 13.0], [0.46, 13.2], [0.54, 13.28], [0.58, 13.4], [0, 13.5]], [0, W]);
// The drain pipe.
box([7.44, 7.54], [6.6, 12.5], [0.03, 0.12]);

// The stoop.
const iron = { hidden: true, tint: 88 };
const RUN = 0.27;
for (let i = 0; i < 8; i++) {
  const y = LAND - i * 0.225;
  const z = 0.35 + i * RUN;
  box([0.05, 1.5], [0, y - 0.04], [i ? z - RUN : 0, z - 0.03], { hidden: true, tint: 66 });
  box([0.03, 1.52], [y - 0.04, y], [i ? z - RUN - 0.03 : 0, z], { hidden: true, tint: 92 });
}
const END = 0.35 + 7 * RUN;
for (const x of [0.08, 1.5]) {
  run([[0.2, 2.68], [0.2, 2.74], [END, 1.12], [END, 1.06]], [x - 0.025, x + 0.025], iron);
  box([x - 0.02, x + 0.02], [LAND, 2.72], [0.18, 0.22], iron);
  box([x - 0.05, x + 0.05], [0, 1.16], [END - 0.05, END + 0.05], iron);
  box([x - 0.07, x + 0.07], [1.16, 1.22], [END - 0.07, END + 0.07], iron);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
