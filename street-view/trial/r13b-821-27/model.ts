/** Block 821 lot 27: narrow loft of seven floors, bands of five windows, gabled parapet, hanging sign. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [230 + px / 1.2195, 102 + py / 1.2195];
const W = 7.6;
const TOP = 26.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00821_0027',
    start: [11.4, 0.6, 19.7],
    pairs: [
      at(0, 0, 0, 290, 1252),
      at(0, 26.5, 0, 346, 254),
      at(7.6, 26.5, 0, 594, 172),
      at(7.6, 0, 0, 684, 1252),
    ],
    masks: [
      // The sky and the wall behind the gable.
      [seen(120, 180), seen(172, 162), seen(293, 89), seen(388, 68), seen(440, 52), seen(440, -30), seen(120, -30)],
      // The cars and the board.
      [seen(-30, 1375), seen(80, 1372), seen(110, 1326), seen(185, 1312), seen(280, 1314), seen(330, 1334), seen(362, 1364), seen(392, 1376), seen(468, 1372), seen(660, 1368), seen(660, 1530), seen(-30, 1530)],
    ],
    levels: [29, 204],
  },
];

const h = maker();
const { openings, box, run, reveal, face, slab } = h;

// Five floors of window bands between piers: x, y, the posts, the meeting rail.
const FLOORS: [Spot, Spot, number[], number][] = [
  [[1.03, 6.84], [7.8, 9.78], [2.17, 3.32, 4.55, 5.75], 8.6],
  [[1.03, 6.86], [11.0, 13.22], [2.18, 3.37, 4.6, 5.8], 12.05],
  [[1.03, 6.9], [14.4, 16.7], [2.22, 3.43, 4.63, 5.84], 15.35],
  [[1.03, 6.96], [17.88, 20.1], [2.22, 3.42, 4.63, 5.85], 18.95],
  [[1.02, 6.99], [21.75, 24.05], [2.19, 3.4, 4.65, 5.87], 22.7],
];
for (const [x, y, posts, rail] of FLOORS) {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [-0.25, 0]);
  face(o, -0.25);
  for (const p of posts) box([p - 0.1, p + 0.1], y, [-0.25, -0.1]);
  box(x, [rail - 0.03, rail + 0.03], [-0.25, -0.2]);
  box(x, [y[0] - 0.1, y[0]], [0, 0.07]);
}
// The framed relief panels between them.
for (const [a, b] of [[10.12, 10.74], [13.55, 14.08], [17.02, 17.6]] as Spot[]) {
  box([1.75, 6.14], [a, b], [0, 0.035]);
  box([1.75, 6.14], [b - 0.06, b], [0.035, 0.07]);
  box([1.75, 6.14], [a, a + 0.06], [0.035, 0.07]);
  for (const x of [2.68, 3.95, 5.18])
    slab([[x - 0.1, (a + b) / 2], [x, a + 0.08], [x + 0.1, (a + b) / 2], [x, b - 0.08]], [0.035, 0.08]);
}
// The cornice under the top floor, with its lozenges.
run([[0, 20.25], [0.2, 20.35], [0.24, 20.5], [0.24, 21.15], [0.62, 21.25], [0.66, 21.48], [0, 21.65]], [0.3, 7.4]);
for (const x of [1.45, 2.65, 3.85, 5.1, 6.35]) box([x - 0.38, x + 0.38], [20.55, 21.1], [0.24, 0.28]);
// The top: relief panel, keystone and corner strips.
box([2.05, 6.1], [24.95, 25.95], [0, 0.05]);
box([3.82, 4.25], [26.0, 26.65], [0, 0.14]);
box([0.12, 0.62], [23.0, 26.45], [0, 0.05]);
box([7.25, 7.55], [23.4, 26.7], [0, 0.05]);
const GABLE: Spot[] = [[0, 26.52], [0.65, 26.55], [0.65, 26.85], [1.5, 26.9], [4, 27.88], [6.6, 27.45], [W, 27.55]];
slab([[0, TOP], [W, TOP], ...GABLE.slice().reverse()], [-0.3, 0]);
for (let i = 2; i < GABLE.length - 1; i++) {
  const [a, y] = GABLE[i];
  const [b, z] = GABLE[i + 1];
  slab([[a, y - 0.08], [b, z - 0.08], [b, z + 0.04], [a, y + 0.04]], [-0.34, 0.08]);
}

// The cornice over the stone base.
run([[0, 7.05], [0.06, 7.08], [0.1, 7.25], [0.28, 7.38], [0.34, 7.6], [0, 7.7]], [-0.03, W + 0.03]);
// The wide second-floor window in three.
const wide = block([0.66, 7.03], [3.87, 6.58]);
openings.push(wide);
reveal(wide, [-0.22, 0]);
face(wide, -0.22);
for (const x of [2.72, 4.92]) box([x - 0.1, x + 0.1], [3.87, 6.58], [-0.22, -0.05]);
box([0.66, 7.03], [5.78, 5.92], [-0.22, -0.08]);
box([0.6, 7.1], [3.74, 3.87], [0, 0.1]);
box([0, W], [3.14, 3.24], [0, 0.07]);
box([0.6, 7.1], [6.58, 6.66], [0, 0.06]);
// The shopfront: door, window, door.
for (const [x, y, z] of [
  [[0.68, 1.68], [0, 3.0], -0.25],
  [[1.9, 5.6], [0.45, 3.0], -0.15],
  [[5.8, 6.92], [0, 2.96], -0.25],
] as [Spot, Spot, number][]) {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
}
box([0.68, 1.68], [2.02, 2.16], [-0.25, -0.15]);
box([5.8, 6.92], [2.0, 2.14], [-0.25, -0.15]);
box([1.88, 5.62], [0.36, 0.45], [0, 0.07]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The tall sign that hangs out at the right, on its rods.
const iron = { hidden: true, tint: 50 };
box([8.08, 8.18], [11.0, 24.9], [0.6, 2.6], { hidden: true, tint: 188 });
box([8.18, 8.2], [11.0, 24.9], [0.6, 2.6]);
for (const y of [11.6, 16, 20.5, 24.5]) {
  box([8.11, 8.15], [y, y + 0.05], [0, 0.6], iron);
  box([7.5, 8.15], [y, y + 0.05], [0, 0.05], iron);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
