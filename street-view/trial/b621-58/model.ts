/**
 * Block 621 lot 58: a corner tenement of five floors, brick over a rough stone
 * ground floor, with an arched door, a fire escape and a bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  372 + px / 1.5806,
  99 + py / 1.5806,
];

const W = 11.21;
const TOP = 17.3;
/** How far the yard reaches. */
const YARD = 1.25;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0058a',
    start: [-15.4, 2.8, 24.1],
    pairs: [
      at(0, 0, 0, 481, 968),
      at(0, 16, 0, 432, 169),
      at(11.21, 16, 0, 852, 281),
      at(11.21, 0, 0, 852, 943),
    ],
    masks: [
      // The sky.
      [
        seen(-60, -60),
        seen(913, -60),
        seen(913, 182),
        seen(853, 168),
        seen(760, 140),
        seen(745, 144),
        seen(480, 68),
        seen(235, 6),
        seen(45, 0),
        seen(0, 70),
        seen(-60, 160),
      ],
      // The ash cans.
      [seen(744, 1287), seen(811, 1287), seen(812, 1342), seen(746, 1346)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window, band } = h;

/** Left, right, foot and head of every window, floor by floor. */
type Hole = [number, number, number, number];
const FLOORS: Hole[][] = [
  [
    [0.96, 1.9, 1.93, 3.87],
    [2.99, 3.94, 1.93, 3.87],
    [8.22, 9.12, 1.95, 3.9],
    [10.3, 11.15, 1.95, 3.9],
  ],
  [
    [0.84, 1.77, 5.15, 6.85],
    [2.83, 3.8, 5.13, 6.85],
    [5.4, 6.35, 5.17, 6.87],
    [8.03, 8.98, 5.18, 6.9],
    [10.04, 11, 5.2, 6.95],
  ],
  [
    [0.73, 1.66, 8, 9.75],
    [2.68, 3.62, 8.03, 9.75],
    [5.22, 6.16, 8.12, 9.81],
    [7.81, 8.75, 8.13, 9.85],
    [9.83, 10.8, 8.2, 9.91],
  ],
  [
    [0.65, 1.54, 10.9, 12.59],
    [2.58, 3.48, 10.95, 12.6],
    [5.06, 5.94, 11.05, 12.7],
    [7.63, 8.56, 11.08, 12.78],
    [9.63, 10.58, 11.12, 12.85],
  ],
  [
    [0.53, 1.47, 13.78, 15.37],
    [2.42, 3.34, 13.8, 15.41],
    [4.89, 5.83, 13.85, 15.5],
    [7.41, 8.37, 13.9, 15.55],
    [9.41, 10.35, 13.95, 15.62],
  ],
];
for (const [floor, holes] of FLOORS.entries())
  for (const [a, b, foot, top] of holes) {
    window((a + b) / 2, (b - a) / 2, 0.07, [foot, top, top], -0.2, 100);
    const middle = (foot + top) / 2;
    box([a + 0.07, b - 0.07], [middle - 0.03, middle + 0.03], [-0.2, -0.15]);
    if (floor === 1 || floor === 2 || floor === 4)
      box([a - 0.17, b + 0.12], [top + 0.06, top + 0.3], [0, 0.12]);
    if (floor === 2 || floor === 3)
      box([a - 0.08, b + 0.06], [foot - 0.14, foot], [0, 0.12]);
  }

// The courses climb a little to the right, as the photo shows them.
const climb = (left: number, right: number, thick: number, out: number) =>
  slab(
    [
      [0, left - thick],
      [W, right - thick],
      [W, right],
      [0, left],
    ],
    [0, out]
  );
climb(13.73, 13.93, 0.14, 0.12);
climb(12.87, 13.15, 0.16, 0.12);
climb(16.2, 16.45, 0.16, 0.14);

// The moulding over the ground floor, and the water table.
run(
  [
    [0, 4.6],
    [0.08, 4.64],
    [0.1, 4.78],
    [0.24, 4.86],
    [0.26, 4.95],
    [0, 5.03],
  ],
  [0, W]
);
box([0, W], [4.18, 4.26], [0, 0.07]);
box([0, W], [1.7, 1.8], [0, 0.1]);

// The door in its arch, and the small arched light beside it.
const LANDING = 1.26;
const way = arched(5.9, 7.05, LANDING, 3.42, 4);
openings.push(way);
reveal(way, [-0.75, 0]);
face(way, -0.75);
band([5.9, 7.05], 3.42, 4, 0.16, [0, 0.08]);
box([5.3, 5.9], [3.28, 3.42], [0, 0.08]);
const light = arched(4.93, 5.3, 2.5, 3.5, 3.69);
openings.push(light);
reveal(light, [-0.12, 0]);
face(light, -0.12);
// The columns and the beam they carry.
for (const x of [4.52, 7.42]) {
  box([x - 0.24, x + 0.24], [LANDING, 1.85], [0, 0.4]);
  box([x - 0.16, x + 0.16], [1.85, 3.9], [0, 0.32]);
  box([x - 0.22, x + 0.22], [3.9, 4.2], [0, 0.38]);
}
box([4.28, 7.66], [4.2, 4.65], [0, 0.32]);
run(
  [
    [0, 4.65],
    [0.34, 4.65],
    [0.46, 4.86],
    [0.48, 4.95],
    [0, 5.03],
  ],
  [4.2, 7.74]
);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run(
  [
    [0, 17],
    [0.7, 17.03],
    [0.74, 17.17],
    [0.88, 17.28],
    [0.92, 17.4],
    [0, 17.42],
  ],
  [-0.1, W]
);
for (let i = 0; i < 11; i++) {
  const x = 0.15 + (i * (W - 0.3)) / 10;
  run(
    [
      [0, 16.5],
      [0.12, 16.52],
      [0.2, 16.75],
      [0.58, 16.95],
      [0.62, 17.14],
      [0, 17.14],
    ],
    [x - 0.11, x + 0.11]
  );
}

// The iron fire escape over the three windows on the right.
const OUT = 1;
const iron = { tint: 45 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
/** Left, right, height, and the stair down: its head and its foot. */
const DECKS: [number, number, number, number, number][] = [
  [5.12, 9.25, 5.17, 0, 0],
  [5.02, 9, 8.04, 6.3, 8.3],
  [4.84, 8.8, 11.04, 6.05, 8.15],
  [4.69, 8.62, 13.92, 5.67, 7.95],
];
for (const [floor, [left, right, y, from, to]] of DECKS.entries()) {
  bar([left, right], [y - 0.1, y], [OUT - 0.05, OUT]);
  bar([left, right], [y - 0.05, y], [0.05, 0.1]);
  for (const x of [left, right - 0.05])
    bar([x, x + 0.05], [y - 0.1, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.1) {
    // Open where the stair goes down.
    if (floor > 0 && z > 0.4) {
      bar([left, from], [y - 0.03, y], [z, z + 0.05]);
      bar([from + 1, right], [y - 0.03, y], [z, z + 0.05]);
    } else bar([left, right], [y - 0.03, y], [z, z + 0.05]);
  }
  for (const up of [0.42, 0.85]) {
    bar([left, right], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [left, right - 0.03])
      bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 26; i++) {
    const x = left + (i * (right - left - 0.02)) / 26;
    bar([x, x + 0.018], [y, y + 0.85], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [left + 0.05, right - 0.1])
    run(
      [
        [0, y - 0.8],
        [0.06, y - 0.8],
        [OUT - 0.08, y - 0.1],
        [OUT - 0.18, y - 0.1],
        [0, y - 0.72],
      ],
      [x, x + 0.05],
      iron
    );
  if (floor === 0) continue;
  const low = DECKS[floor - 1][2];
  for (const z of [0.45, 0.92])
    slab(
      [
        [to, low],
        [to + 0.13, low],
        [from + 0.13, y],
        [from, y],
      ],
      [z, z + 0.03],
      iron
    );
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.06, x + 0.14], [step - 0.03, step], [0.45, 0.94]);
  }
}
// The drop ladder, hung before the two lowest decks.
for (const x of [5.4, 5.95])
  bar([x, x + 0.045], [3.9, 9], [OUT + 0.01, OUT + 0.05]);
for (let y = 4.05; y < 9; y += 0.31)
  bar([5.4, 5.99], [y, y + 0.025], [OUT + 0.015, OUT + 0.04]);

// The stoop: a landing and five steps between iron rails.
const STAIRS: Spot = [4.7, 7.9];
box(STAIRS, [0, LANDING], [0, 0.4]);
for (let i = 1; i < 6; i++)
  box(STAIRS, [0, LANDING - i * 0.21], [0.4 + (i - 1) * 0.22, 0.4 + i * 0.22]);
for (const x of [4.6, 7.98]) {
  run(
    [
      [0.3, 1.9],
      [0.3, 1.98],
      [YARD, 1.2],
      [YARD, 1.12],
    ],
    [x - 0.035, x + 0.035]
  );
  for (let z = 0.36; z < YARD - 0.08; z += 0.13) {
    const rail = 1.93 - ((z - 0.3) * 0.78) / (YARD - 0.3);
    box([x - 0.012, x + 0.012], [rail - 0.8, rail], [z, z + 0.024], {
      tint: 50,
    });
  }
}

// The yard: an iron fence on a stone kerb; it runs on past the corner.
for (const x of [-1.25, 1.49, 4.55, 8.2]) {
  box([x - 0.12, x + 0.12], [0, 0.35], [YARD - 0.12, YARD + 0.12]);
  box([x - 0.07, x + 0.07], [0.35, 1.2], [YARD - 0.07, YARD + 0.07]);
  box([x - 0.11, x + 0.11], [1.14, 1.22], [YARD - 0.11, YARD + 0.11]);
  box([x - 0.075, x + 0.075], [1.22, 1.44], [YARD - 0.075, YARD + 0.075]);
}
for (const [a, b] of [
  [-1.25, 4.5],
  [8.25, W],
]) {
  box([a, b], [0, 0.14], [YARD - 0.1, YARD + 0.08]);
  box([a, b], [1, 1.06], [YARD - 0.03, YARD + 0.03]);
  box([a, b], [0.24, 0.28], [YARD - 0.02, YARD + 0.02]);
  for (let x = a + 0.08; x < b; x += 0.14)
    box([x, x + 0.03], [0.14, 1], [YARD - 0.015, YARD + 0.015]);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
