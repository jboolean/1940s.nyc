/** Block 1807, photo 0133: dark three-window house, raised basement, door at ground left. */
import type { Kit, Photo } from '../page.ts';
import { block, fence, house, maker, type Spot } from '../parts.ts';
import { at, body, course } from '../row.ts';

const W = 5.1;
const TOP = 10.1;

const seen = (px: number, py: number): [number, number] => [189 + px / 1.8587, 285 + py / 1.8587];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0133',
    start: [-3.2, 2.8, 21.7],
    pairs: [
      at(0, 0, 0, 249, 1012),
      at(0, 10.1, 0, 250, 355),
      at(5.1, 10.1, 0, 560, 387),
      at(5.1, 0, 0, 563, 1000),
    ],
    masks: [
      [seen(728, 940), seen(775, 900), seen(806, 930), seen(806, 1210), seen(728, 1210)],
    ],
    levels: [1, 204],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill } = h;

// Top floor: hooded lintels.
for (const c of [0.65, 2.46, 4.28]) {
  window(c, 0.48, 0.08, [6.85, 8.55, 8.55], -0.18, 90);
  sill(c - 0.56, c + 0.56, 6.83);
  box([c - 0.6, c + 0.6], [8.57, 8.7], [0, 0.09], { tint: 80 });
  box([c - 0.66, c + 0.66], [8.7, 8.8], [0, 0.17], { tint: 92 });
}
// Tall parlour windows with moulded casings.
for (const c of [0.71, 2.42, 4.36]) {
  window(c, 0.48, 0.08, [3.1, 5.65, 5.65], -0.18, 90);
  for (const s of [-1, 1])
    box([c + s * 0.535 - 0.055, c + s * 0.535 + 0.055], [3.1, 5.66], [0, 0.07], { tint: 72 });
  box([c - 0.61, c + 0.61], [5.66, 5.78], [0, 0.11], { tint: 80 });
  sill(c - 0.6, c + 0.6, 3.08);
}

// Iron balconies and window guards.
const iron = { hidden: true, tint: 34 } as const;
function guard(x0: number, x1: number, foot: number, tall: number, out: number) {
  box([x0, x1], [foot - 0.07, foot], [0, out], { tint: 62 });
  box([x0, x1], [foot + tall - 0.03, foot + tall], [out - 0.03, out], iron);
  box([x0, x1], [foot + 0.08, foot + 0.1], [out - 0.025, out - 0.005], iron);
  const n = Math.round((x1 - x0) / 0.13);
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.01 + ((x1 - x0 - 0.02) * i) / n;
    box([x - 0.008, x + 0.008], [foot, foot + tall], [out - 0.025, out - 0.009], iron);
  }
  for (const x of [x0, x1 - 0.02])
    box([x, x + 0.02], [foot + tall - 0.03, foot + tall], [0, out], iron);
  for (let x = x0 + 0.15; x < x1; x += 0.7)
    run([[0, foot - 0.07], [out - 0.06, foot - 0.07], [0, foot - 0.36]], [x - 0.02, x + 0.02], iron);
}
guard(0.04, 1.3, 6.8, 0.5, 0.32);
guard(3.65, 5.08, 6.8, 0.5, 0.32);
guard(0.16, 1.28, 3.09, 0.6, 0.14);
guard(1.7, 5.08, 3.03, 0.8, 0.38);

// Cornice: frieze panels, three brackets, crown.
box([0, W], [9.2, 9.3], [0, 0.1], { tint: 80 });
for (const [x0, x1] of [[0.5, 2.15], [2.78, 4.4]] as const)
  box([x0, x1], [9.45, 9.9], [0, 0.04], { tint: 92 });
box([0, W], [10.04, 10.18], [0, 0.42], { tint: 86 });
run([[0, 10.18], [0.46, 10.18], [0.56, 10.36], [0, 10.36]], [0, W], { tint: 98 });
for (const x of [0.2, 2.46, 4.7]) {
  run(
    [[0, 9.1], [0.1, 9.12], [0.16, 9.35], [0.14, 9.55], [0.34, 9.82], [0.36, 10.04], [0, 10.04]],
    [x - 0.13, x + 0.13],
    { tint: 100 },
  );
}

// Basement: door under a small pediment, two grilled windows.
course(h, [0, W], 2.2, 0.1);
const low: Spot[][] = [];
const door: Spot[] = [[1.12, 0], [0.24, 0], [0.24, 1.75], [0.45, 1.92], [0.68, 1.98], [0.91, 1.92], [1.12, 1.75]];
low.push(door);
reveal(door, [-0.3, 0], { tint: 36 });
face(door, -0.3);
for (const [a, b] of [[0.05, 0.22], [1.14, 1.31]] as const)
  box([a, b], [0, 1.85], [0, 0.1], { tint: 40 });
run([[0, 1.84], [0.3, 1.84], [0.3, 1.94], [0, 1.94]], [0.01, 0.24], { tint: 70 });
run([[0, 1.84], [0.3, 1.84], [0.3, 1.94], [0, 1.94]], [1.12, 1.38], { tint: 70 });
h.slab([[0.01, 1.92], [0.68, 2.3], [1.38, 1.92], [1.38, 2.02], [0.68, 2.42], [0.01, 2.02]], [0, 0.3], { tint: 72 });
for (const [x0, x1] of [[2.05, 2.91], [3.98, 4.84]] as const) {
  const hole = block([x0, x1], [0.45, 1.98]);
  low.push(hole);
  reveal(hole, [-0.22, 0], { tint: 36 });
  face(hole, -0.22);
  box([x0 - 0.05, x1 + 0.05], [0.37, 0.45], [0, 0.08], { tint: 60 });
  for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.16)
    box([x - 0.006, x + 0.006], [0.45, 1.98], [-0.03, -0.018], iron);
}

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);
fence(h, { from: 0.04, to: W - 0.04, out: 2.3, posts: [0.07, 2.25, 3.7] });

export const build = (kit: Kit) => house(kit, h, photos);
