/**
 * 19 Bowery (block 289 lot 8): the Marathon Hotel over a barber, a drinks
 * stand and the Marathon Bar & Grill, with iron stairs across the front.
 * Measured in `../b289-9/row.ts`.
 */
import { CylinderGeometry, SphereGeometry } from 'three';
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

export const photos = photosOf(8);
const W = LOTS[8].width;
const TOP = 15.9;
const h = maker();
const { add, box, face, run, openings } = h;
const dark = (tint: number) => ({ hidden: true, tint });

// The second floor: wide windows between fluted columns and pale piers.
const SECOND: Spot[] = [
  [0.4, 1.15],
  [2.05, 2.85],
  [3.3, 4.1],
  [4.55, 5.35],
  [6.15, 6.95],
  [7.4, 8.2],
  [8.65, 9.45],
];
for (const [i, x] of SECOND.entries())
  sash(h, x, [4.6, 5.98, 5.98], {
    wall: 96,
    wood: 92,
    glass: 120,
    sill: false,
    shade: [0.4, 0, 0.5, 0.2, 0.3, 0, 0.6][i],
  });
for (const at of [1.6, 5.75, 9.9]) {
  box([at - 0.2, at + 0.2], [4.48, 6], [0, 0.1], dark(150));
  box([at - 0.24, at + 0.24], [5.72, 5.78], [0, 0.15], dark(140));
  box([at - 0.23, at + 0.23], [5.82, 6], [0, 0.17], dark(132));
}
for (const at of [3.07, 4.32, 7.17, 8.42])
  for (let i = -1; i <= 1; i += 1)
    box(
      [at + i * 0.12 - 0.035, at + i * 0.12 + 0.035],
      [4.55, 5.98],
      [0, 0.05],
      dark(104)
    );
run(
  [
    [0, 5.98],
    [0.12, 5.99],
    [0.13, 6.16],
    [0.18, 6.2],
    [0.12, 6.24],
    [0.12, 6.48],
    [0.2, 6.56],
    [0.2, 6.64],
    [0.1, 6.68],
    [0.1, 7],
    [0.2, 7.06],
    [0.24, 7.2],
    [0.42, 7.28],
    [0.44, 7.38],
    [0, 7.44],
  ],
  [0, W],
  dark(92)
);

// Three floors of brick, pale piers between tall windows.
for (const [i, centre] of [1.2, 3.2, 5.19, 7.18, 9.18].entries())
  for (const [floor, [foot, top]] of [
    [7.62, 9.45],
    [10.4, 11.95],
    [12.95, 14.35],
  ].entries()) {
    const x: Spot = [centre - 0.55, centre + 0.55];
    sash(h, x, [foot!, top!, top!], {
      wall: 150,
      sill: floor > 0,
      shade: [0.5, 0.2, 0, 0.4, 0][(i + floor * 2) % 5],
    });
    run(
      [
        [0, top! + 0.02],
        [0.05, top! + 0.04],
        [0.07, top! + 0.16],
        [0.13, top! + 0.22],
        [0.13, top! + 0.3],
        [0, top! + 0.33],
      ],
      [x[0] - 0.14, x[1] + 0.14],
      dark(128)
    );
  }
for (const at of [0.22, 2.2, 4.2, 6.18, 8.18, W - 0.22])
  box([at - 0.2, at + 0.2], [7.44, 14.8], [0, 0.07], dark(158));
const high = openings.filter((hole) => hole[0]![1] > 7);
face(
  block([0, W], [4.4, 7.4]),
  0,
  dark(96),
  openings.filter((hole) => !high.includes(hole))
);
run(
  [
    [0, 14.75],
    [0.08, 14.77],
    [0.1, 14.95],
    [0.06, 15],
    [0.06, 15.3],
    [0.22, 15.42],
    [0.24, 15.55],
    [0.44, 15.64],
    [0.48, TOP],
    [0, TOP],
  ],
  [0, W],
  dark(118)
);
for (let x = 0.2; x < W - 0.2; x += 0.7)
  box([x, x + 0.16], [15.02, 15.55], [0.05, 0.32], dark(126));

// The dark cornice over all the shops, its shelf and its end.
run(
  [
    [-0.3, 3.42],
    [0.05, 3.44],
    [0.07, 3.76],
    [0.14, 3.8],
    [0.14, 3.9],
    [0.24, 4],
    [0.26, 4.14],
    [0.4, 4.22],
    [0.42, 4.42],
    [0, 4.5],
  ],
  [0, W],
  dark(62)
);
box([W - 0.42, W], [3.6, 4.44], [0, 0.46], dark(74));

// The barber: a glazed front between striped posts, then his door.
box([0, 0.3], [0, 3.44], [-0.3, 0.05], dark(84));
face(block([0.3, 1.2], [0, 3.44]), -0.35, dark(52));
light(h, [0.34, 1.16], [0.14, 2.35], -0.3, { wood: 76, tint: 44, bar: 0.11 });
box([0.3, 1.2], [0, 0.14], [-0.35, 0.03], dark(104));
light(h, [1.2, 3.12], [2.72, 3.44], -0.02, { wood: 128, tint: 70, lights: 2 });
light(h, [1.2, 3.12], [0.78, 2.72], -0.02, { wood: 118, tint: 56, deep: 0.1 });
box([1.2, 3.12], [0.7, 0.8], [-0.1, 0.09], dark(124));
light(h, [1.2, 3.12], [0.08, 0.7], -0.02, {
  wood: 84,
  tint: 70,
  lights: 2,
  deep: 0.04,
});
for (const x of [1.2, 3.12]) {
  box([x - 0.05, x + 0.05], [0, 3.44], [-0.1, 0.06], dark(172));
  for (let y = 0.9; y < 2.7; y += 0.2)
    h.slab(
      [
        [x - 0.052, y],
        [x + 0.052, y + 0.07],
        [x + 0.052, y + 0.15],
        [x - 0.052, y + 0.08],
      ],
      [0.05, 0.064],
      dark(66)
    );
}
face(block([3.17, 3.95], [0, 3.44]), -0.5, dark(38));
box([3.17, 3.95], [0, 0.14], [-0.5, 0.02], dark(100));
light(h, [3.22, 3.9], [0.14, 2.3], -0.46, { wood: 72, tint: 40, bar: 0.1 });
// The drinks stand: a counter, shelves behind, a cloth over the opening.
box([3.95, 4.05], [0, 3.44], [-0.6, 0.04], dark(72));
face(block([4.05, 4.88], [0, 3.44]), -0.6, dark(36));
box([4.05, 4.88], [0, 1.02], [-0.6, 0.12], dark(70));
box([4.02, 4.9], [1.02, 1.08], [-0.6, 0.2], dark(128));
for (const y of [1.5, 1.95, 2.35]) {
  box([4.05, 4.88], [y, y + 0.03], [-0.6, -0.4], dark(92));
  for (let x = 4.12; x < 4.82; x += 0.1)
    box(
      [x, x + 0.055],
      [y + 0.03, y + 0.24],
      [-0.55, -0.49],
      dark(60 + ((x * 370) % 70))
    );
}
box([4.02, 4.9], [2.72, 3.4], [-0.02, 0.06], dark(58));
run(
  [
    [0.04, 3.4],
    [0.5, 3.12],
    [0.5, 2.92],
    [0.48, 2.92],
    [0.47, 3.1],
    [0.04, 3.36],
  ],
  [4, 4.92],
  dark(86)
);
// The bar: a tiled pent roof on brackets, a dark window, a painted panel.
const bar: Spot = [4.96, 7.72];
light(h, bar, [3.14, 3.44], -0.04, {
  wood: 60,
  tint: 120,
  lights: 3,
  bar: 0.05,
});
const tiles: Spot[] = [
  [0, 2.72],
  [0.52, 2.74],
  [0.56, 2.8],
];
for (let i = 6; i >= 0; i -= 1)
  tiles.push(
    [0.08 * i + 0.09, 3.15 - 0.046 * (i + 1)],
    [0.08 * i, 3.18 - 0.046 * i]
  );
run(tiles, [4.94, 8.06], dark(108));
light(h, bar, [1.36, 2.74], -0.04, {
  wood: 66,
  tint: 36,
  lights: 2,
  deep: 0.08,
  bar: 0.09,
});
box([bar[0], bar[1]], [1.28, 1.38], [-0.1, 0.06], dark(84));
light(h, bar, [0.5, 1.28], -0.03, {
  wood: 58,
  tint: 66,
  deep: 0.03,
  lights: 2,
});
box(bar, [0, 0.5], [-0.1, 0.02], dark(92));
box([4.88, 4.96], [0, 3.44], [-0.1, 0.05], dark(64));
// The hotel's entry, deep and dark, between a post and the last pier.
box([7.72, 8.06], [0, 3.44], [-0.3, 0.03], dark(70));
const entry: Spot = [8.06, 9.72];
face(block(entry, [0, 3.44]), -1.3, dark(38));
for (const x of entry)
  box([x - 0.02, x + 0.02], [0, 3.44], [-1.3, 0], dark(62));
box(entry, [0, 0.15], [-1.3, 0.08], dark(112));
box(entry, [0.15, 0.3], [-1.3, -0.4], dark(100));
light(h, [8.1, 9.68], [2.5, 3.2], -1.22, { wood: 82, tint: 56 });
for (const [a, b] of [
  [8.1, 8.89],
  [8.89, 9.68],
] as const)
  light(h, [a, b], [0.3, 2.48], -1.22, { wood: 78, tint: 48, bar: 0.12 });
box([9.72, W], [0, 3.42], [-0.3, 0.05], dark(98));
for (const y of [0.6, 0.9, 3.02])
  box([9.7, W + 0.01], [y, y + 0.06], [0, 0.09], dark(108));
box([9.7, W + 0.01], [3.2, 3.42], [0, 0.14], dark(112));

/** The barber's pole on the sidewalk, with its globe. */
const [px, pz] = [3.3, 1.46];
const round = (
  r0: number,
  r1: number,
  y0: number,
  y1: number,
  tint: number
) => {
  const part = new CylinderGeometry(r1, r0, y1 - y0, 14);
  part.translate(px, (y0 + y1) / 2, pz);
  add(part, dark(tint));
};
round(0.15, 0.13, 0, 0.16, 70);
round(0.055, 0.055, 0.16, 1.1, 74);
round(0.11, 0.11, 1.1, 1.34, 150);
round(0.12, 0.12, 1.34, 1.38, 90);
for (let i = 0; i < 10; i += 1)
  round(0.085, 0.085, 1.38 + i * 0.056, 1.436 + i * 0.056, i % 2 ? 84 : 186);
round(0.13, 0.13, 1.94, 2, 176);
const globe = new SphereGeometry(0.13, 16, 12);
globe.translate(px, 2.12, pz);
add(globe, dark(214));
// Rails round the cellar stairs before the barber.
for (const y of [0.5, 1.05]) {
  box([1.3, 3.3], [y - 0.02, y + 0.02], [1.34, 1.38], dark(64));
  box([1.28, 1.32], [y - 0.02, y + 0.02], [0.1, 1.38], dark(64));
}
for (const x of [1.3, 2.3])
  box([x - 0.025, x + 0.025], [0, 1.1], [1.335, 1.385], dark(64));
box([1.35, 3.25], [0.005, 0.02], [0.15, 1.3], dark(30));
shell(h, W, TOP - 0.1);

const upright = (x: Spot) => ({
  x,
  y: [1.16, 2.7] as Spot,
  z: 0.062,
  shows: words(
    '#bbb8af',
    [...'HOTEL'].map((text, i) => ({
      text,
      at: [0.5, 0.18 + i * 0.187, 0.13] as [number, number, number],
      wide: 0.46,
      tint: '#33312e',
    }))
  ),
});
export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    8,
    [
      upright([7.76, 8.02]),
      upright([9.86, 10.14]),
      {
        x: [6.44, 7.56],
        y: [1.5, 2.6],
        z: -0.112,
        shows: words('#242321', [
          { text: 'MARATHON', at: [0.5, 0.3, 0.17], wide: 0.86, arch: 0.05 },
          { text: '19', at: [0.5, 0.58, 0.15], wide: 0.14 },
          { text: 'BAR & GRILL', at: [0.5, 0.88, 0.16], wide: 0.94 },
        ]),
      },
    ],
    [{ outline: block([0, W], [7.4, TOP - 0.1]), holes: high, tint: 140 }]
  );
