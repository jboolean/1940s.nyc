import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';

/**
 * 72 Perry Street, measured from the photos of its neighbours: _0048 shows it
 * larger than its own _0049, with the whole roof and nobody on the stoop. The
 * two together (5.9 m apart) gave the depths. Heights follow from the width.
 */
const W = 6.35;
const DEPTH = 10;
const SILLS = [0.27, 2.28, 4.29];
const NOTHING = 1e6;
const RISE = 0.2255;
const RUN = 0.33;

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

type Look = {
  /** Grey, 0 to 255, where the photo shows neither the face nor its twin. */
  tint?: number;
  /** The part is the same on both sides of this x. */
  twin?: number;
  hidden?: boolean;
  /** Looks like the step so many places further down. */
  steps?: number;
};

/** Collects all parts in one mesh. */
const collector = () => {
  const lists = {
    position: [] as number[],
    normal: [] as number[],
    tint: [] as number[],
    twin: [] as number[],
    steps: [] as number[],
  };
  const add = (geometry: BufferGeometry, look: Look = {}) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const { position, normal } = flat.attributes;
    const grey = new Color().setStyle(`rgb(${Array(3).fill(look.tint ?? 92)})`);
    for (let i = 0; i < position!.count; i += 1) {
      lists.position.push(
        position!.getX(i),
        position!.getY(i),
        position!.getZ(i)
      );
      lists.normal.push(normal!.getX(i), normal!.getY(i), normal!.getZ(i));
      lists.tint.push(grey.r);
      lists.steps.push(look.steps ?? 0);
      lists.twin.push(look.hidden ? -NOTHING : (look.twin ?? NOTHING));
    }
  };
  const finish = () => {
    const all = new BufferGeometry();
    for (const [name, list] of Object.entries(lists))
      all.setAttribute(
        name,
        new Float32BufferAttribute(
          list,
          name === 'position' || name === 'normal' ? 3 : 1
        )
      );
    return all;
  };
  return { add, finish };
};

type Spot = [number, number];
/** Points of a segment of a circle over x0 to x1, from left to right. */
const arc = (x0: number, x1: number, spring: number, top: number, n = 14) => {
  const half = (x1 - x0) / 2;
  const rise = Math.max(1e-3, top - spring);
  const radius = (half ** 2 + rise ** 2) / (2 * rise);
  const turn = Math.atan2(half, radius - rise);
  return Array.from({ length: n + 1 }, (_, i): Spot => {
    const angle = -turn + (2 * turn * i) / n;
    return [
      (x0 + x1) / 2 + radius * Math.sin(angle),
      top - radius + radius * Math.cos(angle),
    ];
  });
};
/** Outline of an opening: foot, sides, arched head. */
const arched = (
  x0: number,
  x1: number,
  foot: number,
  spring: number,
  top: number
) => [[x1, foot], [x0, foot], ...arc(x0, x1, spring, top)] as Spot[];
const points = (list: Spot[]) => list.map(([x, y]) => new Vector2(x, y));

const { add, finish } = collector();
const box = ([x0, x1]: Spot, [y0, y1]: Spot, [z0, z1]: Spot, look?: Look) => {
  const part = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  part.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  add(part, look);
};
/** An outline in x and y, pulled from z0 to z1. */
const slab = (
  outline: Spot[],
  [z0, z1]: Spot,
  look?: Look,
  holes: Spot[][] = []
) => {
  const shape = new Shape(points(outline));
  shape.holes = holes.map((hole) => new Path(points(hole)));
  const part = new ExtrudeGeometry(shape, {
    depth: z1 - z0,
    bevelEnabled: false,
  });
  part.translate(0, 0, z0);
  add(part, look);
};
/** An outline in z and y, pulled from x0 to x1: mouldings, rails, consoles. */
const run = (outline: Spot[], [x0, x1]: Spot, look?: Look) => {
  const shape = new Shape(points(outline.map(([z, y]) => [-z, y])));
  const part = new ExtrudeGeometry(shape, {
    depth: x1 - x0,
    bevelEnabled: false,
  });
  part.rotateY(Math.PI / 2);
  part.translate(x0, 0, 0);
  add(part, look);
};
/** The band between an arch and the same arch lower by `thick`. */
const band = (
  [x0, x1]: Spot,
  spring: number,
  top: number,
  thick: number,
  z: Spot,
  look?: Look
) => {
  const inner = arc(
    x0 + thick * 1.1,
    x1 - thick * 1.1,
    spring,
    top - thick,
    18
  );
  slab([...arc(x0, x1, spring, top, 18), ...inner.reverse()], z, look);
};
/** The four sides of an opening, facing inward. */
const reveal = (outline: Spot[], [z0, z1]: Spot, look?: Look) => {
  const position: number[] = [];
  const normal: number[] = [];
  outline.forEach(([x, y], i) => {
    const [u, v] = outline[(i + 1) % outline.length]!;
    const long = Math.hypot(u - x, v - y) || 1;
    position.push(x, y, z1, u, v, z1, u, v, z0, x, y, z1, u, v, z0, x, y, z0);
    for (let k = 0; k < 6; k += 1)
      normal.push((v - y) / long, -(u - x) / long, 0);
  });
  const part = new BufferGeometry();
  part.setAttribute('position', new Float32BufferAttribute(position, 3));
  part.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  add(part, look);
};
const face = (
  outline: Spot[],
  z: number,
  look?: Look,
  holes: Spot[][] = []
) => {
  const shape = new Shape(points(outline));
  shape.holes = holes.map((hole) => new Path(points(hole)));
  const part = new ShapeGeometry(shape);
  part.translate(0, 0, z);
  add(part, look);
};
const block = ([x0, x1]: Spot, [y0, y1]: Spot): Spot[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

const openings: Spot[][] = [];
/** An upright window in the wall with a moulded frame round it. */
const window = (
  centre: number,
  half: number,
  frame: number,
  [foot, spring, top]: [number, number, number],
  glass: number,
  tint: number
) => {
  const hole = arched(centre - half, centre + half, foot, spring, top);
  const look = { twin: centre, tint: 60 };
  openings.push(hole);
  reveal(hole, [glass, 0.09], look);
  face(hole, glass, { twin: centre, tint });
  for (const [wide, out] of [
    [frame, 0.05],
    [frame * 0.55, 0.09],
  ] as Spot[])
    slab(
      arched(
        centre - half - wide,
        centre + half + wide,
        foot,
        spring + wide * 0.8,
        top + wide
      ),
      [0, out],
      { twin: centre, tint: 70 },
      [hole]
    );
};
const sill = (x0: number, x1: number, y: number) => {
  const look = { twin: (x0 + x1) / 2, tint: 78 };
  run(
    [
      [0, y - 0.12],
      [0.11, y - 0.12],
      [0.13, y - 0.05],
      [0.15, y - 0.04],
      [0.15, y],
      [0, y + 0.02],
    ],
    [x0, x1],
    look
  );
  for (const x of [x0 + 0.1, x1 - 0.24])
    run(
      [
        [0, y - 0.26],
        [0.05, y - 0.25],
        [0.1, y - 0.17],
        [0.1, y - 0.12],
        [0, y - 0.12],
      ],
      [x, x + 0.14],
      look
    );
};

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

const door = () => {
  const centre = 1.2;
  const look = { twin: centre, tint: 70 };
  const hole = arched(0.45, 1.93, 2.26, 5.28, 6.02);
  reveal(hole, [-0.75, 0.05], { twin: centre, tint: 42 });
  face(hole, -0.75, { twin: centre, tint: 24 });
  box([0.45, 1.93], [5.2, 5.32], [-0.75, -0.66], { twin: centre, tint: 34 });
  box([centre - 0.04, centre + 0.04], [2.26, 5.2], [-0.75, -0.69], {
    twin: centre,
    tint: 30,
  });
  for (const x of [0.6, 1.27])
    for (const y of [
      [2.5, 3.2],
      [3.4, 4.95],
    ] as Spot[])
      slab(block([x, x + 0.53], y), [-0.75, -0.7], { twin: centre, tint: 32 }, [
        block([x + 0.07, x + 0.46], [y[0] + 0.07, y[1] - 0.07]),
      ]);
  slab(
    [
      [0.45, 2.26],
      ...arc(0.45, 1.93, 5.28, 6.02),
      [1.93, 2.26],
      [2.06, 2.26],
      [2.06, 6.38],
      [0.34, 6.38],
      [0.34, 2.26],
    ],
    [0, 0.05],
    look
  );
  band([0.34, 2.04], 5.28, 6.14, 0.11, [0.05, 0.09], look);
  for (const side of [-1, 1]) {
    const at = (a: number, b: number): Spot => {
      const ends = [centre + side * a, centre + side * b].sort((p, q) => p - q);
      return [ends[0]!, ends[1]!];
    };
    box(at(0.82, 1.18), [2.26, 5.2], [0, 0.1], look);
    box(at(0.87, 1.13), [2.6, 5.05], [0.1, 0.15], look);
    box(at(0.8, 1.2), [2.26, 2.5], [0, 0.18], look);
    box(at(0.8, 1.2), [5.05, 5.2], [0, 0.2], look);
    // The carved console under the hood.
    run(
      [
        [0, 5.2],
        [0.14, 5.2],
        [0.2, 5.28],
        [0.21, 5.4],
        [0.16, 5.52],
        [0.17, 5.68],
        [0.27, 5.82],
        [0.37, 5.98],
        [0.4, 6.15],
        [0.37, 6.38],
        [0, 6.38],
      ],
      at(0.86, 1.16),
      { twin: centre, tint: 74 }
    );
  }
  // The hood: a shelf, an arched gable over it, a keystone below.
  const hood: Spot = [centre - 1.27, centre + 1.37];
  run(
    [
      [0, 6.36],
      [0.34, 6.38],
      [0.38, 6.46],
      [0.42, 6.5],
      [0.42, 6.6],
      [0, 6.6],
    ],
    hood,
    look
  );
  band(hood, 6.64, 7.15, 0.2, [0, 0.45], look);
  slab(arc(...hood, 6.6, 6.98), [0, 0.12], { twin: centre, tint: 50 });
  run(
    [
      [0, 5.98],
      [0.12, 5.98],
      [0.28, 6.38],
      [0, 6.38],
    ],
    [centre - 0.09, centre + 0.09],
    { twin: centre, tint: 40 }
  );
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

/** A turned baluster of stone. */
const baluster = (
  x: number,
  foot: number,
  z: number,
  height: number,
  twin: number
) => {
  const look = { twin, tint: 44 };
  const turned = [
    [0.05, 0.1],
    [0.075, 0.13],
    [0.05, 0.17],
    [0.095, 0.24],
    [0.1, 0.3],
    [0.06, 0.44],
    [0.04, 0.6],
    [0.055, 0.64],
    [0.055, 0.7],
  ].map(([r, y]) => new Vector2(r, (y! * height) / 0.7));
  const part = new LatheGeometry(turned, 10);
  part.translate(x, foot, z);
  add(part, look);
  box(
    [x - 0.085, x + 0.085],
    [foot, foot + 0.11],
    [z - 0.085, z + 0.085],
    look
  );
};

const stoop = () => {
  const twin = 1.18;
  const look = { twin, tint: 62 };
  const LANDING = 2.255;
  const edge = 1.25;
  // One flight: the outline of its side, pulled across.
  const outline: Spot[] = [
    [0, 0],
    [0, LANDING - 0.05],
    [edge - 0.04, LANDING - 0.05],
  ];
  for (let i = 1; i <= 7; i += 1)
    outline.push(
      [edge - 0.04 + (i - 1) * RUN, LANDING - 0.05 - i * RISE],
      [edge - 0.04 + i * RUN, LANDING - 0.05 - i * RISE]
    );
  outline.push([edge - 0.04 + 7 * RUN, 0]);
  run(outline, [0.03, 2.33], look);
  const tread = { twin, tint: 96 };
  box([0, 2.36], [LANDING - 0.05, LANDING], [0, edge], tread);
  box(
    [0.2, 2.16],
    [LANDING - 0.05, LANDING + 0.002],
    [edge - 0.04, edge + 0.004],
    { ...tread, steps: 8 }
  );
  box(
    [0.2, 2.16],
    [LANDING - RISE, LANDING - 0.05],
    [edge - 0.06, edge - 0.034],
    { ...look, steps: 8 }
  );
  box([0.01, 2.35], [LANDING - 0.24, LANDING - 0.2], [0, edge - 0.02], look);
  for (let i = 1; i <= 7; i += 1) {
    const y = LANDING - i * RISE;
    const z = edge + i * RUN;
    box([0, 2.36], [y - 0.05, y], [z - RUN - 0.05, z], tread);
    // Between the rails the balusters hide the steps; the lowest are clear.
    const inner: Spot = [0.2, 2.16];
    box(inner, [y - 0.05, y + 0.002], [z - 0.04, z + 0.004], {
      ...tread,
      steps: 8 - i,
    });
    box(inner, [y - RISE, y - 0.05], [z - 0.06, z - 0.034], {
      ...look,
      steps: 8 - i,
    });
  }
  for (const i of [8, 9]) {
    const y = LANDING - i * RISE;
    const z = edge + i * RUN;
    box([0.2, 2.26], [0, y - 0.05], [z - RUN - 0.05, z - 0.04], look);
    box([0.18, 2.28], [y - 0.05, y], [z - RUN - 0.05, z], tread);
  }
  for (const x of [0.1, 2.26]) {
    const rail = { twin, tint: 88 };
    const slope = (3.03 - 1.17) / (3.86 - 1.05);
    const at = (z: number) => 3.03 - (z - 1.05) * slope;
    run(
      [
        [0, 2.93],
        [0, 3.03],
        [1.05, 3.03],
        [3.7, at(3.7)],
        [3.88, 1.15],
        [3.88, 1.05],
        [3.66, at(3.66) - 0.13],
        [1.02, 2.93],
      ],
      [x - 0.11, x + 0.11],
      rail
    );
    run(
      [
        [0, 2.85],
        [0, 2.93],
        [1.02, 2.93],
        [3.66, at(3.66) - 0.12],
        [3.66, at(3.66) - 0.2],
        [1, 2.85],
      ],
      [x - 0.075, x + 0.075],
      { twin, tint: 40 }
    );
    box([x - 0.1, x + 0.1], [LANDING, LANDING + 0.09], [0, edge - 0.08], look);
    for (let i = 0; i < 4; i += 1)
      baluster(x, LANDING + 0.09, 0.17 + i * 0.27, 0.52, twin);
    for (let i = 1; i <= 8; i += 1) {
      const z = edge + i * RUN - 0.13;
      const foot = LANDING - i * RISE;
      baluster(x, foot, z, at(z) - 0.17 - foot, twin);
    }
  }
  // The posts at the foot, with their balls.
  for (const x of [0.1, 2.44]) {
    const dark = { twin: x, tint: 46 };
    const post = (half: number, y: Spot, tint = 46) =>
      box([x - half, x + half], y, [4.05 - half, 4.05 + half], {
        ...dark,
        tint,
      });
    post(0.19, [0, 0.32]);
    post(0.165, [0.32, 0.43]);
    post(0.135, [0.43, 1.18]);
    post(0.16, [1.18, 1.25]);
    post(0.19, [1.25, 1.33], 80);
    const cap = new LatheGeometry(
      [
        new Vector2(0.25, 1.33),
        new Vector2(0.06, 1.39),
        new Vector2(0.06, 1.42),
      ],
      4
    );
    cap.rotateY(Math.PI / 4);
    cap.translate(x, 0, 4.05);
    add(cap, { ...dark, tint: 80 });
    const ball = new SphereGeometry(0.125, 16, 10);
    ball.translate(x, 1.52, 4.05);
    add(ball, { ...dark, tint: 34 });
  }
};

/** The iron railing before the sunk yard, up to the next stoop. */
const railing = () => {
  const iron = { hidden: true, tint: 34 };
  box([2.63, W], [0, 0.08], [3.98, 4.12], { hidden: true, tint: 110 });
  for (const y of [0.2, 1.02])
    box([2.63, W], [y, y + 0.035], [4.035, 4.065], iron);
  for (let x = 2.72; x < W; x += 0.125) {
    box([x - 0.011, x + 0.011], [0.08, 1.16], [4.04, 4.062], iron);
    const tip = new LatheGeometry(
      [new Vector2(0.026, 1.16), new Vector2(0, 1.27)],
      4
    );
    tip.translate(x, 0, 4.05);
    add(tip, iron);
  }
  for (const x of [2.66, 3.62, 4.6, W - 0.04])
    box([x - 0.025, x + 0.025], [0, 1.3], [4.02, 4.08], iron);
};

upperFloors();
parlour();
door();
cornice();
roof();
walls();
stoop();
railing();

export const build = (kit: Kit) => {
  const material = kit.photo();
  // Changes to the shared projector, for this house only: a face the photo
  // does not show takes the colour of its twin on the other side of the part;
  // the depth test is finer; and the rest gets a grey of its own with a grain.
  material.vertexShader = `
    attribute float tint, twin, steps;
    varying vec3 place, side; varying float grey, middle, lower;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      place = world.xyz; grey = tint; middle = twin; lower = steps;
      side = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * world;
    }`;
  material.fragmentShader = `
    uniform sampler2D photo, mask, depth; uniform mat4 toPhoto;
    uniform vec3 from; uniform bool showsUnseen;
    varying vec3 place, side; varying float grey, middle, lower;
    float away(float d) { float z = d * 2.0 - 1.0; return 300.0 / (500.3 - z * 499.7); }
    float front(vec2 at) {
      vec2 s = vec2(1.6 / 1400.0, 1.6 / 2100.0);
      float d = texture2D(depth, at).r;
      d = min(d, texture2D(depth, at + vec2(s.x, 0.0)).r);
      d = min(d, texture2D(depth, at - vec2(s.x, 0.0)).r);
      d = min(d, texture2D(depth, at + vec2(0.0, s.y)).r);
      d = min(d, texture2D(depth, at - vec2(0.0, s.y)).r);
      return away(d);
    }
    vec4 look(vec3 spot, vec3 normal) {
      vec4 seen = toPhoto * vec4(spot, 1.0);
      vec2 at = seen.xy / seen.w * 0.5 + 0.5;
      bool open = dot(normal, normalize(from - spot)) > 0.05
        && seen.w < front(at) + 0.15 && texture2D(mask, at).r < 0.3;
      return vec4(texture2D(photo, at).rgb, open ? 1.0 : 0.0);
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec3 n = normalize(side);
      vec3 spot = place + lower * vec3(0.0, -${RISE}, ${RUN});
      vec4 got = middle < -1e5 ? vec4(0.0) : look(spot, n);
      if (got.a < 0.5 && abs(middle) < 1e5)
        got = look(vec3(2.0 * middle - spot.x, spot.yz), n * vec3(-1.0, 1.0, 1.0));
      vec2 flatAt = abs(n.x) > 0.7 ? place.zy : abs(n.y) > 0.7 ? place.xz : place.xy;
      float grain = 0.72 + 0.3 * noise(flatAt * 3.0) + 0.26 * noise(flatAt * 45.0);
      float light = n.y > 0.5 ? 1.5 : n.y < -0.5 ? 0.45 : 1.0;
      vec3 color = got.a > 0.5 ? got.rgb : vec3(grey * grain * light);
      if (got.a < 0.5 && showsUnseen) color = vec3(1.0, 0.2, 0.6);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`;
  const house = new Group();
  house.add(new Mesh(finish(), material));
  return house;
};
