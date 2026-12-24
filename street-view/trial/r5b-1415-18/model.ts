/** Block 1415 lot 18: a narrow brick house of paired casements over Lloyds Furniture. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [238 + px / 1.3575, 72 + py / 1.3575];
const W = 6.6;
const TOP = 16.9;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01415_0018',
    start: [3, 0.6, 20.2],
    pairs: [
      at(0, 0, 0, 298, 1097),
      at(0, 16.9, 0, 355, 142),
      at(6.6, 16.9, 0, 703, 148),
      at(6.6, 0, 0, 728, 1097),
    ],
    masks: [
      // The sky.
      [seen(100, -50), seen(700, -50), seen(700, 102), seen(631, 101), seen(160, 92), seen(100, 92)],
      // The board and its pointer.
      [seen(272, 1388), seen(432, 1388), seen(432, 1355), seen(449, 1335), seen(466, 1355), seen(466, 1388), seen(621, 1398), seen(621, 1475), seen(272, 1470)],
    ],
    levels: [3, 235],
  },
];

const h = maker();
const { openings, box, reveal, face, run } = h;

// The casements: three lights at the left, two at the right.
const FLOORS: Spot[] = [
  [6.91, 8.7],
  [10.4, 12.18],
  [13.48, 15.08],
];
const WINDOWS: { x: Spot; bars: number[] }[] = [
  { x: [0.72, 3.23], bars: [1.56, 2.4] },
  { x: [4.28, 5.95], bars: [5.12] },
];
for (const [foot, top] of FLOORS)
  for (const { x, bars } of WINDOWS) {
    const o = block(x, [foot, top]);
    openings.push(o);
    reveal(o, [-0.18, 0]);
    face(o, -0.18);
    for (const b of bars) box([b - 0.04, b + 0.04], [foot, top], [-0.18, -0.11]);
    box([x[0], x[0] + 0.06], [foot, top], [-0.18, -0.12]);
    box([x[1] - 0.06, x[1]], [foot, top], [-0.18, -0.12]);
    box(x, [top - 0.06, top], [-0.18, -0.12]);
    box(x, [foot, foot + 0.06], [-0.18, -0.12]);
  }
// The casement swung open.
box([1.57, 1.62], [6.95, 8.66], [-0.14, 0.6]);

// The stone sills, and the course under the lowest windows.
for (const y of [10.4, 13.48]) {
  box([0.63, 3.3], [y - 0.14, y], [0, 0.14]);
  box([4.19, 6.04], [y - 0.14, y], [0, 0.14]);
}
box([0, W], [6.77, 6.91], [0, 0.14]);

// The stone frieze and the parapet's moulding and coping.
box([0, W], [15.11, 15.54], [0, 0.03]);
run(
  [
    [0, 15.66],
    [0.1, 15.72],
    [0.13, 15.86],
    [0.24, 15.92],
    [0.24, 16.05],
    [0, 16.09],
  ],
  [0, W]
);
box([0, W], [16.8, TOP], [0, 0.07]);

// The wide second-floor window.
const wide = block([0.58, 6.04], [3.52, 5.5]);
openings.push(wide);
reveal(wide, [-0.2, 0]);
face(wide, -0.2);
for (const [a, b] of [
  [1.64, 1.78],
  [4.83, 4.98],
])
  box([a, b], [3.52, 5.5], [-0.2, -0.06]);
box([0.58, 6.04], [5.42, 5.5], [-0.2, -0.08]);
box([0.52, 6.1], [3.4, 3.52], [0, 0.1]);

// The stone frame of the two lower floors.
box([0, 0.52], [0, 5.52], [0, 0.07]);
box([6.08, W], [0, 5.52], [0, 0.07]);
box([0, W], [5.52, 5.82], [0, 0.09]);
box([0, W], [5.82, 5.89], [0, 0.14]);

// The sign board and the rod of the awning.
box([0.52, 6.08], [2.4, 3.34], [0, 0.18]);
box([0.52, 4.95], [2.3, 2.37], [0, 0.22]);

// The shop: door, display window over its bulkhead, door.
for (const [x, y, z] of [
  [[0.55, 1.55], [0.08, 2.4], -0.6],
  [[1.55, 4.75], [0.5, 2.4], -0.18],
  [[4.75, 6.02], [0.22, 2.4], -0.6],
] as [Spot, Spot, number][]) {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
}
box([1.53, 4.77], [0.42, 0.5], [0, 0.12]);
box([1.55, 4.75], [0, 0.42], [0, 0.06]);
box([1.55, 1.95], [0.5, 2.3], [-0.18, -0.12]);
box([4.4, 4.75], [0.5, 2.3], [-0.18, -0.12]);
box([4.8, 6.02], [0, 0.22], [-0.6, 0.08]);
box([0.55, 1.55], [0, 0.08], [-0.6, 0.02]);

// The hanging sign on its bracket, at the left pier.
box([0.14, 0.22], [2.9, 4.4], [0.2, 0.85]);
box([0.16, 0.2], [4.52, 4.56], [0, 0.9], { tint: 40 });

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
