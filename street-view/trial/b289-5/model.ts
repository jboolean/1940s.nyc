/**
 * 13 Bowery (block 289 lot 5). The photos show only its right third, squeezed
 * behind number 15: windows under straight hoods, and a shop front of wooden
 * pilasters with tall double lights. The rest repeats that. The lettered boards
 * stand round the cellar stairs in the sidewalk.
 */
import type { Kit } from '../page.ts';
import { arc, block, maker, type Spot } from '../parts.ts';
import {
  finish,
  light,
  LOTS,
  photosOf,
  PIPES,
  sash,
  shell,
} from '../b289-3/row.ts';

export const photos = photosOf(5);
const { width: W, left } = LOTS[5];
const TOP = 16.4;
const h = maker();
const { box, face, run, slab, openings } = h;
const wall = 108;

for (const centre of [1.15, 3.2, 5.25])
  for (const [foot, top] of [
    [4.95, 7],
    [8.15, 10.2],
    [11.2, 13],
    [13.75, 15.2],
  ] as const) {
    const x: Spot = [centre - 0.54, centre + 0.54];
    sash(h, x, [foot, top - 0.2, top], {
      wall,
      tint: 80,
      hidden: true,
      blind: 0.22 + ((centre * 5 + foot) % 4) / 10,
    });
    slab(
      [
        ...arc(x[0] - 0.2, x[1] + 0.2, top - 0.18, top + 0.14),
        ...arc(x[0], x[1], top - 0.2, top).reverse(),
      ],
      [0, 0.07],
      { hidden: true, tint: wall }
    );
    run(
      [
        [0, top + 0.22],
        [0.06, top + 0.24],
        [0.09, top + 0.36],
        [0.2, top + 0.42],
        [0.2, top + 0.52],
        [0, top + 0.57],
      ],
      [centre - 0.86, centre + 0.86],
      { hidden: true, tint: wall }
    );
  }
face(
  block([0, W], [4.1, TOP - 0.3]),
  0,
  { hidden: true, tint: wall },
  openings
);
run(
  [
    [0, 15.72],
    [0.08, 15.74],
    [0.1, 15.92],
    [0.4, 16.02],
    [0.48, 16.2],
    [0.48, TOP],
    [0, TOP],
  ],
  [0, W],
  { hidden: true, tint: 92 }
);

const wood = { tint: 60 };
run(
  [
    [0, 3.72],
    [0.08, 3.74],
    [0.1, 3.94],
    [0.24, 4.0],
    [0.26, 4.1],
    [0, 4.14],
  ],
  [0, W],
  { ...wood, hidden: true }
);
box([0, W], [3.6, 3.74], [-0.1, 0.03], { ...wood, hidden: true });
for (const [a, b] of [
  [0, 0.36],
  [1.36, 1.6],
  [3.44, 3.74],
  [W - 0.6, W],
] as const) {
  box([a, b], [0, 3.6], [-0.1, 0.05], { ...wood, hidden: true });
  box([a, b], [0, 0.42], [0.05, 0.09], wood);
  box([a, b], [3.36, 3.6], [0.05, 0.11], wood);
}
// Tall double lights, a panel over them and a panel below.
for (const x of [
  [1.6, 3.44],
  [3.74, W - 0.6],
] as Spot[]) {
  light(h, x, [2.62, 3.6], 0, { hidden: true, tint: 72, wood: 62 });
  light(h, x, [1.12, 2.62], 0, {
    lights: 2,
    tint: 40,
    wood: 64,
    hidden: x[0] < 3,
  });
  box(x, [1.02, 1.12], [0, 0.08], wood);
  light(h, x, [0.3, 1.02], 0, { lights: 2, tint: 56, wood: 58, deep: 0.03 });
  box(x, [0, 0.3], [-0.05, 0.05], { tint: 46 });
}
// A door beside them.
light(h, [0.36, 1.36], [2.62, 3.6], -0.05, { tint: 44, wood: 60 });
light(h, [0.36, 1.36], [0.14, 2.62], -0.3, { tint: 40, wood: 54, bar: 0.13 });
box([0.36, 1.36], [2.56, 2.66], [-0.32, 0.02], wood);
box([0.36, 1.36], [0, 0.14], [-0.32, 0.03], { tint: 96 });
for (const x of PIPES[5])
  box([x - left - 0.06, x - left + 0.06], [0, TOP - 0.6], [0.05, 0.17], {
    hidden: true,
    tint: 104,
  });
shell(h, W, TOP - 0.3);

export const build = (kit: Kit) => finish(kit, h, 5);
