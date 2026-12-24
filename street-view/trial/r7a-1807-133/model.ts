/** Block 1807 lot 133: dark painted brick, three wide, door at the areaway. */
import type { Kit, Photo } from '../page.ts';
import { block, fence, house, maker, type Spot } from '../parts.ts';
import { at, body, course } from '../row.ts';

const W = 5.1;
const TOP = 10;

const seen = (px: number, py: number): [number, number] => [189 + px / 1.8496, 285 + py / 1.8496];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0133',
    start: [-3, 3.1, 20.5],
    pairs: [
      at(0, 0, 0, 249, 1016),
      at(0, 10, 0, 250, 355),
      at(5.1, 10, 0, 561, 385),
      at(5.1, 0, 0, 568.5, 994),
    ],
    masks: [
      [seen(100, 0), seen(812, 0), seen(812, 158), seen(690, 150), seen(100, 85)],
      [seen(722, 955), seen(755, 885), seen(812, 885), seen(812, 1200), seen(724, 1200)],
    ],
    levels: [1, 204],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill } = h;

// Top floor, with flat hoods.
for (const c of [0.64, 2.45, 4.26]) {
  window(c, 0.45, 0.09, [6.8, 8.4, 8.4], -0.18, 80);
  sill(c - 0.55, c + 0.55, 6.78);
  box([c - 0.6, c + 0.6], [8.52, 8.62], [0, 0.08], { tint: 76 });
  box([c - 0.65, c + 0.65], [8.62, 8.72], [0, 0.16], { tint: 90 });
}
// Parlour floor: tall windows.
for (const c of [0.68, 2.36, 4.31]) window(c, 0.43, 0.13, [3.05, 5.55, 5.55], -0.18, 80);

// Cornice: frieze, crown and three brackets.
box([0, W], [9.05, 9.15], [0, 0.08], { tint: 70 });
box([0, W], [9.15, 9.95], [0, 0.04], {});
run(
  [[0, 9.95], [0.3, 10.02], [0.34, 10.15], [0.5, 10.2], [0.5, 10.3], [0, 10.3]],
  [0, W],
  { tint: 80, sky: 190 },
);
for (const x of [0.23, 2.45, 4.68]) {
  run(
    [[0, 9.0], [0.12, 9.05], [0.14, 9.4], [0.32, 9.7], [0.34, 9.98], [0, 9.98]],
    [x - 0.13, x + 0.13],
    {},
  );
}

// Iron window guards and balconies.
const iron = { hidden: true, tint: 30 };
for (const [x0, x1, y0, y1, out] of [
  [0.05, 1.3, 6.72, 7.22, 0.3],
  [3.65, 4.98, 6.72, 7.22, 0.3],
  [0.12, 1.25, 3.07, 3.65, 0.15],
  [1.65, 5.05, 2.95, 3.75, 0.4],
] as const) {
  box([x0, x1], [y0 - 0.07, y0], [0, out], iron);
  box([x0, x1], [y1 - 0.03, y1], [out - 0.03, out], iron);
  for (let x = x0; x <= x1; x += 0.14)
    box([x - 0.008, x + 0.008], [y0, y1], [out - 0.025, out - 0.008], iron);
}

// Basement: hooded door and two barred windows.
const low: Spot[][] = [];
for (const [x0, x1, foot, spring, top] of [
  [0.2, 1.05, -0.1, 1.75, 2.02],
  [2.0, 2.85, 0.3, 2.02, 2.02],
  [3.95, 4.78, 0.3, 2.02, 2.02],
] as const) {
  const c = (x0 + x1) / 2;
  const hole: Spot[] =
    top > spring
      ? [[x1, foot], [x0, foot], [x0, spring], [c, top], [x1, spring]]
      : block([x0, x1], [foot, top]);
  low.push(hole);
  reveal(hole, [-0.2, 0], { tint: 36 });
  face(hole, -0.2, {});
}
// Door hood and side posts.
h.slab([[0, 1.9], [0.62, 2.27], [1.3, 1.9], [1.3, 2.02], [0.62, 2.4], [0, 2.02]], [0, 0.18], {});
box([0.04, 0.18], [0, 1.9], [0, 0.08], {});
box([1.08, 1.22], [0, 1.9], [0, 0.08], {});
course(h, [1.3, W], 2.18, 0.08);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);
fence(h, { from: 0.04, to: W - 0.04, out: 1.3, posts: [0.07, 2.45, 4.0, W - 0.07] });

export const build = (kit: Kit) => house(kit, h, photos);
