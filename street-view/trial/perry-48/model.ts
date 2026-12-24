/**
 * Block 621 lot 48, the house to the right of 72 Perry Street: the same house
 * type without the mansard, with a tall cornice and glazed parlour windows.
 * Measured from _0048, with the camera solved for its neighbour.
 */
import { Shape, ShapeGeometry } from 'three';
import type { Kit } from '../page.ts';
import {
  arc,
  block,
  door,
  house,
  maker,
  points,
  railing,
  type Spot,
  STEP,
  stoop,
} from '../parts.ts';
import type { Photo } from '../projector.ts';

const W = 6.25;
const DEPTH = 10;
/** Height of the side walls and roof. */
const TOP = 15.2;
const BAYS = [1.08, 3.05, 5];
const [RISE, RUN] = STEP;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0048',
    start: [-23, 1, 17],
    pairs: [
      { at: [0.27, 10.97, 0.12], seen: [384, 484] },
      { at: [1.89, 11.01, 0.12], seen: [426, 504] },
      { at: [4.16, 10.95, 0.12], seen: [479, 534] },
      { at: [5.86, 11.03, 0.12], seen: [515, 549] },
      { at: [0.21, 7.32, 0.12], seen: [379, 654] },
      { at: [5.84, 7.33, 0.12], seen: [514, 699] },
      { at: [0.62, 12.84, 0], seen: [390, 406] },
      { at: [4.61, 12.81, 0], seen: [485, 464] },
      { at: [0.11, 15.47, 0.6], seen: [402, 274] },
      { at: [2.71, 3.27, 0], seen: [437, 860] },
      { at: [5.38, 3.32, 0], seen: [499, 866] },
      { at: [-0.18, 1.38, 4.1], seen: [540, 945] },
      { at: [2.44, 1.18, 4.1], seen: [603, 958] },
    ],
    masks: [
      // The sky.
      [
        [0, 0],
        [375, 0],
        [375, 280],
        [398, 280],
        [520, 370],
        [640, 451],
        [1000, 451],
        [1000, 0],
      ],
      // The stoop, posts, yard fence and dustbin of 72 Perry in front.
      [
        [0, 830],
        [355, 866],
        [376, 880],
        [430, 920],
        [446, 940],
        [446, 960],
        [528, 942],
        [528, 1050],
        [0, 1050],
      ],
    ],
  },
];

const h = maker();
const {
  add,
  finish,
  openings,
  box,
  slab,
  run,
  band,
  reveal,
  face,
  window,
  sill,
} = h;

/** The two floors of three windows, each under a flat moulded lintel. */
for (const centre of BAYS) {
  const x: Spot = [centre - 0.82, centre + 0.82];
  window(centre, 0.56, 0.13, [11.05, 12.93, 13.15], -0.2, 120);
  window(centre, 0.56, 0.13, [7.37, 9.4, 9.62], -0.2, 100);
  sill(...x, 11.02);
  sill(...x, 7.33);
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

// The parlour: two glazed windows under low arched hoods.
for (const [centre, x0, x1] of [
  [3.08, 2.3, 4.0],
  [5.02, 4.1, 5.95],
] as const) {
  window(centre, 0.53, 0.13, [3.22, 5.72, 6.0], -0.15, 90);
  band([x0, x1], 6.1, 6.42, 0.12, [0, 0.14], {
    twin: (x0 + x1) / 2,
    tint: 74,
  });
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
  { tint: 72 }
);
door(h);

// The cornice: a frieze, long brackets between the bays, blocks, a deep shelf.
run(
  [
    [0, 13.72],
    [0.07, 13.76],
    [0.09, 13.9],
    [0.04, 13.94],
    [0.04, 14.8],
    [0.2, 14.86],
    [0.22, 14.98],
    [0.52, 15.02],
    [0.54, 15.18],
    [0.62, 15.3],
    [0.62, 15.5],
    [0, 15.56],
  ],
  [0, W],
  { tint: 62 }
);
for (const x of [0.02, 2.0, 3.96, W - 0.24])
  run(
    [
      [0.04, 13.94],
      [0.12, 13.96],
      [0.16, 14.3],
      [0.3, 14.55],
      [0.5, 14.74],
      [0.52, 15.02],
      [0.04, 15.02],
    ],
    [x, x + 0.22],
    { tint: 66 }
  );
for (let x = 0.42; x < W - 0.4; x += 0.33)
  if (![2.0, 3.96].some((b) => x > b - 0.18 && x < b + 0.26))
    box([x, x + 0.15], [14.8, 15.02], [0.04, 0.4], { tint: 56 });

// Side walls, back and flat roof.
const side = { hidden: true, tint: 80 };
for (const x of [0, W]) {
  const part = new ShapeGeometry(
    new Shape(points(block([0, DEPTH], [0, TOP])))
  );
  part.rotateY(x ? Math.PI / 2 : -Math.PI / 2);
  part.translate(x, 0, x ? 0 : -DEPTH);
  add(part, side);
}
box([0, W], [TOP - 0.1, TOP], [-DEPTH, 0], { hidden: true, tint: 60 });
box([0, W], [0, TOP], [-DEPTH, 0.01 - DEPTH], side);

/**
 * Two barred windows of the basement, which the stoop hides: each takes its
 * picture from a window of the third floor in the same bay or the next.
 */
const low: Spot[][] = [];
for (const [centre, from] of [
  [3.35, 3.05],
  [5.05, 5],
] as const) {
  const borrow: [number, number] = [from - centre, 6.75];
  const look = { borrow, tint: 60 };
  const hole = block([centre - 0.56, centre + 0.56], [0.7, 2.15]).reverse();
  low.push(hole);
  reveal(hole, [-0.2, 0.05], look);
  face(hole, -0.2, { borrow, tint: 50 });
  slab(block([centre - 0.69, centre + 0.69], [0.62, 2.28]), [0, 0.06], look, [
    hole,
  ]);
  for (let i = -3; i <= 3; i += 1)
    box(
      [centre + i * 0.15 - 0.012, centre + i * 0.15 + 0.012],
      [0.7, 2.15],
      [0.02, 0.045],
      { hidden: true, tint: 30 }
    );
}
face(block([0, 2.06], [0, 2.26]), 0, { hidden: true, tint: 76 });
face(block([2.06, W], [0, 3.05]), 0, { hidden: true, tint: 80 }, low);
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
railing(h, W, [2.66, 3.62, 4.6, W - 0.04]);

export const build = (kit: Kit) =>
  house(kit, finish(), {
    rise: RISE,
    run: RUN,
    // The stone between the third floor's lintels and the top floor's sills.
    swatch: [0.3, 10.3, 5.6, 0.38],
  });
