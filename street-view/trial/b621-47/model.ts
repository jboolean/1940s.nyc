/**
 * 76 Perry Street (block 621 lot 47): the house of 74 in 5.77 m, with its
 * parlour windows under the same low arched hoods.
 */
import type { Kit } from '../page.ts';
import { arc, door, fence, house, maker, type Spot, stoop } from '../parts.ts';
import { shot } from '../b621-46/cameras.ts';
import { tallCornice } from '../b621-46/helpers.ts';
import { body } from '../row.ts';

const W = 5.77;
const TOP = 15;
const BAYS = [0.94, 2.86, 4.78];

export const photos = [shot('0046', 47), shot('0048', 47)];

const h = maker();
const { openings, box, run, band, reveal, face, slab, window, sill } = h;

for (const centre of BAYS) {
  const x: Spot = [centre - 0.76, centre + 0.76];
  window(centre, 0.54, 0.13, [11.05, 12.93, 13.15], -0.2, 120);
  window(centre, 0.54, 0.13, [7.37, 9.4, 9.62], -0.2, 100);
  sill(...x, 11.02);
  sill(...x, 7.34);
  for (const y of [13.22, 9.68])
    run(
      [
        [0, y],
        [0.07, y + 0.02],
        [0.09, y + 0.12],
        [0.17, y + 0.17],
        [0.18, y + 0.27],
        [0, y + 0.31],
      ],
      x,
      { twin: centre, tint: 70 }
    );
}
for (const [centre, x0, x1] of [
  [3.02, 2.3, 3.95],
  [4.92, 4.05, 5.75],
] as const) {
  window(centre, 0.52, 0.13, [3.22, 5.72, 6.0], -0.15, 90);
  band([x0, x1], 6.1, 6.42, 0.12, [0, 0.14], { twin: (x0 + x1) / 2, tint: 74 });
}
run(
  [
    [0, 3.02],
    [0.06, 3.04],
    [0.08, 3.12],
    [0.12, 3.14],
    [0.12, 3.22],
    [0, 3.24],
  ],
  [2.4, W],
  { tint: 72, sky: 105 }
);
door(h);
tallCornice(h, W);
body(h, W, TOP);

// The basement under the stoop: two barred windows.
const low: Spot[][] = [];
for (const centre of [3.25, 4.85]) {
  const hole: Spot[] = [
    [centre - 0.48, 0.7],
    [centre - 0.48, 2.15],
    [centre + 0.48, 2.15],
    [centre + 0.48, 0.7],
  ];
  low.push(hole);
  const look = { hidden: true, tint: 50 };
  reveal(hole, [-0.2, 0.05], look);
  face(hole, -0.2, { hidden: true, tint: 36 });
  slab(
    [
      [centre - 0.6, 0.6],
      [centre + 0.6, 0.6],
      [centre + 0.6, 2.28],
      [centre - 0.6, 2.28],
    ],
    [0, 0.06],
    { hidden: true, tint: 74 },
    [hole]
  );
  for (let i = -3; i <= 3; i += 1)
    box(
      [centre + i * 0.13 - 0.012, centre + i * 0.13 + 0.012],
      [0.7, 2.15],
      [0.02, 0.045],
      { hidden: true, tint: 24 }
    );
}
face(
  [
    [0, 0],
    [2.06, 0],
    [2.06, 2.26],
    [0, 2.26],
  ],
  0,
  { hidden: true, tint: 76 }
);
face(
  [
    [2.06, 0],
    [W, 0],
    [W, 3.05],
    [2.06, 3.05],
  ],
  0,
  { hidden: true, tint: 80 },
  low
);
face(
  [
    [0, 2.26],
    [0.45, 2.26],
    ...arc(0.45, 1.93, 5.28, 6.02),
    [1.93, 2.26],
    [2.06, 2.26],
    [2.06, 3.05],
    [W, 3.05],
    [W, TOP],
    [0, TOP],
  ],
  0,
  {},
  openings
);
stoop(h);
fence(h, { from: 2.63, to: W, posts: [2.66, 3.62, 4.6, W - 0.04] });

export const build = (kit: Kit) => house(kit, h, photos);
