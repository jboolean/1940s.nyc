import { Shape, ShapeGeometry } from 'three';
import type { Kit } from '../page.ts';
import {
  arc,
  arched,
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

/**
 * 72 Perry Street, measured from the photos of its neighbours: _0048 shows it
 * larger than its own _0049, with the whole roof and nobody on the stoop. The
 * two together (5.9 m apart) gave the depths. Heights follow from the width.
 */
const W = 6.35;
const DEPTH = 10;
const SILLS = [0.27, 2.28, 4.29];
const [RISE, RUN] = STEP;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0048',
    start: [-17, 1, 16.7],
    pairs: [
      { at: [0, 13.71, 0.08], seen: [167, 222] },
      { at: [W, 13.71, 0.08], seen: [374, 353] },
      { at: [W, 14.48, 0.56], seen: [398, 317] },
      { at: [0.27, 11.06, 0.12], seen: [173, 372] },
      { at: [5.97, 11.06, 0.12], seen: [365, 470] },
      { at: [0.27, 7.37, 0.12], seen: [163, 580] },
      { at: [5.97, 7.37, 0.12], seen: [362, 645] },
      { at: [2.31, 10.16, 0.12], seen: [248, 458] },
      { at: [6.2, 10.16, 0.12], seen: [371, 516] },
      { at: [2.54, 6.69, 0.45], seen: [265, 643] },
      { at: [0.09, 3.03, 1.05], seen: [191, 836] },
      { at: [2.22, 3.03, 1.05], seen: [272, 845] },
      { at: [0.02, 1.52, 4.11], seen: [340, 928] },
      { at: [2.41, 1.52, 4.11], seen: [429, 931] },
      { at: [2.16, 0.21, 4.22], seen: [424, 1016] },
    ],
    masks: [
      // Sky and the house on the right.
      [
        [0, 0],
        [130, 0],
        [155, 32],
        [198, 72],
        [208, 73],
        [222, 76],
        [240, 88],
        [258, 109],
        [274, 136],
        [284, 142],
        [300, 144],
        [320, 153],
        [340, 170],
        [356, 190],
        [364, 196],
        [370, 210],
        [357, 218],
        [366, 268],
        [380, 285],
        [396, 318],
        [374, 352],
        [372, 500],
        [368, 600],
        [368, 868],
        [1000, 868],
        [1000, 0],
      ],
      // Balustrade, gate and dustbin of the house on the left.
      [
        [0, 965],
        [140, 964],
        [158, 964],
        [164, 978],
        [212, 982],
        [213, 960],
        [232, 960],
        [234, 975],
        [308, 974],
        [310, 958],
        [326, 959],
        [327, 1060],
        [0, 1060],
      ],
      // A patch of plaster on the stoop, cut in half by that balustrade.
      [
        [172, 951],
        [237, 951],
        [237, 990],
        [172, 990],
      ],
      // Something dark hanging before the arch, and scratches of the film.
      [
        [186, 627],
        [195, 627],
        [195, 669],
        [186, 669],
      ],
      [
        [206, 672],
        [222, 672],
        [222, 679],
        [206, 679],
      ],
      [
        [180, 784],
        [185, 784],
        [185, 791],
        [180, 791],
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

const upperFloors = () => {
  for (const [i, centre] of [1.085, 3.1, 5.08].entries()) {
    const half = [0.605, 0.575, 0.56][i]!;
    window(centre, half, 0.13, [11.05, 12.93, 13.2], -0.2, 130);
    window(centre, half, 0.13, [7.37, 9.46, 9.7], -0.2, 100);
    const x0 = SILLS[i]!;
    const x1 = x0 + 1.65;
    sill(x0, x1, 11.06);
    sill(x0, x1, 7.38);
    const look = { twin: centre, tint: 78 };
    run(
      [
        [0, 9.84],
        [0.07, 9.86],
        [0.09, 9.98],
        [0.15, 10.04],
        [0.17, 10.15],
        [0, 10.2],
      ],
      [x0, x1 + 0.22],
      look
    );
  }
};

const parlour = () => {
  // Two tall windows, shuttered when the photo was taken.
  for (const [centre, x0, x1] of [
    [3.15, 2.12, 4.33],
    [5.14, 4.36, 6.3],
  ] as const) {
    window(centre, 0.53, 0.13, [3.22, 5.72, 6.02], -0.09, 52);
    const look = { twin: (x0 + x1) / 2, tint: 84 };
    box([x0, x1], [6.32, 6.42], [0, 0.13], look);
    band([x0, x1], 6.42, 6.86, 0.13, [0, 0.15], look);
    for (const side of [x0 + 0.03, x1 - 0.11])
      box([side, side + 0.08], [3.22, 6.32], [0, 0.04], look);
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
    { tint: 66 }
  );
  // Below that the photo shows little but balusters: grey, after the visible end.
  const plain = { hidden: true, tint: 84 };
  for (const [x0, x1] of [
    [2.66, 3.66],
    [4.6, 5.72],
  ] as Spot[])
    slab(block([x0, x1], [2.42, 2.9]), [0, 0.03], plain, [
      block([x0 + 0.07, x1 - 0.07], [2.49, 2.83]),
    ]);
};

const cornice = () => {
  run(
    [
      [0, 13.52],
      [0.05, 13.54],
      [0.07, 13.64],
      [0.13, 13.68],
      [0.13, 13.78],
      [0.05, 13.82],
      [0.05, 14.1],
      [0.16, 14.14],
      [0.18, 14.2],
      [0.48, 14.22],
      [0.5, 14.32],
      [0.56, 14.38],
      [0.6, 14.5],
      [0, 14.56],
    ],
    [0, W],
    { tint: 62 }
  );
  for (let i = 0; i < 8; i += 1) {
    const x = 0.12 + i * 0.829;
    run(
      [
        [0.05, 13.84],
        [0.13, 13.84],
        [0.17, 13.92],
        [0.2, 14],
        [0.34, 14.06],
        [0.46, 14.1],
        [0.47, 14.22],
        [0.05, 14.22],
      ],
      [x, x + 0.17],
      { twin: x + 0.085, tint: 58 }
    );
  }
};

const roof = () => {
  const slates = { tint: 96 };
  run(
    [
      [0.02, 14.5],
      [-0.15, 15.7],
      [-0.42, 16.9],
      [-0.55, 17.45],
      [-0.5, 17.47],
      [-0.5, 17.6],
      [-0.6, 17.6],
    ],
    [0.01, W - 0.01],
    slates
  );
  // Its ends and its top, which only the neighbours touch.
  run(
    [
      [0.02, 14.5],
      [-0.15, 15.7],
      [-0.42, 16.9],
      [-0.55, 17.45],
      [-0.6, 17.6],
      [-DEPTH, 17.7],
      [-DEPTH, 14.5],
    ],
    [0, 0.01],
    { hidden: true, tint: 88 }
  );
  run(
    [
      [0.02, 14.5],
      [-0.15, 15.7],
      [-0.42, 16.9],
      [-0.55, 17.45],
      [-0.6, 17.6],
      [-DEPTH, 17.7],
      [-DEPTH, 14.5],
    ],
    [W - 0.01, W],
    { hidden: true, tint: 88 }
  );
  box([0, W], [17.5, 17.6], [-DEPTH, -0.55], { hidden: true, tint: 80 });
  const dormer = (
    [x0, x1]: Spot,
    [hood0, hood1]: Spot,
    panes: Spot[],
    [spring, top]: Spot
  ) => {
    const look = { twin: (x0 + x1) / 2, tint: 74 };
    const over = { twin: (hood0 + hood1) / 2, tint: 66 };
    const holes = panes.map(([a, b]) => arched(a, b, 14.72, spring, top));
    const outline = [
      [x1, 14.5],
      [x0, 14.5],
      ...arc(x0, x1, 16.62, 16.88),
    ] as Spot[];
    face(outline, 0.17, look, holes);
    reveal([...outline].reverse(), [-0.9, 0.17], look);
    for (const [i, hole] of holes.entries()) {
      const twin = (panes[i]![0] + panes[i]![1]) / 2;
      reveal(hole, [-0.03, 0.22], { twin, tint: 60 });
      face(hole, -0.03, { twin, tint: 150 });
      const [a, b] = panes[i]!;
      slab(
        arched(a - 0.07, b + 0.07, 14.6, spring + 0.05, top + 0.08),
        [0.17, 0.22],
        look,
        [hole]
      );
    }
    for (const x of [x0, x1 - 0.14])
      box([x, x + 0.14], [14.5, 16.4], [0.17, 0.21], look);
    band([hood0, hood1], 16.68, 17.05, 0.13, [-0.95, 0.38], over);
    band([hood0 + 0.08, hood1 - 0.08], 16.56, 16.94, 0.16, [-0.95, 0.3], over);
  };
  dormer([0.58, 2.2], [0.44, 2.5], [[0.8, 1.98]], [16.08, 16.34]);
  dormer(
    [2.92, 5.36],
    [2.6, 5.68],
    [
      [3.07, 4],
      [4.14, 5.07],
    ],
    [16.02, 16.26]
  );
};

const walls = () => {
  const side = { hidden: true, tint: 88 };
  for (const x of [0, W]) {
    const part = new ShapeGeometry(
      new Shape(
        points([
          [0, 0],
          [DEPTH, 0],
          [DEPTH, 14.5],
          [0, 14.5],
        ])
      )
    );
    part.rotateY(x ? Math.PI / 2 : -Math.PI / 2);
    part.translate(x, 0, x ? 0 : -DEPTH);
    add(part, side);
  }
  const back = new ShapeGeometry(new Shape(points(block([-W, 0], [0, 17.6]))));
  back.rotateY(Math.PI);
  back.translate(0, 0, -DEPTH);
  add(back, side);
  // Two windows of the basement: the stoops hide them in every photo.
  const low: Spot[][] = [];
  for (const centre of [3.4, 5.14]) {
    const hole = block([centre - 0.5, centre + 0.5], [0.75, 2.1]).reverse();
    low.push(hole);
    reveal(hole, [-0.22, 0], { hidden: true, tint: 60 });
    face(hole, -0.22, { hidden: true, tint: 38 });
    box([centre - 0.5, centre + 0.5], [1.4, 1.46], [-0.22, -0.17], {
      hidden: true,
      tint: 50,
    });
    box([centre - 0.6, centre + 0.6], [0.63, 0.75], [0, 0.1], {
      hidden: true,
      tint: 72,
    });
  }
  face(block([0, 2.06], [0, 2.26]), 0, { hidden: true });
  face(block([2.06, W], [0, 3.05]), 0, { hidden: true, tint: 84 }, low);
  // The wall above, cut out round the door, which stands on the stoop.
  const wall: Spot[] = [
    [0, 2.26],
    [0.45, 2.26],
    ...arc(0.45, 1.93, 5.28, 6.02),
    [1.93, 2.26],
    [2.06, 2.26],
    [2.06, 3.05],
    [W, 3.05],
    [W, 14.5],
    [0, 14.5],
  ];
  face(wall, 0, {}, openings);
};

upperFloors();
parlour();
door(h);
cornice();
roof();
walls();
stoop(h);
railing(h, W, [2.66, 3.62, 4.6, W - 0.04]);

export const build = (kit: Kit) =>
  house(kit, finish(), { rise: RISE, run: RUN });
