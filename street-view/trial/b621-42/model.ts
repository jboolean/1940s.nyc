/** 86 Perry Street (block 621 lot 42): five floors, front fire escape, pale basement. */
import { Shape, ShapeGeometry } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, points, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, course } from '../row.ts';

const upper = (px: number, py: number): [number, number] => [
  566 + px / 3.006,
  29 + py / 3.006,
];
const lower = (px: number, py: number): [number, number] => [
  566 + px / 3.006,
  488 + py / 3.006,
];

const W = 6.1;
const TOP = 17.0;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0043',
    start: [-7, 1.6, 17],
    pairs: [
      at(0, 17.2, 0.62, ...upper(232, 143)),
      at(0.53, 15.35, 0, ...upper(203, 462)),
      at(0.53, 13.5, 0, ...upper(204, 708)),
      at(5.52, 15.35, 0, ...upper(558, 710)),
      at(0.53, 10.2, 0, ...upper(215, 1165)),
      at(2.5, 12.25, 0, ...upper(373, 980)),
      at(0.53, 9.0, 0, ...upper(224, 1337)),
      at(5.9, 13.4, 1, ...upper(714, 940)),
      at(4.48, 5.3, 0, ...lower(538, 582)),
      at(5.52, 2.4, 0, ...lower(602, 996)),
      at(6.1, 2.3, 0, ...lower(650, 1006)),
      at(6.1, 0, 0, ...lower(652, 1296)),
    ],
    masks: [
      [
        upper(0, 0),
        upper(823, 0),
        upper(823, 420),
        upper(655, 275),
        upper(585, 295),
        upper(550, 275),
        upper(430, 310),
        upper(335, 230),
        upper(335, 140),
        upper(300, 122),
        upper(240, 145),
        upper(140, 145),
        upper(0, 205),
      ],
      [
        lower(0, 845),
        lower(40, 845),
        lower(490, 1160),
        lower(500, 1340),
        lower(310, 1360),
        lower(0, 1380),
      ],
      [
        lower(0, 1440),
        lower(50, 1440),
        lower(110, 1320),
        lower(195, 1440),
        lower(705, 1455),
        lower(705, 1500),
        lower(0, 1500),
      ],
    ],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill, add } = h;

for (const centre of [1.05, 3.02, 5.0]) {
  for (const [foot, top] of [
    [13.5, 15.35],
    [10.2, 12.25],
    [6.85, 9.0],
    [2.4, 5.3],
  ] as const) {
    window(centre, 0.52, 0.09, [foot, top, top], -0.18, 90);
    box([centre - 0.64, centre + 0.64], [top, top + 0.36], [0, 0.05], {
      tint: 105,
    });
    if (foot > 3) sill(centre - 0.66, centre + 0.66, foot - 0.02);
  }
}

// Cornice, as 78's but higher.
const Y = 2.0;
const profile: Spot[] = [
  [-0.7, 13.6],
  [0, 13.6],
  [0.07, 13.64],
  [0.09, 13.78],
  [0.04, 13.82],
  [0.04, 14.54],
  [0.2, 14.6],
  [0.22, 14.72],
  [0.52, 14.76],
  [0.54, 14.9],
  [0.62, 15.02],
  [0.62, 15.2],
  [-0.7, 15.26],
];
run(
  profile.map(([z, y]): Spot => [z, y + Y]),
  [0, W],
  { tint: 62, sky: 170 }
);
for (let x = 0.05; x < W - 0.1; x += 0.52)
  box([x, x + 0.18], [14.25 + Y, 14.76 + Y], [0.04, 0.45], { tint: 75 });
course(h, [0, W], 15.8, 0.08);

body(h, W, TOP);
// The side wall standing forward of 84: the photo shows it.
const side = new ShapeGeometry(new Shape(points(block([0, 2], [0, TOP]))));
side.rotateY(-Math.PI / 2);
side.translate(-0.006, 0, -2);
add(side, {});

// Pale basement: two arched windows and a door.
const low: Spot[][] = [];
for (const [x0, x1, foot, spring, top] of [
  [1.1, 2.0, 0.35, 1.4, 1.7],
  [3.05, 3.95, 0.35, 1.4, 1.7],
  [4.85, 5.7, 0.35, 1.95, 1.95],
] as const) {
  const hole = arched(x0, x1, foot, spring, top);
  low.push(hole);
  reveal(hole, [-0.3, 0], { tint: 60 });
  face(hole, -0.3, { tint: 35 });
}
box([4.8, 5.95], [0, 0.35], [0, 0.35], { tint: 130 });
face(block([0, W], [0, 2.3]), 0.01, {}, low);
face(block([0, W], [2.3, TOP]), 0, {}, openings);

// Fire escape.
const iron = { tint: 30 };
for (const [y, x0, x1] of [
  [13.4, 3.9, 5.9],
  [10.1, 2.3, 5.9],
  [6.6, 3.0, 5.9],
  [5.2, 0.5, 3.7],
] as const) {
  box([x0, x1], [y - 0.08, y], [0, 1], iron);
  box([x0, x1], [y + 0.98, y + 1.02], [0.97, 1], iron);
  for (const x of [x0, x1 - 0.03])
    box([x, x + 0.03], [y + 0.98, y + 1.02], [0, 1], iron);
  for (let x = x0; x <= x1; x += 0.19)
    box([x, x + 0.02], [y, y + 1], [0.97, 0.99], iron);
}
for (const [xa, ya, xb, yb] of [
  [4.0, 10.1, 5.6, 13.4],
  [3.2, 6.6, 4.9, 10.1],
  [2.2, 5.2, 4.0, 6.6],
] as const)
  for (let i = 1; i < 14; i += 1) {
    const x = xa + ((xb - xa) * i) / 14;
    const y = ya + ((yb - ya) * i) / 14;
    box([x - 0.12, x + 0.12], [y - 0.03, y + 0.02], [0.3, 0.85], iron);
  }
for (const x of [1.9, 2.35]) box([x, x + 0.04], [4.0, 11.1], [1, 1.04], iron);

export const build = (kit: Kit) => house(kit, h, photos);
