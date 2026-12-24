/**
 * 11 Bowery (block 289 lot 4): the Belmont Hotel. Four floors of three windows
 * with arched heads under straight hoods, over a carved wooden shop front.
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

export const photos = photosOf(4);
const { width: W, left } = LOTS[4];
const TOP = 17.1;
const h = maker();
const { box, face, run, slab, openings } = h;
const wall = 118;

for (const centre of [0.93, 2.88, 4.83])
  for (const [foot, top] of [
    [5.12, 7.4],
    [8.45, 10.5],
    [11.5, 13.35],
    [14.2, 15.75],
  ] as const) {
    const x: Spot = [centre - 0.54, centre + 0.54];
    // The iron hides these: what the photos show there is sky between slats.
    const hidden = foot > 14 || (foot > 8 && centre < 4);
    sash(h, x, [foot, top - 0.22, top], {
      wall,
      hidden,
      tint: hidden ? 82 : 84,
      blind: hidden ? 0.25 + ((centre * 7 + foot) % 3) / 10 : 0,
    });
    // The moulding that follows the arch, and the hood over it.
    slab(
      [
        ...arc(x[0] - 0.24, x[1] + 0.24, top - 0.2, top + 0.17),
        ...arc(x[0], x[1], top - 0.22, top).reverse(),
      ],
      [0, 0.09],
      { hidden: foot > 8, tint: wall * 1.1 }
    );
    run(
      [
        [0, top + 0.28],
        [0.06, top + 0.3],
        [0.09, top + 0.42],
        [0.2, top + 0.48],
        [0.2, top + 0.58],
        [0, top + 0.63],
      ],
      [centre - 0.9, centre + 0.9],
      { hidden: foot > 8, tint: wall * 1.1 }
    );
  }
face(block([0, W], [5, TOP - 0.3]), 0, { tint: wall }, openings);
run(
  [
    [0, 16.42],
    [0.08, 16.44],
    [0.1, 16.62],
    [0.4, 16.72],
    [0.5, 16.9],
    [0.5, TOP],
    [0, TOP],
  ],
  [0, W],
  { tint: 96, sky: 180 }
);
for (const x of [0.05, 2.2, 4.35, W - 0.25])
  run(
    [
      [0, 16.1],
      [0.12, 16.16],
      [0.36, 16.6],
      [0.36, 16.73],
      [0, 16.73],
    ],
    [x, x + 0.2],
    { tint: 90 }
  );

// The dark board over the whole front, with a moulding on top.
const wood = { tint: 58 };
box([0, W], [3.82, 4.86], [-0.15, 0.04], { tint: 46 });
run(
  [
    [0, 4.84],
    [0.1, 4.86],
    [0.14, 4.95],
    [0.2, 4.97],
    [0.2, 5.03],
    [0, 5.06],
  ],
  [0, W],
  { tint: 70 }
);
const Z = -0.15;
const pilaster = (a: number, b: number) => {
  box([a, b], [0, 3.82], [Z - 0.1, 0], wood);
  box([a - 0.03, b + 0.03], [0, 1.3], [Z, 0.02], { ...wood, hidden: true });
  box([a - 0.05, b + 0.05], [0, 0.4], [Z, 0.05], { ...wood, hidden: true });
  box([a - 0.03, b + 0.03], [3.5, 3.82], [Z, 0.06], wood);
};
pilaster(0.02, 0.38);
pilaster(3.98, 4.2);
pilaster(5.95, 6.2);
box([6.2, W], [0, 3.82], [Z - 0.05, Z], { tint: 64 });
// The door to the stairs, deep in the front, with two lights over it.
box([0.38, 2.18], [2.72, 2.95], [Z - 0.1, Z + 0.12], wood);
light(h, [0.38, 2.18], [2.95, 3.82], Z, { lights: 2, tint: 34, wood: 56 });
box([0.38, 0.5], [0, 2.72], [Z - 0.7, Z], wood);
box([2.06, 2.18], [0, 2.72], [Z - 0.7, Z], wood);
box([0.5, 2.06], [0, 0.14], [Z - 0.7, 0], { tint: 96 });
box([0.5, 2.06], [2.62, 2.72], [Z - 0.7, Z], wood);
face(block([0.5, 2.06], [0.14, 2.62]), Z - 0.7, { tint: 34 });
light(h, [0.75, 1.81], [0.15, 2.4], Z - 0.64, {
  tint: 40,
  wood: 52,
  bar: 0.14,
});
// The window of the hotel, and its card below.
light(h, [2.18, 3.98], [1.46, 3.3], Z, { lights: 3, tint: 60, wood: 58 });
light(h, [2.18, 3.98], [3.3, 3.82], Z, { lights: 2, tint: 40, wood: 58 });
box([2.18, 3.98], [1.3, 1.46], [Z - 0.05, 0.02], wood);
face(block([2.18, 3.98], [0.36, 1.3]), Z, { hidden: true, tint: 52 });
box([2.18, 3.98], [0, 0.36], [Z - 0.05, Z + 0.07], { hidden: true, tint: 44 });
// A narrow window and a panelled door.
light(h, [4.2, 4.98], [1.1, 2.86], Z, { hidden: true, tint: 42, wood: 60 });
light(h, [4.2, 4.98], [0.12, 1.1], Z, { hidden: true, tint: 50, wood: 58 });
box([4.2, 4.98], [0, 0.12], [Z - 0.05, 0], { hidden: true, tint: 46 });
light(h, [5.04, 5.95], [1.2, 2.7], Z, { tint: 66, wood: 62, bar: 0.12 });
light(h, [5.04, 5.95], [0.1, 1.2], Z, {
  hidden: true,
  tint: 56,
  wood: 60,
  bar: 0.12,
});
box([4.98, 5.04], [0, 2.86], [Z - 0.05, Z + 0.035], { ...wood, hidden: true });
box([5.04, 5.95], [0, 0.1], [Z - 0.05, 0], { tint: 90 });
face(block([5.04, 5.95], [2.7, 2.86]), Z, wood);
light(h, [4.2, 5.95], [2.86, 3.82], Z, { lights: 2, tint: 60, wood: 62 });
for (const x of PIPES[4])
  box([x - left - 0.06, x - left + 0.06], [0, TOP - 0.6], [0.01, 0.13], {
    tint: 92,
  });
shell(h, W, TOP - 0.3);

export const build = (kit: Kit) =>
  finish(kit, h, 4, [
    {
      x: [2.32, 3.86],
      y: [0.46, 1.24],
      z: Z + 0.02,
      lines: ['BELMONT', 'HOTEL'],
    },
  ]);
