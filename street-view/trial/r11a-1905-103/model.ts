/** House r11a-1905-103: brownstone, high stoop on the left, beauty shop below the parlour. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker, type Spot, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 4.9;
const TOP = 15.4;

const seen = (px: number, py: number): [number, number] => [133 + px / 2.052, 361 + py / 2.052];
const mask = (...p: [number, number][]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01905_0003',
    start: [9.2, 1.7, 36.8],
    pairs: [
      at(0, 0, 0, 193, 1012),
      at(0, 15.4, 0, 196, 440),
      at(4.9, 15.4, 0, 385, 431),
      at(4.9, 0, 0, 381, 1008),
    ],
    masks: [
      // sky
      mask([0, 0], [640, 0], [640, 135], [524, 135], [524, 118], [120, 150], [120, 180], [0, 180]),
      // car
      mask([0, 1230], [40, 1235], [100, 1290], [150, 1385], [140, 1420], [60, 1440], [0, 1470]),
      // neighbour's bay and shopfront
      mask([455, 732], [560, 732], [560, 1325], [465, 1325], [465, 1075], [450, 1025], [458, 1005]),
      // board
      mask([318, 1385], [640, 1378], [640, 1499], [318, 1499]),
    ],
    levels: [17, 199],
  },
];

const h = maker();
const { openings, box, run, reveal, face, slab, window, sill, sash } = h;

// Upper two storeys.
for (const [c, hw] of [
  [1.04, 0.5],
  [3.2, 0.5],
] as const) {
  window(c, hw, 0.1, [11.1, 13.25, 13.25], -0.18, 120);
}
for (const c of [0.98, 3.17]) window(c, 0.5, 0.1, [7.5, 9.85, 9.85], -0.18, 110);

// Lintel hoods.
for (const [x0, x1, y] of [
  [0.42, 2.17, 13.52],
  [2.62, 4.38, 13.62],
  [0.35, 2.12, 10.0],
  [2.55, 4.35, 10.08],
] as const) {
  run([[0, y], [0.1, y + 0.03], [0.12, y + 0.12], [0.22, y + 0.17], [0.22, y + 0.26], [0, y + 0.3]], [x0, x1], { tint: 75 });
}
for (const x of [1.04, 3.2]) sill(x - 0.6, x + 0.6, 11.07);

// String course.
run([[0, 10.8], [0.1, 10.85], [0.12, 10.98], [0, 11.02]], [0, W], { tint: 75 });

// Cornice parapet.
run([[0, 14.22], [0.1, 14.27], [0.12, 14.4], [0, 14.44]], [0, W], { tint: 100 });
box([0, W], [14.44, 15.15], [0, 0.08], {});
for (const x of [0.06, 2.22, 2.6, 4.66]) box([x, x + 0.18], [14.44, 15.15], [0.08, 0.16], {});
run([[0, 15.12], [0.2, 15.18], [0.3, 15.3], [0.3, 15.42], [0, 15.46]], [-0.02, W + 0.02], { tint: 110, sky: 190 });

// Door hood cornice and parlour cornice.
run([[0, 5.9], [0.15, 5.98], [0.35, 6.18], [0.38, 6.32], [0, 6.38]], [-0.05, 2.1], { tint: 90 });
run([[0, 5.95], [0.08, 6.0], [0.18, 6.22], [0, 6.28]], [2.1, W], { tint: 90 });

// Entrance: deep doorway with two dark leaves.
const doorway = block([0.33, 1.62], [2.7, 5.55]);
openings.push(doorway);
reveal(doorway, [-0.35, 0], { tint: 70 });
face(doorway, -0.35, {});
for (const x of [0.12, 1.68]) {
  box([x, x + 0.2], [2.7, 5.9], [0, 0.14], {});
  box([x - 0.02, x + 0.22], [5.15, 5.9], [0.14, 0.3], {});
}

// Parlour windows.
for (const c of [2.82, 3.98]) window(c, 0.43, 0.08, [3.35, 5.7, 5.7], -0.18, 100);
sill(2.3, 4.5, 3.3);

// Shop sign and the hanging signs.
box([2.1, 4.35], [2.6, 3.12], [0, 0.14], {});
box([3.15, 3.95], [4.0, 4.85], [0.75, 0.85], {});
box([3.0, 4.1], [4.85, 5.05], [0.65, 0.95], {});
box([3.05, 4.1], [4.93, 4.98], [0, 0.65], { tint: 60 });
box([0.35, 1.5], [5.4, 5.95], [0.4, 0.9], {});
box([0.75, 1.35], [5.95, 6.75], [0.45, 0.65], {});

// Basement windows.
const low: Spot[][] = [];
for (const [x0, x1] of [
  [2.24, 3.02],
  [3.4, 4.24],
]) {
  const hole = block([x0, x1], [0.4, 1.95]);
  low.push(hole);
  reveal(hole, [-0.18, 0], { tint: 70 });
  face(hole, -0.18, {});
}
// Areaway door under the stoop.
const under = block([1.4, 1.85], [0, 1.8]);
low.push(under);
reveal(under, [-0.4, 0], { tint: 40 });
face(under, -0.4, { tint: 30 });

face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);
body(h, W, TOP);

stoop(h, { left: 0.15, width: 1.55, landing: 2.7, steps: 13, run: 0.27, edge: 0.6, sides: 'parapet' });

// Area kerb and rail.
box([2.7, 3.9], [0, 0.45], [1.7, 1.95], {  tint: 120 });
box([3.55, 3.95], [0.45, 0.75], [1.7, 1.95], { tint: 125 });

export const build = (kit: Kit) => house(kit, h, photos);
