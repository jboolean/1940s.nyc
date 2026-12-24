/** Block 35 lot 14: brick, three windows a floor, over a stone-piered shopfront with a basement entry. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [218 + px / 1.4151, 92 + py / 1.4151];
const W = 6.5;
const TOP = 14.7;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00035_0014',
    start: [23, 2.1, 14.2],
    pairs: [
      at(0, 0, 0, 278, 1050),
      at(0, 14.7, 0, 280, 300),
      at(6.5, 14.7, 0, 490, 162),
      at(6.5, 0, 0, 506, 1072),
    ],
    masks: [
      // Sky.
      [seen(-30, -30), seen(384, -30), seen(384, 84), seen(95, 266), seen(68, 272), seen(35, 300), seen(-30, 335)],
      // The neighbour's fire escape.
      [seen(-10, 665), seen(70, 652), seen(153, 645), seen(156, 718), seen(110, 738), seen(40, 768), seen(-10, 778)],
      // The car.
      [seen(-10, 1250), seen(55, 1260), seen(100, 1305), seen(150, 1335), seen(150, 1358), seen(80, 1362), seen(80, 1440), seen(-10, 1440)],
      // The board and its pointer.
      [seen(76, 1357), seen(205, 1349), seen(206, 1320), seen(224, 1301), seen(244, 1322), seen(245, 1347), seen(419, 1341), seen(419, 1412), seen(78, 1427)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, sash } = h;

// Upper windows: each floor's height, and each window's blind grey and shade.
const COLS: Spot[] = [
  [0.45, 1.55],
  [2.66, 3.76],
  [4.9, 5.98],
];
const FLOORS: { y: Spot; x?: Spot[]; panes: [number, number][] }[] = [
  { y: [4.68, 6.93], x: [[0.5, 1.57], [2.66, 3.75], [4.96, 6.02]], panes: [[105, 0.25], [85, 0.1], [130, 0.35]] },
  { y: [8.18, 9.88], panes: [[115, 0.3], [185, 0.6], [150, 0.55]] },
  { y: [10.9, 12.6], panes: [[110, 0.3], [130, 0.5], [125, 0.5]] },
];
for (const f of FLOORS) {
  (f.x ?? COLS).forEach(([a, b], i) => {
    const o = block([a, b], f.y);
    openings.push(o);
    reveal(o, [-0.2, 0]);
    const [blind, shade] = f.panes[i];
    sash([a, b], f.y, -0.2, { glass: 62, wood: 125, blind, shade });
    box([a - 0.16, b + 0.16], [f.y[1], f.y[1] + 0.22], [0, 0.07]);
    box([a - 0.14, b + 0.14], [f.y[0] - 0.13, f.y[0]], [0, 0.14]);
  });
}

// The signs.
slab([[0.47, 12.24], [1.57, 11.86], [1.57, 10.93], [0.5, 11.3]], [0, 0.04]);
box([3.54, 4.43], [2.58, 3.11], [-0.05, 0]);
box([5.23, 5.92], [2.43, 2.92], [-0.05, 0]);

// The cornice over the ground floor.
run([[0, 4.05], [0.08, 4.1], [0.1, 4.3], [0.22, 4.42], [0.24, 4.52], [0, 4.58]], [0, W]);
box([0, W], [3.6, 4.05], [0, 0.08]);

// Door.
const door = block([0.7, 1.76], [0.2, 3.58]);
openings.push(door);
reveal(door, [-0.6, 0]);
face(door, -0.6);
box([0.7, 1.76], [0, 0.2], [0, 0.2]);

// Shop windows.
const SHOPS: Spot[] = [[2.4, 4.18], [4.42, 6.18]];
for (const [a, b] of SHOPS) {
  const o = block([a, b], [1.76, 3.52]);
  openings.push(o);
  reveal(o, [-0.18, 0]);
  sash([a, b], [1.76, 3.52], -0.18, { glass: 58, wood: 95, blind: 90, shade: 0 });
}
box([2.38, 6.2], [1.62, 1.76], [0, 0.12]);

// Basement ways.
const WAYS: Spot[] = [[2.68, 3.78], [4.6, 5.7]];
for (const [a, b] of WAYS) {
  const o = block([a, b], [0.05, 1.48]);
  openings.push(o);
  reveal(o, [-0.6, 0]);
  face(o, -0.6);
}

// Stone piers with capitals.
const PIERS: Spot[] = [[0, 0.68], [1.82, 2.36], [6.2, W]];
for (const [a, b] of PIERS) {
  box([a, b], [0, 3.38], [0, 0.12]);
  box([a - (a ? 0.05 : 0), b + (b < W ? 0.05 : 0)], [3.38, 3.6], [0, 0.18]);
}

// The top: stone band, rosettes, dentil course and coping.
run([[0, 13.24], [0.1, 13.28], [0.1, 13.5], [0.2, 13.58], [0.22, 13.7], [0, 13.72]], [0.2, 6.1]);
for (const x of [1.0, 3.19, 5.38]) {
  box([x - 0.36, x + 0.36], [13.82, 14.3], [0, 0.04]);
  slab(
    Array.from({ length: 12 }, (_, k): [number, number] => [
      x + 0.23 * Math.cos((k * Math.PI) / 6),
      14.05 + 0.23 * Math.sin((k * Math.PI) / 6),
    ]),
    [0.04, 0.1]
  );
}
for (let x = 0.08; x < 6.05; x += 0.2) box([x, x + 0.11], [14.38, 14.52], [0, 0.12]);
run([[0, 14.52], [0.16, 14.55], [0.18, 14.68], [0, 14.7]], [0, W]);
box([0, W], [14.7, 14.85], [-0.2, 0.2]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
