/**
 * Block 1807 lot 34: a clapboard house of two floors over a brick basement,
 * with a high stoop, a deep porch hood, shutters and a bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  502 + px / 1.9894,
  316 + py / 1.9894,
];

const W = 5.1;
const TOP = 9.7;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0133',
    start: [-6.9, 2.9, 21.3],
    pairs: [
      at(0, 0, 0, 562, 990),
      at(0, 9.7, 0, 562, 386),
      at(5.1, 9.7, 0, 846, 411),
      at(5.1, 0, 0, 849.7, 980),
    ],
    masks: [
      // The sky, on either side of the chimney.
      [seen(-60, -60), seen(378, -60), seen(374, 134), seen(130, 106), seen(-60, 88)],
      [seen(462, -60), seen(740, -60), seen(750, 90), seen(692, 164), seen(462, 140)],
      // The posts of the fence.
      [seen(408, 1190), seen(434, 1190), seen(442, 1390), seen(410, 1390)],
      [seen(427, 1142), seen(446, 1142), seen(456, 1394), seen(439, 1394)],
      [seen(703, 1140), seen(723, 1140), seen(738, 1386), seen(716, 1386)],
    ],
    levels: [0, 187],
  },
];

const h = maker();
const { openings, box, slab, reveal, face, run, window } = h;

/** A louvred shutter: a leaf with raised stiles and rails. */
const shutter = ([a, b]: Spot, [foot, top]: Spot) => {
  box([a, b], [foot, top], [0, 0.045]);
  for (const x of [a, b - 0.05]) box([x, x + 0.05], [foot, top], [0.045, 0.07]);
  for (const y of [foot, (foot + top) / 2 - 0.04, top - 0.07])
    box([a + 0.05, b - 0.05], [y, y + 0.07], [0.045, 0.07]);
};

/** A window with its casing, sashes and sill. */
const light = ([a, b]: Spot, [foot, top]: Spot) => {
  const x = (a + b) / 2;
  const middle = (foot + top) / 2;
  window(x, (b - a) / 2, 0.05, [foot, top, top], -0.15, 100);
  box([a + 0.05, b - 0.05], [middle - 0.03, middle + 0.03], [-0.15, -0.1]);
  box([x - 0.015, x + 0.015], [foot, top], [-0.15, -0.12]);
  box([a - 0.09, a], [foot, top + 0.1], [0, 0.05]);
  box([b, b + 0.09], [foot, top + 0.1], [0, 0.05]);
  box([a, b], [top, top + 0.1], [0, 0.05]);
  box([a - 0.12, b + 0.12], [foot - 0.1, foot], [0, 0.13]);
};

// The upper floor.
for (const x of [[0.43, 1.24], [2.13, 2.95], [3.84, 4.64]] as Spot[]) {
  light(x, [6.57, 8.06]);
  run(
    [[0, 8.16], [0.07, 8.18], [0.1, 8.28], [0.19, 8.33], [0.19, 8.39], [0, 8.42]],
    [x[0] - 0.27, x[1] + 0.18]
  );
}
for (const x of [
  [0.01, 0.38],
  [1.34, 1.74],
  [1.76, 2.1],
  [3.04, 3.44],
  [3.46, 3.81],
  [4.73, 5.09],
] as Spot[])
  shutter(x, [6.55, 8.1]);

// The parlor floor.
for (const x of [[2.26, 3.02], [4.11, 4.87]] as Spot[]) {
  light(x, [3.1, 4.95]);
  box([x[0] - 0.13, x[1] + 0.13], [5.05, 5.13], [0, 0.1]);
}
for (const x of [[3.18, 3.62], [3.7, 4.08], [4.94, 5.1]] as Spot[])
  shutter(x, [3.02, 4.98]);

// The double door, deep in its case, with a transom.
const LANDING = 2.35;
const DEEP = -0.54;
const way = block([0.35, 1.68], [LANDING, 5.3]);
openings.push(way);
reveal(way, [DEEP, 0], { tint: 70 });
face(way, DEEP, { tint: 50 });
box([0.35, 1.68], [4.76, 4.86], [DEEP, DEEP + 0.09]);
box([0.99, 1.04], [LANDING, 4.76], [DEEP, DEEP + 0.04]);
box([1.68, 1.96], [LANDING, 5.45], [0, 0.09]);
box([0.23, 0.35], [LANDING, 5.45], [0, 0.09]);
box([0.35, 1.68], [5.3, 5.45], [0, 0.09]);

// The basement: brick, a barred window, the beam over it.
const low = block([4.17, 4.97], [0.1, 1.95]);
openings.push(low);
reveal(low, [-0.22, 0]);
face(low, -0.22);
box([0, W], [2.1, 2.25], [0, 0.07]);
box([4.08, W], [1.95, 2.1], [0, 0.03]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run(
  [[0, 9.5], [0.48, 9.5], [0.5, 9.58], [0.56, 9.62], [0.62, 9.74], [0.62, 9.77], [0, 9.8]],
  [-0.08, 4.98]
);
box([0, W], [9.28, 9.5], [0, 0.12]);
run([[0, 8.78], [0.06, 8.8], [0.12, 8.9], [0.12, 8.95], [0, 8.97]], [0, W]);
for (let x = 0.5; x < 4.4; x += 0.14)
  if (x < 2.1 || x > 2.65) box([x, x + 0.08], [9.36, 9.46], [0.12, 0.19]);
for (const [a, b] of [[0.45, 2.28], [2.7, 4.5]]) {
  box([a, b], [9.24, 9.28], [0, 0.06]);
  for (const x of [a, b - 0.04]) box([x, x + 0.04], [8.97, 9.24], [0, 0.06]);
}
for (const x of [0.07, 2.28, 4.44])
  run(
    [
      [0, 8.68],
      [0.1, 8.68],
      [0.17, 8.76],
      [0.15, 8.9],
      [0.22, 9.05],
      [0.36, 9.16],
      [0.43, 9.3],
      [0.43, 9.5],
      [0, 9.5],
    ],
    [x, x + 0.32]
  );

// The porch hood: a low shingled roof, hipped on the left.
const OUT = 2.4;
for (let i = 0; i < 14; i++) {
  const t = i / 14;
  box(
    [0.05 + 1.35 * t, W],
    [5.8 + 0.56 * t, 5.8 + 0.56 * (t + 1 / 14)],
    [0, OUT - 0.05 - 2.2 * t]
  );
}
box([0.08, W], [5.52, 5.7], [0, OUT - 0.08]);
box([0, W], [5.7, 5.8], [0, OUT]);
box([0.04, W], [5.63, 5.7], [0, OUT - 0.04]);
// Its sawn trim: a band with a row of drops, in front and on the left.
box([0.19, W], [5.42, 5.52], [2.19, 2.22]);
box([0.19, 0.22], [5.42, 5.52], [0.05, 2.19]);
// The boarded ceiling, in the shade.
box([0.22, W], [5.49, 5.52], [0.1, 2.19], { hidden: true, tint: 75 });
const PITCH = 0.2225;
const drop = (c: number): Spot[] => [
  [c - 0.045, 5.43],
  [c - 0.045, 5.37],
  [c - 0.1, 5.33],
  [c - 0.1, 5.25],
  [c, 5.15],
  [c + 0.1, 5.25],
  [c + 0.1, 5.33],
  [c + 0.045, 5.37],
  [c + 0.045, 5.43],
];
for (let x = 0.3; x < W - 0.08; x += PITCH) slab(drop(x), [2.19, 2.22]);
for (let z = 2.08; z > 0.1; z -= PITCH) run(drop(z), [0.19, 0.22]);

// The stoop: a landing, nine wooden steps and a stone at their foot.
const L = 0.3;
const R = 2.28;
const HEAD = 1.12;
const RUN = 0.28;
box([L, R], [0, LANDING - 0.05], [0, HEAD - 0.04]);
box([L - 0.03, R + 0.03], [LANDING - 0.05, LANDING], [0, HEAD]);
for (let i = 1; i <= 9; i++) {
  const y = LANDING - i * 0.2;
  const z = HEAD + i * RUN;
  box([L, R], [0, y - 0.04], [z - RUN - 0.05, z - 0.04]);
  box([L - 0.02, R + 0.02], [y - 0.04, y], [z - RUN - 0.05, z]);
}
box([L, 2.9], [0, 0.32], [3.55, 4.1]);
const FOOT = 3.62;
const START = 1.2;
const railAt = (z: number) => 3.12 - ((z - START) * 1.5) / (FOOT - START);
for (const x of [L + 0.13, R - 0.15]) {
  const post = (half: number, y: Spot, z: Spot) => box([x - half, x + half], y, z);
  // The posts, the upper ones with a ball.
  post(0.12, [LANDING - 0.1, 3.22], [0.96, START]);
  post(0.18, [3.22, 3.32], [0.9, START + 0.06]);
  post(0.05, [3.32, 3.55], [1.03, 1.13]);
  post(0.08, [3.37, 3.51], [1, 1.16]);
  post(0.14, [0, 1.56], [FOOT, FOOT + 0.28]);
  post(0.17, [0, 0.46], [FOOT - 0.03, FOOT + 0.31]);
  post(0.2, [1.56, 1.65], [FOOT - 0.06, FOOT + 0.34]);
  // The rails: over the landing and down the steps.
  post(0.07, [3.08, 3.17], [0, 0.96]);
  post(0.06, [2.45, 2.52], [0, 0.96]);
  for (const down of [0, 0.72])
    run(
      [
        [START, railAt(START) - down - 0.09],
        [FOOT, railAt(FOOT) - down - 0.09],
        [FOOT, railAt(FOOT) - down],
        [START, railAt(START) - down],
      ],
      [x - 0.06, x + 0.06]
    );
  const turned = (z: number, foot: number, top: number) => {
    const tall = top - foot;
    post(0.022, [foot, top], [z - 0.022, z + 0.022]);
    post(0.042, [foot + tall * 0.18, foot + tall * 0.48], [z - 0.042, z + 0.042]);
    for (const y of [foot, top - 0.1])
      post(0.036, [y, y + 0.1], [z - 0.036, z + 0.036]);
  };
  for (let z = 0.12; z < 0.92; z += 0.165) turned(z, 2.5, 3.09);
  for (let z = START + 0.1; z < FOOT - 0.05; z += 0.165)
    turned(z, railAt(z) - 0.74, railAt(z) - 0.06);
}

// The iron fence: a low one on the left, the gate and a higher one.
const iron = { hidden: true, tint: 58 };
const Z = 4.3;
const fence = ([a, b]: Spot, top: number, foot: number, gap: number) => {
  for (const y of [top, foot])
    box([a, b], [y - 0.035, y], [Z - 0.02, Z + 0.02], iron);
  for (let x = a + gap / 2; x < b; x += gap)
    box([x - 0.01, x + 0.01], [foot - 0.1, top + 0.03], [Z - 0.01, Z + 0.01], iron);
};
fence([0, 0.64], 1.27, 0.32, 0.19);
fence([0.86, 2.9], 1.72, 0.42, 0.165);
fence([2.98, W], 1.72, 0.42, 0.165);
box([0, 0.8], [0, 0.18], [Z - 0.08, Z + 0.08]);
for (const x of [0.84, 2.94])
  box([x - 0.045, x + 0.045], [0, 1.82], [Z - 0.045, Z + 0.045], iron);
for (const [half, foot, top] of [
  [0.09, 0, 0.38],
  [0.05, 0.38, 1.28],
  [0.075, 0.5, 0.62],
  [0.075, 1.05, 1.13],
  [0.07, 1.28, 1.35],
  [0.035, 1.35, 1.46],
])
  box([0.7 - half, 0.7 + half], [foot, top], [Z - half, Z + half], iron);

// The brick chimney behind the roof.
box([3.9, 4.4], [9, 12.5], [-4.4, -3]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
