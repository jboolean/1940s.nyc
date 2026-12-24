/** Block 35 lot 15: corner brick loft, narrow front on a stone-pier ground floor, fire escape at the third floor. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [382 + px / 1.2356, 42 + py / 1.2356];
const W = 7;
const TOP = 16.8;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00035_0015',
    start: [-8.5, 2.1, 15.5],
    pairs: [
      at(0, 0, 0, 482, 1176),
      at(0, 16.8, 0, 442, 112),
      at(7, 16.8, 0, 762, 230),
      at(7, 0, 0, 853, 1130),
    ],
    masks: [
      // The sky.
      [seen(-30, -30), seen(690, -30), seen(690, 222), seen(470, 213), seen(77, 80), seen(-30, 140)],
      // The fire escape.
      [seen(395, 578), seen(470, 572), seen(560, 596), seen(560, 690), seen(500, 718), seen(410, 696)],
      // The board and its pointer.
      [seen(-30, 1420), seen(70, 1410), seen(88, 1372), seen(106, 1410), seen(264, 1400), seen(264, 1530), seen(-30, 1530)],
    ],
    levels: [6, 184],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;

const hole = (x: Spot, y: Spot, z: number) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  return o;
};
const win = (x: Spot, y: Spot, photo = true) => {
  const o = hole(x, y, -0.2);
  if (photo) face(o, -0.2);
  else sash(x, y, -0.2, { glass: 75, wood: 85, blind: 150, shade: 0 });
  // Lintel and sill.
  box([x[0] - 0.12, x[1] + 0.12], [y[1] + 0.02, y[1] + 0.25], [0, 0.05]);
  box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.17, y[0]], [0, 0.13]);
};

// Top floor, with the wide centre window.
win([0.63, 1.8], [12.18, 14.22]);
win([2.29, 4.63], [12.22, 14.25]);
win([5.14, 6.34], [12.22, 14.26]);
// Third floor.
win([0.66, 1.81], [9.17, 11.21]);
win([2.87, 4.03], [9.17, 11.21]);
win([5.14, 6.33], [9.18, 11.23], false);
// Second floor.
win([0.69, 1.81], [5.19, 7.78]);
win([2.89, 4.01], [5.19, 7.78]);
win([5.15, 6.3], [5.19, 7.78]);

// Ground floor windows.
const SHOPS: Spot[] = [
  [0.58, 2.33],
  [2.88, 4.46],
];
for (const x of SHOPS) {
  face(hole(x, [1.6, 4.0], -0.25), -0.25);
  box([x[0] - 0.1, x[1] + 0.1], [1.43, 1.6], [0, 0.14]);
}
// The door, up three steps.
const DOOR = 0.66;
face(hole([5.0, 6.66], [DOOR, 4.0], -0.6), -0.6);
for (let i = 0; i < 3; i++)
  box([4.95, 6.75], [0, DOOR - i * 0.22], [0, 0.28 + i * 0.3]);

// The stone piers with plinths and capitals.
const PIERS: Spot[] = [
  [0, 0.56],
  [2.35, 2.86],
  [4.48, 4.98],
  [6.68, W],
];
for (const [a, b] of PIERS) {
  box([a, b], [0, 0.65], [0, 0.14]);
  box([a, b], [0.65, 3.83], [0, 0.08]);
  box([a, b], [3.83, 4.0], [0, 0.15]);
}

// The basement grille.
const low = block([1.0, 4.17], [0.02, 1.08]);
reveal(low, [-0.2, 0]);
face(low, -0.2);
for (let x = 1.1; x < 4.15; x += 0.17) box([x, x + 0.03], [0.02, 1.08], [-0.03, 0]);

// The cornice over the ground floor.
run([[0, 4.55], [0.08, 4.6], [0.12, 4.75], [0.22, 4.82], [0.22, 4.93], [0, 4.98]], [0, W]);

// The panelled parapet and its coping.
box([0.38, 6.68], [15.05, 15.55], [0, 0.04]);
box([0.38, 6.72], [15.58, 15.72], [0, 0.11]);
box([0.38, 6.68], [15.75, 16.35], [0, 0.04]);
box([0.38, 6.7], [16.35, 16.46], [0, 0.09]);
run([[0, 16.62], [0.16, 16.68], [0.2, 16.82], [0, 16.86]], [0, W]);
box([-0.02, 0.3], [16.8, 17.3], [-0.3, 0.05]);

face(block([0, W], [0, TOP]), 0, {}, [...openings, low]);

// The fire escape at the third floor.
const iron = { hidden: true, tint: 55 };
const Y = 9.05;
const OUT = 0.8;
for (let z = 0.08; z < OUT; z += 0.12) box([4.85, W], [Y, Y + 0.03], [z, z + 0.04], iron);
box([4.85, W], [Y - 0.05, Y + 0.05], [OUT - 0.04, OUT], iron);
box([4.85, W], [Y + 0.98, Y + 1.03], [OUT - 0.04, OUT], iron);
for (let x = 4.85; x <= W; x += 0.17) box([x, x + 0.025], [Y, Y + 1], [OUT - 0.03, OUT - 0.005], iron);
for (const x of [4.85, 6.95]) {
  box([x, x + 0.04], [Y + 0.98, Y + 1.03], [0, OUT], iron);
  box([x, x + 0.04], [Y - 0.05, Y], [0, OUT], iron);
  run([[0, Y - 0.6], [0.04, Y - 0.6], [OUT, Y - 0.04], [OUT - 0.06, Y - 0.04]], [x, x + 0.04], iron);
}

// The drain pipe at the right.
box([6.98, 7.08], [0.5, 16.6], [0.04, 0.14]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
