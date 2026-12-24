/** Block 35 lot 15: a corner brick house on Front Street, stone-piered ground floor. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [383 + px / 1.2438, 50 + py / 1.2438];
const W = 7;
const TOP = 16.7;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00035_0015',
    start: [-8.4, 2.4, 15.7],
    pairs: [
      at(0, 0, 0, 482, 1176),
      at(0, 16.7, 0, 443, 120),
      at(7, 16.7, 0, 765, 233),
      at(7, 0, 0, 853, 1128),
    ],
    masks: [
      // The sky.
      [
        seen(-40, -60), seen(700, -60), seen(645, 5), seen(440, 190), seen(400, 160),
        seen(340, 155), seen(95, 75), seen(90, 45), seen(55, 45), seen(50, 80), seen(-40, 180),
      ],
      // The neighbour's fire escape.
      [seen(396, 590), seen(450, 570), seen(659, 610), seen(659, 690), seen(625, 720), seen(410, 690)],
      // The board and its pointer.
      [
        seen(-20, 1420), seen(70, 1412), seen(85, 1372), seen(105, 1410), seen(262, 1402),
        seen(265, 1520), seen(-20, 1520),
      ],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sill } = h;

/** A window: the hole, its reveal, and the glass set back with the photo. */
const hole = (x: Spot, y: Spot, z = -0.2) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
  return o;
};
/** Stone lintel and sill. */
const dress = (a: number, b: number, foot: number, top: number) => {
  box([a - 0.12, b + 0.12], [top, top + 0.23], [0, 0.05]);
  sill(a - 0.08, b + 0.08, foot);
};

const upper: [Spot, Spot][] = [
  // Top floor.
  [[0.62, 1.78], [12.18, 14.22]],
  [[2.27, 4.6], [12.18, 14.25]],
  [[5.1, 6.3], [12.18, 14.22]],
  // Third.
  [[0.65, 1.8], [9.13, 11.27]],
  [[2.85, 4.0], [9.13, 11.27]],
  [[5.1, 6.27], [9.13, 11.27]],
  // Second.
  [[0.68, 1.8], [5.2, 7.85]],
  [[2.88, 4.02], [5.2, 7.85]],
  [[5.12, 6.25], [5.2, 7.85]],
];
for (const [x, y] of upper) {
  hole(x, y);
  dress(x[0], x[1], y[0], y[1]);
}

// The shop windows, the basement grille and the door.
for (const x of [[0.57, 2.15], [2.9, 4.38]] as Spot[]) {
  hole(x, [1.6, 3.9]);
  box([x[0] - 0.1, x[1] + 0.1], [1.45, 1.6], [0, 0.12]);
}
hole([0.97, 4.18], [-0.05, 1.05], -0.15);
for (let x = 1.1; x < 4.15; x += 0.2)
  box([x, x + 0.035], [0, 1.03], [-0.06, -0.025]);
const door = hole([5.0, 6.7], [0.66, 3.95], -0.55);
void door;

// Low steps to the door.
for (let i = 0; i < 3; i++)
  box([4.95, 6.95], [i * 0.22, (i + 1) * 0.22], [0, 0.75 - i * 0.25]);

// The stone piers with their capitals.
for (const [a, b] of [[0, 0.52], [2.33, 2.83], [4.46, 4.98], [6.7, 7]] as Spot[]) {
  box([a, b], [0, 0.6], [0, 0.13]);
  box([a, b], [0.6, 3.68], [0, 0.09]);
  box([a - (a > 0 ? 0.06 : 0), b + (b < W ? 0.06 : 0)], [3.68, 3.9], [0, 0.16]);
}
// The stone band and its cornice.
box([0, W], [3.9, 4.62], [0, 0.08]);
run(
  [[0, 4.6], [0.1, 4.64], [0.14, 4.76], [0.24, 4.82], [0.24, 4.9], [0, 4.96]],
  [0, W]
);

// The plain parapet's courses.
box([0.35, 6.6], [15.1, 15.18], [0, 0.04]);
box([0.35, 6.65], [15.6, 15.74], [0, 0.07]);
box([0.3, 6.7], [16.25, 16.4], [0, 0.07]);
box([0, W], [16.55, 16.75], [0, 0.18]);

// The fire escape, running on to the neighbour.
const iron = { hidden: true, tint: 40 };
for (let z = 0.08; z < 0.8; z += 0.12) box([4.85, W], [9.2, 9.24], [z, z + 0.04], iron);
box([4.85, W], [9.16, 9.25], [0.78, 0.82], iron);
box([4.85, W], [10.25, 10.3], [0.78, 0.82], iron);
box([4.85, 4.89], [10.25, 10.3], [0, 0.8], iron);
box([4.85, 4.89], [9.16, 9.25], [0, 0.8], iron);
for (let x = 4.85; x < W; x += 0.17) box([x, x + 0.022], [9.2, 10.27], [0.79, 0.81], iron);
for (let z = 0.15; z < 0.75; z += 0.17) box([4.86, 4.88], [9.2, 10.27], [z, z + 0.022], iron);
for (const x of [5.0, 6.75])
  run([[0, 8.55], [0.04, 8.55], [0.75, 9.18], [0.69, 9.18]], [x, x + 0.035], iron);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
