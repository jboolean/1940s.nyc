/**
 * 21 Bowery (block 289 lot 9): the Comfort Hotel, three floors of arched
 * windows, over Tom Lee's laundry in the cellar. Measured in `row.ts`.
 */
import type { Kit } from '../page.ts';
import { arc, block, maker, type Spot } from '../parts.ts';
import { finish, light, LOTS, photosOf, sash, shell, words } from './row.ts';

export const photos = photosOf(9);
const W = LOTS[9].width;
const TOP = 13.8;
const h = maker();
const { box, slab, face, run, band, openings } = h;
const dark = (tint: number) => ({ hidden: true, tint });
const WALL = 138;

for (const centre of [1.95, 4.85, 7.65])
  for (const [floor, [foot, spring, top]] of (
    [
      [5.15, 6.4, 7.05],
      [8.4, 9.25, 9.95],
      [11, 11.8, 12.42],
    ] as const
  ).entries()) {
    const x: Spot = [centre - 0.86, centre + 0.86];
    sash(h, x, [foot, spring, top], {
      wall: WALL,
      deep: 0.36,
      glass: 62,
      shade: 0,
    });
    // The arch over the sashes is filled with a dark board.
    slab(
      [[x[0], spring], ...arc(...x, spring, top), [x[1], spring]],
      [-0.36, -0.28],
      dark(58)
    );
    band(
      [x[0] - 0.2, x[1] + 0.2],
      spring,
      top + 0.2,
      0.2,
      [0, 0.05],
      dark(WALL * 0.92)
    );
    // Slim columns with leaf capitals beside and between the two lights.
    for (const at of [x[0] + 0.08, centre, x[1] - 0.08]) {
      box(
        [at - 0.05, at + 0.05],
        [foot, spring - 0.2],
        [-0.3, -0.16],
        dark(150)
      );
      box(
        [at - 0.08, at + 0.08],
        [spring - 0.2, spring],
        [-0.32, -0.12],
        dark(118)
      );
    }
    if (floor === 0 || floor === 1)
      box(
        [x[0] - 0.14, x[1] + 0.14],
        [foot - 0.12, foot],
        [0, 0.12],
        dark(150)
      );
  }
// The belt of mouldings with a band of leaves, and the roof cornice.
run(
  [
    [0, 7.5],
    [0.08, 7.52],
    [0.09, 7.6],
    [0.04, 7.64],
    [0.04, 7.84],
    [0.1, 7.88],
    [0.12, 7.96],
    [0.24, 8.04],
    [0.26, 8.16],
    [0, 8.26],
  ],
  [0, W],
  dark(112)
);
for (let x = 0.1; x < W - 0.1; x += 0.22)
  box([x, x + 0.13], [7.67, 7.82], [0.03, 0.065], dark(132));
run(
  [
    [0, 10.68],
    [0.07, 10.7],
    [0.1, 10.86],
    [0, 10.92],
  ],
  [0, W],
  dark(118)
);
run(
  [
    [0, 12.95],
    [0.06, 12.97],
    [0.08, 13.3],
    [0.2, 13.4],
    [0.22, 13.55],
    [0.34, 13.62],
    [0.36, TOP],
    [0, TOP],
  ],
  [0, W],
  dark(120)
);

// The deep iron cornice of the shop with a block at each end.
run(
  [
    [-0.05, 3.88],
    [0.1, 3.89],
    [0.12, 4.02],
    [0.2, 4.08],
    [0.24, 4.4],
    [0.36, 4.62],
    [0.52, 4.72],
    [0.54, 4.86],
    [0.6, 4.94],
    [0, 5.06],
  ],
  [0.36, W - 0.36],
  dark(66)
);
for (const [a, b] of [
  [0, 0.4],
  [W - 0.4, W],
] as const) {
  box([a, b], [3.86, 4.3], [0, 0.42], dark(94));
  box([a, b], [4.3, 4.72], [0, 0.56], dark(86));
  box([a, b], [4.72, 4.96], [0, 0.68], dark(100));
}
const iron = 84;
/** A fluted pier on a block. */
const pier = ([a, b]: Spot) => {
  box([a, b], [0, 3.88], [-0.3, 0.06], dark(iron));
  const many = Math.max(2, Math.round((b - a) / 0.115));
  const wide = (b - a) / many;
  for (let i = 0; i < many; i += 1)
    box(
      [a + (i + 0.22) * wide, a + (i + 0.78) * wide],
      [0.62, 3.62],
      [0.06, 0.1],
      dark(iron * 1.35)
    );
  box([a - 0.02, b + 0.02], [0, 0.55], [0, 0.14], dark(iron * 0.9));
  box([a - 0.02, b + 0.02], [3.66, 3.88], [0, 0.14], dark(iron * 1.1));
};
pier([0.06, 0.6]);
pier([5.12, 6.22]);
pier([7.76, 9.12]);
box([W - 0.24, W], [0, 3.88], [-0.3, 0.03], dark(iron));
box([0, 0.06], [0, 3.88], [-0.3, 0.02], dark(iron));
// Small lights over the two show windows, a slim post between.
light(h, [0.6, 2.92], [3.18, 3.88], -0.05, { wood: 110, tint: 64, lights: 2 });
light(h, [3.06, 5.12], [3.18, 3.88], -0.05, { wood: 126, tint: 96, lights: 2 });
light(h, [0.6, 2.92], [1.32, 3.18], -0.05, {
  wood: 80,
  tint: 60,
  deep: 0.1,
  bar: 0.06,
});
face(block([0.68, 2.84], [1.4, 2.14]), -0.13, dark(122));
light(h, [3.06, 5.12], [1.32, 3.18], -0.05, {
  wood: 88,
  tint: 58,
  deep: 0.1,
  lights: 2,
  bar: 0.07,
});
box([2.92, 3.06], [1.2, 3.88], [-0.12, 0.04], dark(128));
box([0.6, 5.12], [1.2, 1.34], [-0.1, 0.12], dark(104));
// Under the windows, behind the hatch: the way down to the laundry.
face(block([0.6, 5.12], [0, 1.2]), -0.02, dark(60));
face(block([0.95, 2.1], [0, 1.2]), 0, dark(26));
// The hotel's door between the fluted piers.
const door: Spot = [6.22, 7.76];
face(block(door, [0, 3.88]), -0.7, dark(48));
for (const x of door) box([x - 0.02, x + 0.02], [0, 3.88], [-0.7, 0], dark(70));
box(door, [0, 0.16], [-0.7, 0.1], dark(112));
light(h, [6.28, 7.7], [2.72, 3.4], -0.55, { wood: 84, tint: 54 });
for (const [a, b] of [
  [6.28, 6.99],
  [6.99, 7.7],
] as const) {
  light(h, [a, b], [1.2, 2.7], -0.55, { wood: 78, tint: 50, bar: 0.1 });
  light(h, [a, b], [0.16, 1.2], -0.55, {
    wood: 78,
    tint: 68,
    bar: 0.1,
    deep: 0.03,
  });
}

box([3.1, 5.08], [2.7, 2.76], [-0.1, -0.01], dark(88));

/** The cellar hatch: a kerb, slanting boards with the laundry's name. */
const hatch: Spot = [1.42, 3.9];
box([0.5, 4.2], [0, 0.16], [0.95, 1.1], dark(120));
box([4.1, 4.2], [0, 0.16], [0, 1.1], dark(120));
box([0.5, 0.6], [0, 0.16], [0, 1.1], dark(120));
face(block([0.6, 4.1], [0.02, 0.04]), 1, dark(40));
box([0.6, 4.1], [0, 0.03], [0, 0.95], dark(26));
for (const x of [hatch[0], hatch[1]])
  box([x - 0.02, x + 0.02], [0.16, 1.32], [0.02, 0.06], dark(60));
for (const y of [0.9, 1.32]) {
  box([hatch[1], 4.2], [y - 0.02, y + 0.02], [0.02, 0.06], dark(60));
  box([4.16, 4.2], [y - 0.02, y + 0.02], [0.04, 1.04], dark(60));
}
box([4.16, 4.2], [0, 1.34], [1, 1.04], dark(60));
// Its board stands square to the wall, to be read from up and down the street.
box([1.32, 1.4], [1.22, 1.27], [0.1, 1.06], dark(110));
for (const z of [0.2, 1.02])
  box([1.34, 1.38], [0.03, 0.68], [z - 0.02, z + 0.02], dark(90));
shell(h, W, TOP - 0.1);

export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    9,
    [
      {
        x: [1.42, 2.5],
        y: [2.2, 2.72],
        z: -0.13,
        shows: words('#3d3b38', [
          { text: 'COMFORT', at: [0.5, 0.34, 0.24], wide: 0.86, arch: 0.08 },
          { text: '21', at: [0.5, 0.62, 0.2], wide: 0.16 },
          { text: 'HOTEL', at: [0.5, 0.94, 0.26], wide: 0.86 },
        ]),
      },
      // What the photo shows well: the right window.
      { x: [3.13, 5.05], y: [1.38, 2.72], z: -0.045, shows: '07' },
    ],
    [
      {
        outline: block([0, W], [4.95, TOP - 0.1]),
        holes: openings,
        tint: WALL,
      },
      // The bare wall over the low noodle shop, seen from far up the street.
      {
        outline: block([-12, 0], [0, TOP - 0.1]),
        tint: 158,
        side: { x: -0.004, way: -1 },
      },
    ]
  );
