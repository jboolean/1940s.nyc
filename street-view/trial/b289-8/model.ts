/**
 * 19 Bowery (block 289 lot 8): the Marathon Hotel over a barber, a drinks
 * stand and the Marathon Bar & Grill, with iron stairs across the front.
 * Measured in `../b289-9/row.ts`.
 */
import { CylinderGeometry, SphereGeometry } from 'three';
import {
  finish,
  framed,
  frontPicture,
  LOTS,
  photosOf,
  shell,
  words,
} from '../b289-9/row.ts';
import type { Kit } from '../page.ts';
import { block, maker, type Spot } from '../parts.ts';
import { bent, type Piece } from '../wrap.ts';

export const photos = photosOf(8);
/** The front is partly made by an image model, from the photos. */
export const isRemade = true;
const front = await frontPicture('289-8-bowery.1');
const W = LOTS[8].width;
const TOP = 15.9;
const h = maker();
const { add, box, face, run, openings } = h;
const dark = (tint: number) => ({ hidden: true, tint });
const like = (piece: Piece, tint?: number) => ({
  hidden: true,
  tint,
  front: piece,
});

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
const PANES = [68, 248, 343, 438, 248, 343, 767];
for (const [i, x] of SECOND.entries()) {
  const [left, wide] = [PANES[i]!, i % 6 ? 65 : 92];
  framed(
    h,
    block(x, [4.6, 5.98]).reverse(),
    { front: [left, 1246, left + wide, 1394] },
    { wall: 96 }
  );
}
for (const at of [1.6, 5.75, 9.9]) {
  box(
    [at - 0.2, at + 0.2],
    [4.48, 6],
    [0, 0.1],
    like([211, 1238, 235, 1385], 150)
  );
  box([at - 0.24, at + 0.24], [5.72, 5.78], [0, 0.15], dark(140));
  box([at - 0.23, at + 0.23], [5.82, 6], [0, 0.17], dark(132));
}
for (const at of [3.07, 4.32, 7.17, 8.42])
  for (let i = -1; i <= 1; i += 1)
    box(
      [at + i * 0.12 - 0.035, at + i * 0.12 + 0.035],
      [4.55, 5.98],
      [0, 0.05],
      like([318, 1246, 334, 1390], 104)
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
  like([240, 1155, 510, 1212], 92)
);

// Three floors of brick, pale piers between tall windows.
const CENTRES = [1.2, 3.2, 5.19, 7.18, 9.18];
/** Of each floor: foot and top, and the same two in the picture. */
const FLOORS = [
  [7.62, 9.45, 1143, 990],
  [10.4, 11.95, 887, 733],
  [12.95, 14.35, 627, 470],
] as const;
CENTRES.forEach((centre, bay) => {
  const x: Spot = [centre - 0.55, centre + 0.55];
  const at = 174.8 * bay;
  for (const [floor, [foot, top, low, high]] of FLOORS.entries()) {
    framed(
      h,
      block(x, [foot, top]).reverse(),
      { front: [66 + at, high, 160 + at, low] },
      { wall: 140 }
    );
    if (floor)
      box(
        [x[0] - 0.12, x[1] + 0.12],
        [foot - 0.15, foot],
        [0, 0.1],
        like([57 + at, 888, 165 + at, 901], 142)
      );
    run(
      [
        [0, top + 0.02],
        [0.05, top + 0.04],
        [0.07, top + 0.16],
        [0.13, top + 0.22],
        [0.13, top + 0.3],
        [0, top + 0.33],
      ],
      [x[0] - 0.24, x[1] + 0.24],
      like([42, 959, 181, 988], 128)
    );
  }
});
for (const [i, at] of [0.22, 2.2, 4.2, 6.18, 8.18, W - 0.22].entries())
  box([at - 0.2, at + 0.2], [7.44, 14.8], [0, 0.07], {
    hidden: true,
    tint: 160,
    // Smooth and pale in the photos: the picture's stone, in lengths.
    front: Array.from({ length: 8 }, (_, k) => ({
      x: [at - 0.2, at + 0.2] as Spot,
      y: [7.44 + k * 0.92, 8.36 + k * 0.92] as Spot,
      shows: [
        413 + ((i * 7 + k * 3) % 5) * 12,
        964,
        447 + ((i * 7 + k * 3) % 5) * 12,
        986,
      ] as Piece,
    })),
  });
const high = openings.filter((hole) => hole[0]![1] > 7);
face(
  block([0, W], [4.4, 7.4]),
  0,
  like([230, 1440, 500, 1474], 88),
  openings.filter((hole) => !high.includes(hole))
);
face(
  block([0, W], [7.4, TOP - 0.1]),
  0,
  {
    hidden: true,
    tint: 140,
    front: bent(
      [
        [0, 0],
        ...CENTRES.flatMap((centre, bay): Spot[] => [
          [centre - 0.55, 66 + 174.8 * bay],
          [centre + 0.55, 160 + 174.8 * bay],
        ]),
        [W, 927],
      ],
      [
        [7.4, 1156],
        ...FLOORS.flatMap(([foot, top, low, up]): Spot[] => [
          [foot, low],
          [top, up],
          [top + 0.33, up - 32],
        ]),
        [TOP, 390],
      ]
    ),
  },
  high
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
  like([0, 2, 927, 50], 118)
);
for (let x = 0.2; x < W - 0.2; x += 0.7)
  box(
    [x, x + 0.16],
    [15.02, 15.55],
    [0.05, 0.32],
    like([362, 56, 384, 136], 126)
  );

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
  like([20, 1408, 700, 1488], 62)
);
box([W - 0.42, W], [3.6, 4.44], [0, 0.46], like([704, 1412, 728, 1486], 74));

// The barber: a glazed front between striped posts, then his door.
box([0, 0.3], [0, 3.44], [-0.3, 0.05], like([2, 1500, 30, 1780], 84));
face(block([0.3, 1.2], [0.14, 3.44]), -0.3, like([615, 1500, 682, 1782]));
box([0.3, 1.2], [0, 0.14], [-0.35, 0.03], like([540, 1786, 690, 1796], 104));
face(block([1.2, 3.12], [2.72, 3.44]), -0.04, like([372, 1490, 502, 1524], 92));
face(block([1.2, 3.12], [0.78, 2.72]), -0.06, like([753, 1500, 882, 1712]));
box([1.2, 3.12], [2.68, 2.76], [-0.06, 0.03], like([40, 1560, 200, 1569], 124));
box([1.2, 3.12], [0.7, 0.8], [-0.1, 0.09], like([362, 1708, 512, 1717], 124));
face(block([1.2, 3.12], [0, 0.7]), -0.03, like([753, 1722, 888, 1786]));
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
face(block([3.17, 3.95], [0.14, 3.44]), -0.4, like([548, 1500, 612, 1782]));
box([3.17, 3.95], [0, 0.14], [-0.5, 0.02], like([540, 1786, 690, 1796], 100));
// The drinks stand: a counter, shelves behind, a cloth over the opening.
box([3.95, 4.05], [0, 3.44], [-0.4, 0.04], like([206, 1570, 220, 1780], 72));
box([4.05, 4.88], [0, 1.02], [-0.4, 0.12], like([44, 1720, 125, 1784]));
box([4.02, 4.9], [1.02, 1.08], [-0.4, 0.2], like([44, 1706, 200, 1713], 128));
for (const [y, piece] of [
  [1.08, [52, 1632, 118, 1700]],
  [1.53, [55, 1576, 125, 1621]],
  [1.98, [118, 1576, 194, 1621]],
  [2.38, [118, 1632, 194, 1700]],
] as [number, Piece][]) {
  face(block([4.05, 4.88], [y, y + 0.45]), -0.4, like(piece));
  if (y > 1.1) box([4.05, 4.88], [y - 0.03, y], [-0.4, -0.25], dark(92));
}
box([4.02, 4.9], [2.72, 3.4], [-0.02, 0.06], like([44, 1432, 120, 1476], 58));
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
  like([200, 1530, 330, 1560], 86)
);
// The bar: a tiled pent roof on brackets, a dark window, a painted panel.
const bar: Spot = [4.96, 7.72];
face(block(bar, [3.1, 3.44]), -0.06, like([216, 1490, 502, 1524]));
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
run(tiles, [4.94, 8.06], like([198, 1528, 522, 1562], 104));
const middle = (bar[0] + bar[1]) / 2;
face(block([bar[0], middle], [1.36, 2.8]), -0.08, like([48, 1626, 198, 1704]));
face(block([middle, bar[1]], [1.36, 2.8]), -0.08, {
  hidden: true,
  // The picture says MANHATTAN; the photo says MARATHON.
  front: [
    { x: [6.42, 7.64], y: [1.98, 2.7], shows: [376, 1645, 500, 1674] },
    { x: [middle, bar[1]], y: [1.36, 2.8], shows: [364, 1562, 512, 1710] },
  ],
});
box(
  [middle - 0.05, middle + 0.05],
  [1.36, 2.8],
  [-0.08, 0.02],
  like([362, 1570, 371, 1704])
);
box(
  [bar[0], bar[1]],
  [1.28, 1.38],
  [-0.1, 0.06],
  like([362, 1708, 512, 1717], 84)
);
for (const [a, b] of [
  [bar[0], middle],
  [middle, bar[1]],
] as const)
  face(block([a, b], [0, 1.28]), -0.03, like([358, 1717, 516, 1796]));
box([4.88, 4.96], [0, 3.44], [-0.1, 0.05], like([206, 1570, 220, 1780], 64));
// The hotel's entry, deep and dark, between a post and the last pier.
box([7.72, 8.06], [0, 3.44], [-0.3, 0.03], like([516, 1735, 540, 1786], 70));
const entry: Spot = [8.06, 9.72];
for (const x of entry)
  box([x - 0.02, x + 0.02], [0, 3.44], [-1.1, 0], dark(56));
box(entry, [0, 0.15], [-1.1, 0.08], like([540, 1786, 690, 1796], 112));
box(entry, [0.15, 0.3], [-1.1, -0.4], like([540, 1786, 690, 1796], 100));
face(block(entry, [0.3, 3.44]), -1.05, like([543, 1498, 685, 1784]));
box([9.72, W], [0, 3.42], [-0.3, 0.05], like([724, 1520, 750, 1770], 98));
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
        y: [1.9, 2.66],
        z: -0.07,
        isClear: true,
        shows: words('transparent', [
          { text: 'MARATHON', at: [0.5, 0.3, 0.17], wide: 0.86, arch: 0.05 },
          { text: '19', at: [0.5, 0.58, 0.15], wide: 0.14 },
          { text: 'BAR & GRILL', at: [0.5, 0.88, 0.16], wide: 0.94 },
        ]),
      },
    ],
    [],
    front
  );
