/**
 * 15 Bowery (block 289 lot 6): Fuerst Restaurant under a row of seven windows,
 * then three floors of brick behind a fire escape. Measured in
 * `../b289-9/row.ts`.
 */
import {
  finish,
  light,
  LOTS,
  photosOf,
  sash,
  shell,
  words,
} from '../b289-9/row.ts';
import type { Kit } from '../page.ts';
import { block, maker, type Spot } from '../parts.ts';

export const photos = photosOf(6);
const W = LOTS[6].width;
const TOP = 13.85;
const h = maker();
const { box, face, run, openings } = h;

for (let i = 0; i < 7; i += 1) {
  const x0 = 0.15 + i * 0.985;
  sash(h, [x0, x0 + 0.8], [3.62, 5.2, 5.2], {
    wall: 130,
    wood: 160,
    sill: false,
    shade: i === 6 ? 0.9 : 0,
  });
}
for (const [i, x0] of [0.1, 2.12, 4.1, 6.1].entries())
  for (const [floor, [foot, top]] of [
    [6.55, 8.25],
    [9, 10.45],
    [11.2, 12.45],
  ].entries()) {
    sash(h, [x0, x0 + 1], [foot!, top!, top!], {
      wall: 150,
      shade: [0.5, 0, 0.3][(i + floor * 2) % 3],
    });
    box([x0 - 0.1, x0 + 1.1], [top!, top! + 0.2], [0, 0.05], {
      hidden: true,
      tint: 128,
    });
  }
// The photos show the wall up to the lowest landing; above it stands the iron.
const LEVEL = 6.3;
const EDGE = 6.95;
const above = openings.filter((hole) => hole[0]![1] > LEVEL);
face(
  [
    [0, 3.58],
    [W, 3.58],
    [W, 5.24],
    [EDGE, 5.24],
    [EDGE, LEVEL],
    [0, LEVEL],
  ],
  0,
  { tint: 140 },
  openings.filter((hole) => !above.includes(hole))
);
run(
  [
    [0, 12.72],
    [0.07, 12.74],
    [0.09, 12.9],
    [0.05, 12.95],
    [0.05, 13.32],
    [0.2, 13.4],
    [0.22, 13.52],
    [0.42, 13.6],
    [0.46, TOP],
    [0, TOP],
  ],
  [0, W],
  { hidden: true, tint: 104 }
);
for (let x = 0.12; x < W - 0.2; x += 0.62)
  box([x, x + 0.16], [12.98, 13.52], [0.05, 0.3], { hidden: true, tint: 112 });

// The shelf and board over the shop; a sign hides its left end.
for (const [x, hidden] of [
  [[0, 0.8], true],
  [[0.8, W], false],
] as [Spot, boolean][])
  run(
    [
      [-0.04, 2.95],
      [0.05, 2.96],
      [0.05, 3.32],
      [0.12, 3.36],
      [0.14, 3.44],
      [0.3, 3.48],
      [0.32, 3.6],
      [0, 3.62],
    ],
    x,
    { hidden, tint: 142 }
  );
const dark = (tint: number) => ({ hidden: true, tint });
// The stairs' door in its recess, between two piers.
box([0, 0.26], [0, 2.95], [-0.3, 0.05], { hidden: true, tint: 128 });
box([1.38, 1.74], [0, 2.95], [-0.3, 0.05], { hidden: true, tint: 132 });
const entry: Spot = [0.26, 1.38];
face(block(entry, [0, 2.95]), -0.8, dark(70));
for (const x of entry)
  box([x - 0.02, x + 0.02], [0, 2.95], [-0.8, 0], dark(84));
box(entry, [0, 0.14], [-0.8, 0.02], dark(120));
light(h, [0.34, 1.3], [0.14, 2.25], -0.74, {
  lights: 1,
  bar: 0.13,
  wood: 92,
  tint: 46,
});
light(h, [0.34, 1.3], [2.3, 2.9], -0.74, { wood: 92, tint: 50 });

// The restaurant: a row of small lights above, tilted open, on a rail.
const shop: Spot = [1.74, W];
const posts = [1.74, 2.82, 3.9, 4.95, 6, 6.95, W];
posts.slice(1).forEach((b, i) =>
  light(h, [posts[i]!, b], [2.32, 2.96], -0.02, {
    wood: 118,
    tint: 52,
    bar: 0.05,
  })
);
box(shop, [2.2, 2.33], [-0.1, 0.05], dark(112));
for (const [a, b] of [
  [2.9, 3.86],
  [3.96, 4.9],
] as const)
  h.run(
    [
      [0, 2.86],
      [0.02, 2.88],
      [0.3, 2.68],
      [0.28, 2.66],
    ],
    [a, b],
    dark(132)
  );
// Its door stands back, dark.
face(block([1.74, 2.86], [0, 2.22]), -0.75, dark(38));
box([1.74, 2.86], [0, 0.14], [-0.75, 0.02], dark(112));
box([2.8, 2.86], [0, 2.22], [-0.75, 0.02], dark(74));
box([1.74, 1.78], [0, 2.22], [-0.75, 0.02], dark(74));
light(h, [1.84, 2.76], [0.14, 2.1], -0.7, { wood: 70, tint: 34, bar: 0.12 });
// The show window over panels.
light(h, [2.86, 6.08], [0.68, 2.22], -0.03, {
  wood: 96,
  tint: 40,
  deep: 0.1,
  bar: 0.06,
});
box([2.84, 6.12], [0.6, 0.69], [-0.1, 0.1], dark(150));
light(h, [2.86, 6.08], [0.1, 0.6], -0.03, {
  wood: 86,
  tint: 62,
  lights: 3,
  deep: 0.04,
});
box([6.08, 6.28], [0, 2.22], [-0.1, 0.05], dark(140));
light(h, [6.28, W - 0.08], [1.52, 2.22], -0.03, {
  wood: 104,
  tint: 52,
  deep: 0.1,
});
box([6.28, W - 0.08], [1.44, 1.54], [-0.1, 0.07], dark(140));
light(h, [6.28, W - 0.08], [0.1, 1.44], -0.03, {
  wood: 92,
  tint: 76,
  lights: 2,
  deep: 0.04,
});
box([W - 0.08, W], [0, 2.95], [-0.1, 0.05], dark(120));
box([2.86, W], [0, 0.1], [-0.1, 0.1], dark(96));
shell(h, W, TOP - 0.1);

export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    6,
    [
      {
        x: [3.72, 5.16],
        y: [1.42, 2.12],
        z: -0.12,
        shows: words('#282725', [
          { text: 'FUERST', at: [0.5, 0.3, 0.22], wide: 0.7, arch: 0.1 },
          { text: '15', at: [0.5, 0.62, 0.17], wide: 0.09 },
          { text: 'RESTAURANT', at: [0.5, 0.92, 0.2], wide: 0.94 },
        ]),
      },
      // Its two bills, as the photos show them.
      { x: [3, 3.68], y: [0.78, 1.74], z: -0.02, shows: '04' },
      { x: [5.2, 5.94], y: [0.8, 1.72], z: -0.02, shows: '05', gain: 0.85 },
    ],
    [
      {
        outline: [
          [0, LEVEL],
          [EDGE, LEVEL],
          [EDGE, 5.24],
          [W, 5.24],
          [W, TOP - 0.1],
          [0, TOP - 0.1],
        ],
        holes: above,
        tint: 142,
      },
    ]
  );
