/**
 * The Henry Kelly building (block 712 lot 21): a white market loft of four
 * bays, with a ledge on scrolls, a pediment and a deep canopy over the street.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  300 + px / 2.0027,
  314 + py / 2.0027,
];

const W = 25.3;
const TOP = 13.6;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00712_0021',
    start: [-30.5, 1.3, 21.1],
    pairs: [
      at(0, 0, 0, 360, 983),
      at(0, 13.6, 0, 360, 384),
      at(25.3, 13.6, 0, 766, 579),
      at(25.3, 0, 0, 766, 964),
    ],
    masks: [
      // The sky.
      [
        seen(135, -20),
        seen(150, 3),
        seen(256, 63),
        seen(254, 190),
        seen(450, 293),
        seen(452, 275),
        seen(480, 272),
        seen(621, 327),
        seen(746, 418),
        seen(746, 450),
        seen(775, 450),
        seen(775, 434),
        seen(853, 406),
        seen(918, 440),
        seen(920, 517),
        seen(1070, 570),
        seen(1070, -20),
      ],
      // The truck, the car, the men and the board.
      [
        seen(-20, 1170),
        seen(25, 1140),
        seen(78, 1140),
        seen(80, 1100),
        seen(110, 1080),
        seen(180, 1105),
        seen(180, 1138),
        seen(250, 1140),
        seen(270, 1130),
        seen(410, 1140),
        seen(430, 1185),
        seen(500, 1172),
        seen(580, 1170),
        seen(600, 1148),
        seen(628, 1155),
        seen(670, 1180),
        seen(672, 1220),
        seen(700, 1268),
        seen(895, 1280),
        seen(895, 1395),
        seen(640, 1375),
        seen(640, 1510),
        seen(-20, 1510),
      ],
      // The car at the right.
      [seen(995, 1145), seen(1070, 1145), seen(1070, 1360), seen(995, 1330)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab } = h;
const plain = (tint: number) => ({ hidden: true, tint });

/** One light: glass in a thin frame, with a shade or a paler patch. */
const GLASS = -0.28;
const light = (
  [x0, x1]: Spot,
  [y0, y1]: Spot,
  glass: number,
  wood: number,
  patches: [Spot, Spot, number][] = []
) => {
  face(block([x0, x1], [y0, y1]), GLASS, plain(glass));
  // Patches are given as parts of the light.
  for (const [i, [xs, ys, tint]] of patches.entries()) {
    const across = xs.map((s) => x0 + s * (x1 - x0)) as Spot;
    const up = ys.map((s) => y0 + s * (y1 - y0)) as Spot;
    face(block(across, up), GLASS + 0.004 * (i + 1), plain(tint));
  }
  const f = 0.055;
  for (const x of [
    [x0, x0 + f],
    [x1 - f, x1],
  ] as Spot[])
    box(x, [y0, y1], [GLASS, GLASS + 0.07], plain(wood));
  for (const y of [
    [y0, y0 + f],
    [y1 - f, y1],
  ] as Spot[])
    box([x0, x1], y, [GLASS, GLASS + 0.07], plain(wood));
};

/** The posts of each floor's windows, from jamb to jamb, bay by bay. */
const ATTIC = [
  [0.66, 2.18, 3.32, 4.48, 5.88],
  [6.96, 8.48, 9.62, 10.85, 12.19],
  [13.28, 14.79, 15.95, 17.2, 18.53],
  [19.61, 20.97, 22.05, 23.13, 24.31],
];
const SECOND = [
  [0.68, 1.77, 3.13, 4.61, 5.82],
  [6.93, 8.0, 9.45, 10.9, 12.14],
  [13.31, 14.4, 15.79, 17.27, 18.52],
  [19.72, 20.73, 21.88, 23.08, 24.36],
];
const FIRST = [
  [0.68, 1.67, 2.6, 4.5, 5.82],
  [6.93, 8.0, 9.03, 10.0, 11.08, 12.14],
  [13.31, 14.43, 15.45, 16.48, 17.57, 18.52],
  [19.72, 21.2, 22.2, 23.25, 24.36],
];

// The third floor: a shallow bay with its panels, window and sill.
const PALE = [
  [185, 192, 188, 135],
  [140, 195, 200, 198],
  [205, 215, 205, 210],
  [200, 205, 208, 150],
];
for (const [bay, posts] of ATTIC.entries()) {
  const [a, b] = [posts[0], posts[4]];
  const drop = bay * 0.04;
  const head = 12.5 - drop;
  const foot = 10.85 - drop;
  const hole = block([a, b], [10.5, 13.26 - drop]);
  openings.push(hole);
  reveal(hole, [GLASS, 0]);
  box([a, b], [head, 13.26 - drop], [GLASS, -0.07]);
  box([a, b], [10.5, foot - 0.1], [GLASS, -0.18]);
  box([a, b], [foot - 0.1, foot], [GLASS, -0.08]);
  for (let i = 0; i < 4; i++) {
    const across: Spot = [posts[i], posts[i + 1]];
    const tone = PALE[bay][i];
    light(across, [foot, 12.02 - drop], tone, 85, [
      ...(bay === 0 && i === 0
        ? ([
            [[0, 1], [0, 0.33], 60],
            [[0, 1], [0.38, 0.55], 215],
          ] as [Spot, Spot, number][])
        : []),
      ...(bay === 3 && i === 3
        ? ([
            [[0.3, 1], [0, 0.32], 50],
            [[0.1, 1], [0.36, 0.52], 225],
          ] as [Spot, Spot, number][])
        : []),
    ]);
    light(across, [12.02 - drop, head], tone > 180 ? 218 : 190, 85, [
      [[0, 1], [0.72, 1], 110],
    ]);
  }
  for (const x of posts.slice(1, 4))
    box([x - 0.06, x + 0.06], [foot, head], [GLASS, -0.17], plain(80));
}

// The two floors under the ledge share a tall bay, a signboard between them.
for (const [bay, posts] of SECOND.entries()) {
  const [a, b] = [posts[0], posts[4]];
  const drop = bay * 0.04;
  const head = 9.2 - drop;
  const foot = 7.14 - drop * 0.7;
  const low = 6.22 - drop * 0.5;
  const hole = block([a, b], [4, head]);
  openings.push(hole);
  reveal(hole, [GLASS, 0]);
  box([a, b], [low, foot - 0.13], [GLASS, -0.17]);
  box([a, b], [foot - 0.13, foot], [GLASS, -0.07]);
  // The signboard, as the photo has it.
  box([a, b - 0.32], [6.5 - drop, 6.87 - drop], [-0.17, -0.12]);
  for (let i = 0; i < 4; i++) {
    const across: Spot = [posts[i], posts[i + 1]];
    const inner = i === 1 || i === 2;
    const tone = bay === 3 ? (inner ? 165 : 65) : inner ? 195 : 155;
    const patches: [Spot, Spot, number][] = [];
    if (bay === 0 && i === 0)
      patches.push([[0, 1], [0, 0.42], 75], [[0, 1], [0.45, 0.58], 215]);
    if (bay === 0 && i === 1)
      patches.push(
        [[0, 1], [0.5, 0.54], 90],
        [[0, 0.25], [0, 0.5], 120],
        [[0.5, 0.92], [0.05, 0.48], 160]
      );
    if (bay < 3 && i === 3)
      patches.push([[bay === 0 ? 0.6 : 0.4, 1], [0, 1], 70]);
    if (bay === 3 && inner) patches.push([[0, 1], [0, 0.42], 95]);
    if (bay === 3 && i === 3) patches.push([[0.15, 0.85], [0.42, 0.55], 220]);
    light(across, [foot, 8.74 - drop], tone, 80, patches);
    light(across, [8.74 - drop, head], inner ? 205 : bay ? 60 : 180, 80, [
      [[0, 1], [0.7, 1], 80],
    ]);
  }
  for (const [i, x] of posts.slice(1, 4).entries()) {
    const half = i === 1 ? 0.05 : 0.11;
    box([x - half, x + half], [foot, head], [GLASS, -0.15], plain(75));
  }

  // The first floor: dark sashes over a panelled foot.
  const lower = FIRST[bay];
  box([a, b], [4, 4.42], [GLASS, -0.16], plain(105));
  for (let i = 0; i + 1 < lower.length; i++) {
    const [x0, x1] = [lower[i], lower[i + 1]];
    const open = bay === 0 && i === 2;
    if (open) {
      face(block([x0, x1], [4.42, low]), GLASS, plain(22));
      // Its casement stands open.
      box([x1 - 0.62, x1 - 0.1], [4.5, low - 0.1], [-0.2, -0.15], plain(120));
      box([x1 - 0.54, x1 - 0.18], [4.6, low - 0.2], [-0.16, -0.14], plain(60));
      continue;
    }
    light([x0, x1], [4.42, low], bay === 3 ? 100 : 72 + ((i * 7) % 3) * 9, 120);
    for (const y of [5.15, 5.65])
      box([x0, x1], [y - 0.02, y + 0.02], [GLASS, GLASS + 0.05], plain(115));
    for (const s of [1 / 3, 2 / 3]) {
      const x = x0 + s * (x1 - x0);
      box([x - 0.012, x + 0.012], [5.15, low], [GLASS, GLASS + 0.04], plain(110));
    }
    if ((bay === 1 || bay === 2) && i > 0 && i !== 2)
      box([x0 + 0.1, x1 - 0.1], [4.46, 4.66], [GLASS, -0.05], plain(130));
  }
  for (const x of lower.slice(1, -1))
    box([x - 0.08, x + 0.08], [4.42, low], [GLASS, -0.15], plain(150));
}

// The open market under the canopy.
for (const [a, , , , b] of SECOND) {
  const hole = block([a, b], [0, 3.2]);
  openings.push(hole);
  reveal(hole, [-2.4, 0], plain(34));
  face(hole, -2.4, plain(20));
  box([a, b], [2.5, 2.6], [-2.4, -2.3], plain(38));
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// Clean wall where the photo paints what stands before it.
box([0.1, 0.67], [4.6, 9.02], [0, 0.012], plain(200));
box([5.83, 6.92], [3.65, 4.92], [0, 0.012], plain(205));
box([24.37, W], [3.65, 5.2], [0, 0.012], plain(200));

// The piers in the shade of the canopy.
for (const x of [
  [0, 0.68],
  [5.82, 6.93],
  [12.14, 13.31],
  [18.52, 19.72],
  [24.36, W],
] as Spot[])
  box(x, [0, 3.2], [0, 0.015], plain(52));
box([0, W], [3.2, 3.5], [0, 0.03], plain(42));

// The ledge over the second floor, on pairs of scrolls with a shield between.
run(
  [
    [0, 9.55],
    [0.12, 9.57],
    [0.16, 9.68],
    [0.7, 9.74],
    [0.72, 9.8],
    [0.8, 9.82],
    [0.82, 9.97],
    [0.76, 10.02],
    [0, 10.1],
  ],
  [0, W]
);
for (const [i, x] of [0.3, 6.35, 12.75, 19.1, 25].entries()) {
  const drop = i * 0.04;
  for (const side of [x - 0.36, x + 0.36]) {
    if (side < 0.04 || side > W - 0.04) continue;
    run(
      [
        [0, 8.95 - drop],
        [0.09, 8.95 - drop],
        [0.13, 9.1 - drop],
        [0.1, 9.25 - drop],
        [0.24, 9.42 - drop],
        [0.52, 9.58],
        [0.6, 9.72],
        [0, 9.74],
      ],
      [side - 0.05, side + 0.05]
    );
  }
  const [l, r] = [Math.max(0, x - 0.27), Math.min(W, x + 0.27)];
  slab(
    [
      [l, 9.55 - drop],
      [l, 9.05 - drop],
      [(l + r) / 2, 8.8 - drop],
      [r, 9.05 - drop],
      [r, 9.55 - drop],
    ],
    [0, 0.07]
  );
}

// The parapet: its coping and the pediment with the name.
box([0, 8.2], [TOP - 0.08, TOP + 0.02], [-0.3, 0.05]);
box([17.3, W], [TOP - 0.12, TOP + 0.02], [-0.3, 0.05]);
slab(
  [
    [8.2, TOP - 0.02],
    [17.3, TOP - 0.02],
    [17.3, 14],
    [12.75, 14.4],
    [8.2, 14.08],
  ],
  [-0.3, 0.01]
);
slab(
  [
    [8.17, 14.02],
    [12.75, 14.33],
    [17.33, 13.93],
    [17.33, 14.01],
    [12.75, 14.42],
    [8.17, 14.1],
  ],
  [-0.34, 0.06]
);

// On the roof: the tower that carries the painted sign, and the bulkhead.
box([0.4, 3.25], [TOP - 0.1, 15.6], [-2.6, -0.35]);
box([22.05, W - 0.05], [TOP - 0.1, 15], [-1.1, -0.15]);
run(
  [
    [-3.2, TOP - 0.1],
    [-1.1, TOP - 0.1],
    [-1.1, 14.75],
    [-3.2, 14.1],
  ],
  [22.05, W - 0.05]
);

// The canopy over the sidewalk, hung on rods.
const OUT = 2.85;
box([0, W], [3.44, 3.6], [OUT - 0.08, OUT]);
box([0, W], [3.5, 3.58], [0, OUT - 0.08], plain(60));
for (let x = 0.4; x < W; x += 1.63)
  box([x, x + 0.08], [3.38, 3.5], [0, OUT - 0.08], plain(38));
for (const x of [0.35, 6.35, 12.75, 19.1, 24.9]) {
  run(
    [
      [0, 6.5],
      [0, 6.45],
      [OUT - 0.04, 3.58],
      [OUT, 3.6],
    ],
    [x - 0.018, x + 0.018],
    plain(95)
  );
  box([x - 0.07, x + 0.07], [6.4, 6.55], [0, 0.06], plain(110));
}

// Schweitzer's board on the canopy's edge, running on before the next house,
// and the oval medallion on top of it.
box([-5.22, 1.95], [3.66, 4.38], [OUT - 0.06, OUT + 0.02]);
const oval: Spot[] = [];
for (let i = 0; i < 28; i++) {
  const turn = (i / 28) * Math.PI * 2;
  oval.push([-1.58 + 0.56 * Math.cos(turn), 4.83 + 0.45 * Math.sin(turn)]);
}
slab(oval, [OUT - 0.05, OUT + 0.02]);

// Kelly's gabled board at the other end.
slab(
  [
    [13.05, 3.58],
    [21.1, 3.58],
    [21.1, 4.2],
    [17.1, 4.62],
    [13.05, 4.24],
  ],
  [OUT - 0.08, OUT]
);

// The two upright signs that stand out from the wall.
box([0.1, 0.2], [4.85, 8.95], [0.05, 0.42]);
box([W - 0.13, W - 0.03], [4.3, 8.85], [0.05, 0.42]);
for (const x of [0.12, W - 0.11])
  for (const y of [5.4, 8.5]) box([x, x + 0.05], [y, y + 0.05], [0, 0.06], plain(60));

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
