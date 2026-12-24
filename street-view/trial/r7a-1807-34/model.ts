/** Clapboard house, right-hand one in photo 1807_0133. */
import type { Kit } from '../page.ts';
import { block, fence, house, maker } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 5.1;
const TOP = 10;
const seen = (px: number, py: number): [number, number] => [
  500 + px / 1.9557,
  313 + py / 1.9557,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0133',
    start: [-6.5, 0.5, 21.6],
    pairs: [
      at(0, 0, 0, 573, 1000),
      at(0, 10, 0, 560, 383),
      at(5.1, 10, 0, 846, 408),
      at(5.1, 0, 0, 872, 1000),
    ],
    masks: [
      [
        seen(0, 0),
        seen(844, 0),
        seen(690, 160),
        seen(683, 170),
        seen(400, 138),
        seen(125, 112),
        seen(0, 100),
      ],
    ],
    levels: [0, 187],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill } = h;

// Upper floor: three windows, hoods and shutters.
for (const [c, half] of [
  [0.82, 0.43],
  [2.49, 0.42],
  [4.15, 0.41],
] as const) {
  window(c, half, 0.08, [6.7, 8.25, 8.25], -0.18, 110);
  sill(c - half - 0.08, c + half + 0.08, 6.68);
  run(
    [
      [0, 8.3],
      [0.08, 8.35],
      [0.1, 8.47],
      [0.18, 8.52],
      [0.18, 8.6],
      [0, 8.62],
    ],
    [c - 0.64, c + 0.64],
    { tint: 90 }
  );
}
for (const [a, b] of [
  [0.01, 0.39],
  [1.31, 1.69],
  [1.71, 2.07],
  [3.0, 3.38],
  [3.4, 3.73],
  [4.66, 5.04],
] as const)
  box([a, b], [6.7, 8.27], [0, 0.07], { tint: 75 });

// Parlour floor: two windows, shutters, and the door.
for (const c of [2.57, 4.25]) {
  window(c, 0.4, 0.08, [3.2, 5.15, 5.15], -0.18, 90);
  sill(c - 0.48, c + 0.48, 3.18);
}
for (const [a, b] of [
  [3.04, 3.46],
  [3.55, 3.83],
  [4.75, 5.07],
] as const)
  box([a, b], [3.2, 5.15], [0, 0.07], { tint: 45 });
const door = block([0.45, 1.5], [2.35, 5.45]);
openings.push(door);
reveal(door, [-0.3, 0], { tint: 60 });
face(door, -0.3, { tint: 55 });
box([0.33, 0.45], [2.35, 5.55], [0, 0.08], { tint: 60 });
box([1.5, 1.62], [2.35, 5.55], [0, 0.08], { tint: 60 });
box([0.33, 1.62], [5.45, 5.6], [0, 0.1], { tint: 60 });

// Porch hood with scalloped valance.
run(
  [
    [0, 6.45],
    [1.2, 6.05],
    [1.28, 5.98],
    [1.2, 5.75],
    [1.12, 5.72],
    [0, 5.9],
  ],
  [-0.08, 5.35],
  { tint: 80 }
);
for (let x = 0.02; x < 5.25; x += 0.235) {
  box([x, x + 0.17], [5.56, 5.75], [1.12, 1.15], { tint: 150 });
  box([x + 0.04, x + 0.13], [5.43, 5.56], [1.12, 1.15], { tint: 150 });
}

// Cornice, frieze panels and brackets.
run(
  [
    [0, 9.5],
    [0.1, 9.55],
    [0.1, 9.7],
    [0.3, 9.8],
    [0.45, 10.0],
    [0.45, 10.15],
    [0, 10.2],
  ],
  [0, W],
  { tint: 80 }
);
run(
  [
    [0, 9.05],
    [0.08, 9.08],
    [0.08, 9.15],
    [0, 9.18],
  ],
  [0, W],
  { tint: 90 }
);
for (const [a, b] of [
  [0.55, 2.35],
  [2.85, 4.5],
] as const)
  box([a, b], [9.22, 9.47], [0, 0.04], { tint: 140 });
for (const x of [0.33, 2.6, 4.77])
  run(
    [
      [0, 8.9],
      [0.12, 9.0],
      [0.15, 9.4],
      [0.35, 9.65],
      [0.4, 9.85],
      [0, 9.85],
    ],
    [x - 0.13, x + 0.13],
    { tint: 90 }
  );
box([2.4, 3.0], [10, 12.3], [-2.2, -1.6], { tint: 100 });
body(h, W, TOP);

// Basement door with iron grille.
const low = block([3.85, 4.65], [0.15, 2.05]);
openings.push(low);
reveal(low, [-0.25, 0], { tint: 50 });
face(low, -0.25, { tint: 35 });
face(block([0, W], [0, TOP]), 0, {}, [...openings]);

// High wooden stoop with turned balusters.
const L = 0.12;
const R = 1.98;
const RISE = 2.35 / 12;
box([L, R], [2.18, 2.35], [0, 0.8], { tint: 70 });
for (let i = 1; i < 12; i += 1) {
  const z = 0.8 + (i - 1) * 0.28;
  box([L, R], [0, 2.35 - i * RISE], [z, z + 0.28], { tint: 70 });
}
for (const x of [L + 0.07, R - 0.07]) {
  run(
    [
      [0.8, 3.15],
      [3.75, 1.09],
      [3.75, 1.2],
      [0.8, 3.26],
    ],
    [x - 0.06, x + 0.06],
    { tint: 110 }
  );
  box([x - 0.06, x + 0.06], [3.15, 3.26], [0, 0.8], { tint: 110 });
  for (let z = 0.15; z < 3.75; z += 0.2) {
    const i = Math.max(0, Math.ceil((z - 0.8) / 0.28));
    const top = z < 0.8 ? 3.15 : 3.15 - (z - 0.8) * 0.7;
    box([x - 0.035, x + 0.035], [2.35 - i * RISE, top], [z - 0.035, z + 0.035], {
      tint: 170,
    });
  }
  box([x - 0.11, x + 0.11], [2.35, 3.45], [0.72, 0.94], { tint: 170 });
  box([x - 0.11, x + 0.11], [0, 1.35], [3.72, 3.94], { tint: 170 });
}
fence(h, { from: 0, to: W, posts: [0.04, 2.2, 4.3, 5.06] });

export const build = (kit: Kit) => house(kit, h, photos);
