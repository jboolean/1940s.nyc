/**
 * Parts for houses modelled straight from a photo: helpers for openings,
 * mouldings, stoops and yard edges. `house` wraps the photos round them.
 */
import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import type { Kit } from './page.ts';
import type { Photo } from './projector.ts';
import { type Look, type Part, wrap } from './wrap.ts';

export type { Look } from './wrap.ts';

/** Rise and run of one step of the stoop. */
export const STEP = [0.2255, 0.33] as const;

/** Collects the parts of one house. */
const collector = () => {
  const parts: Part[] = [];
  const add = (geometry: BufferGeometry, look: Look = {}) => {
    parts.push({
      geometry: geometry.index ? geometry.toNonIndexed() : geometry,
      look,
    });
  };
  return { add, parts };
};

export type Spot = [number, number];
/** Points of a segment of a circle over x0 to x1, from left to right. */
export const arc = (
  x0: number,
  x1: number,
  spring: number,
  top: number,
  n = 14
) => {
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
export const arched = (
  x0: number,
  x1: number,
  foot: number,
  spring: number,
  top: number
) => [[x1, foot], [x0, foot], ...arc(x0, x1, spring, top)] as Spot[];
export const points = (list: Spot[]) => list.map(([x, y]) => new Vector2(x, y));
export const block = ([x0, x1]: Spot, [y0, y1]: Spot): Spot[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** One house: its parts, to be wrapped by `house`. */
export const maker = () => {
  const { add, parts } = collector();
  /** The openings of the windows, to cut out of the wall. */
  const openings: Spot[][] = [];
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
  /**
   * A sash window without the photo: for steep photos, where the opening's
   * edge hides part of the glass. `shade` is how far a blind is down, 0 to 1.
   */
  const sash = (
    [x0, x1]: Spot,
    [y0, y1]: Spot,
    z: number,
    {
      glass = 42,
      wood = 120,
      blind = 165,
      shade = 0,
      /** Panes of glass and frames of wood, not of the wall's stone. */
      clear = false,
    } = {}
  ) => {
    const plain = (tint: number, of?: Look['of']) => ({
      hidden: true,
      tint,
      of: clear ? of : undefined,
    });
    const [frame, middle] = [0.06, (y0 + y1) / 2];
    face(block([x0, x1], [y0, y1]), z, plain(glass, 'glass'));
    if (shade)
      face(
        block([x0, x1], [y1 - (y1 - y0) * shade, y1]),
        z + 0.005,
        plain(blind, 'glass')
      );
    for (const [xs, ys, out] of [
      [[x0, x0 + frame], [y0, y1], 0.05],
      [[x1 - frame, x1], [y0, y1], 0.05],
      [[x0, x1], [y0, y0 + frame], 0.05],
      [[x0, x1], [y1 - frame, y1], 0.05],
      [[x0, x1], [middle - 0.025, middle + 0.025], 0.07],
    ] as [Spot, Spot, number][])
      box(xs, ys, [z, z + out], plain(wood, 'wood'));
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
  /** A turned baluster of stone. */
  const baluster = (
    x: number,
    foot: number,
    z: number,
    height: number,
    twin: number,
    more?: Look
  ) => {
    const look = { twin, tint: 44, ...more };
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
  return {
    add,
    parts,
    openings,
    box,
    slab,
    run,
    band,
    reveal,
    face,
    window,
    sill,
    sash,
    baluster,
  };
};

type House = ReturnType<typeof maker>;

/** The door of this row: deep arch, carved consoles, arched hood. */
export const door = ({ reveal, face, box, slab, band, run }: House) => {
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

/** Sizes of a stoop. The defaults are the stoop of 72 Perry Street. */
export type Stoop = {
  /** The left foot of the stoop along the front. */
  left?: number;
  width?: number;
  /** Height of the door sill. */
  landing?: number;
  steps?: number;
  /** Depth of one step. */
  run?: number;
  /** How far the landing reaches out before the first step down. */
  edge?: number;
  /** At its sides: balusters under the rail, or a solid wall of stone. */
  sides?: 'balusters' | 'parapet';
  /**
   * A stoop like 72's that the photo shows well, by its left foot (it may
   * stand before a neighbour): every face wears what the photo shows there.
   */
  donor?: number;
};

/** The stoop of this row, in any size. */
export const stoop = (
  { add, box, run, baluster, parts }: House,
  {
    left = 0,
    width: W = 2.36,
    landing: LANDING = 2.255,
    steps = 9,
    run: RUN = STEP[1],
    edge = 1.25,
    sides = 'balusters',
    donor,
  }: Stoop = {}
) => {
  const RISE = LANDING / (steps + 1);
  const twin = left + W / 2;
  const look = { twin, tint: 62 };
  /** The full width flight; two narrower steps follow below it. */
  const flight = steps - 2;
  const END = edge + steps * RUN;
  const postZ = END - 0.17;
  /** Treads and risers, which have their look already. */
  const clean = new Set<unknown>();
  /**
   * A tread or riser. With a donor it is laid in pieces that each wear the
   * middle of one clear step of it, so that no rail runs over the steps.
   */
  const stair = (
    [x0, x1]: Spot,
    y: Spot,
    z: Spot,
    look: Look,
    isRiser: boolean
  ) => {
    if (donor === undefined) return box([x0, x1], y, z, look);
    const pieces = Math.ceil((x1 - x0) / 0.7);
    // The donor's lowest step but one of the full flight.
    const top = 2.255 - 8 * STEP[0];
    const front = 1.25 + 8 * STEP[1];
    for (let n = 0; n < pieces; n += 1) {
      const a = x0 + ((x1 - x0) * n) / pieces;
      const b = x0 + ((x1 - x0) * (n + 1)) / pieces;
      box([a, b], y, z, {
        ...look,
        twin: undefined,
        borrow: [
          donor + 0.85 - a,
          top - (isRiser ? y[1] + 0.05 : y[1]),
          front - (isRiser ? z[1] + 0.034 : z[1]),
        ],
      });
      clean.add(parts.at(-1));
    }
  };
  /** Gives the parts since `from` the look of the donor, so far away. */
  const wear = (from: number, x: number, y: number, z: number) => {
    if (donor === undefined) return;
    for (const part of parts.slice(from))
      if (!clean.has(part)) part.look = { ...part.look, borrow: [x, y, z] };
  };
  const made = () => parts.length;
  /** How far the donor's step k lies from our step k. */
  const across = donor === undefined ? 0 : donor - left;
  const likeStep = (from: number, k: number) =>
    wear(
      from,
      across,
      2.255 - k * STEP[0] - (LANDING - k * RISE),
      1.25 + k * STEP[1] - (edge + k * RUN)
    );
  // One flight: the outline of its side, pulled across.
  const outline: Spot[] = [
    [0, 0],
    [0, LANDING - 0.05],
    [edge - 0.04, LANDING - 0.05],
  ];
  for (let i = 1; i <= flight; i += 1)
    outline.push(
      [edge - 0.04 + (i - 1) * RUN, LANDING - 0.05 - i * RISE],
      [edge - 0.04 + i * RUN, LANDING - 0.05 - i * RISE]
    );
  outline.push([edge - 0.04 + flight * RUN, 0]);
  let from = made();
  run(outline, [left + 0.03, left + W - 0.03], look);
  likeStep(from, 0);
  const tread = { twin, tint: 96 };
  /** Balusters hide the upper steps: they look like the lowest, seen best. */
  const like = (step: number): Look =>
    donor === undefined
      ? { borrow: [0, (step - steps + 1) * RISE, (steps - 1 - step) * RUN] }
      : {};
  const inner: Spot = [left + 0.2, left + W - 0.2];
  from = made();
  stair([left, left + W], [LANDING - 0.05, LANDING], [0, edge], tread, false);
  const lip: Spot = [LANDING - 0.05, LANDING + 0.002];
  stair(
    inner,
    lip,
    [edge - 0.04, edge + 0.004],
    { ...tread, ...like(0) },
    false
  );
  const rise: Spot = [LANDING - RISE, LANDING - 0.05];
  stair(
    inner,
    rise,
    [edge - 0.06, edge - 0.034],
    { ...look, ...like(0) },
    true
  );
  box(
    [left + 0.01, left + W - 0.01],
    [LANDING - 0.24, LANDING - 0.2],
    [0, edge - 0.02],
    look
  );
  likeStep(from, 0);
  for (let i = 1; i <= flight; i += 1) {
    from = made();
    const y = LANDING - i * RISE;
    const z = edge + i * RUN;
    stair([left, left + W], [y - 0.05, y], [z - RUN - 0.05, z], tread, false);
    const lip: Spot = [y - 0.05, y + 0.002];
    stair(inner, lip, [z - 0.04, z + 0.004], { ...tread, ...like(i) }, false);
    const rise: Spot = [y - RISE, y - 0.05];
    stair(inner, rise, [z - 0.06, z - 0.034], { ...look, ...like(i) }, true);
    likeStep(from, i);
  }
  for (const i of [steps - 1, steps]) {
    from = made();
    const y = LANDING - i * RISE;
    const z = edge + i * RUN;
    box(
      [left + 0.2, left + W - 0.1],
      [0, y - 0.05],
      [z - RUN - 0.05, z - 0.04],
      look
    );
    const wide: Spot = [left + 0.18, left + W - 0.08];
    stair(wide, [y - 0.05, y], [z - RUN - 0.05, z], tread, false);
    stair(inner, [y - 0.05, y + 0.002], [z - 0.04, z + 0.004], tread, false);
    stair(inner, [y - RISE, y - 0.05], [z - 0.06, z - 0.034], look, true);
    likeStep(from, i);
  }
  // The rails lie where the donor's do, seen from the edge of the landing.
  for (const x of [left + 0.1, left + W - 0.1]) {
    from = made();
    const rail = { twin, tint: 88 };
    const top = LANDING + 0.775;
    const bend = edge - 0.2;
    const foot0 = END - 0.52;
    const slope = (top - 1.17) / (END - 0.36 - bend);
    const at = (z: number) => top - (z - bend) * slope;
    run(
      [
        [0, top - 0.1],
        [0, top],
        [bend, top],
        [foot0, at(foot0)],
        [END - 0.34, 1.15],
        [END - 0.34, 1.05],
        [END - 0.56, at(END - 0.56) - 0.13],
        [bend - 0.03, top - 0.1],
      ],
      [x - 0.11, x + 0.11],
      rail
    );
    run(
      [
        [0, top - 0.18],
        [0, top - 0.1],
        [bend - 0.03, top - 0.1],
        [END - 0.56, at(END - 0.56) - 0.12],
        [END - 0.56, at(END - 0.56) - 0.2],
        [bend - 0.05, top - 0.18],
      ],
      [x - 0.075, x + 0.075],
      { twin, tint: 40 }
    );
    box([x - 0.1, x + 0.1], [LANDING, LANDING + 0.09], [0, edge - 0.08], look);
    if (sides === 'parapet') {
      const wall: Spot[] = [
        [0, LANDING],
        [0, top - 0.15],
        [bend, top - 0.15],
        [END - 0.56, at(END - 0.56) - 0.15],
        [END - 0.56, 0],
        [edge, LANDING],
      ];
      run(wall, [x - 0.08, x + 0.08], look);
    } else
      for (let i = 0; i < Math.round((edge - 0.17) / 0.27); i += 1)
        baluster(x, LANDING + 0.09, 0.17 + i * 0.27, 0.52, twin);
    if (sides === 'balusters')
      for (let i = 1; i < steps; i += 1) {
        const z = edge + i * RUN - 0.13;
        const foot = LANDING - i * RISE;
        baluster(x, foot, z, at(z) - 0.17 - foot, twin);
      }
    wear(from, across, 2.255 - LANDING, 1.25 - edge);
  }
  // The posts at the foot, with their balls.
  for (const [x, its] of [
    [left + 0.1, 0.1],
    [left + W + 0.08, 2.44],
  ] as Spot[]) {
    from = made();
    const dark = { twin: x, tint: 46 };
    const post = (half: number, y: Spot, tint = 46) =>
      box([x - half, x + half], y, [postZ - half, postZ + half], {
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
    cap.translate(x, 0, postZ);
    add(cap, { ...dark, tint: 80 });
    const ball = new SphereGeometry(0.125, 16, 10);
    ball.translate(x, 1.52, postZ);
    add(ball, { ...dark, tint: 34 });
    wear(from, (donor ?? 0) + its - x, 0, 4.05 - postZ);
  }
};

/** A post of the yard: plinth, shaft, cap and ball, along the street at x. */
const yardPost = (
  { add, box }: House,
  x: number,
  z: number,
  high: number,
  more?: Look
) => {
  const look = { twin: x, tint: 46, ...more };
  const post = (half: number, y: Spot) =>
    box([x - half, x + half], y, [z - half, z + half], look);
  post(0.19, [0, 0.3]);
  post(0.16, [0.3, 0.38]);
  post(0.135, [0.38, high - 0.12]);
  post(0.18, [high - 0.12, high]);
  const cap = new LatheGeometry(
    [new Vector2(0.24, high), new Vector2(0.05, high + 0.06)],
    4
  );
  cap.rotateY(Math.PI / 4);
  cap.translate(x, 0, z);
  add(cap, look);
  const ball = new SphereGeometry(0.115, 16, 10);
  ball.translate(x, high + 0.16, z);
  add(ball, look);
};

/** The edge of the sunk yard along the sidewalk. */
export type Yard = {
  from: number;
  to: number;
  /** Where along z it stands; the posts of the stoops stand at 4.05. */
  out?: number;
  /** Places of the posts: of stone with a ball, or bars of the fence. */
  posts?: number[];
  look?: Look;
  /**
   * A bay of balustrade that the photo shows well: its two ends along the
   * front. Stone, posts and balusters wear what the photo shows there.
   */
  donor?: Spot;
  /** A tall post that the photo shows well, by its x: the yard's wear it. */
  donorPost?: number;
};
/** Stone: a plinth, turned balusters and a rail between posts. */
export const balustrade = (
  h: House,
  { from, to, out = 4.05, posts = [from, to], look, donor, donorPost }: Yard
) => {
  const { box, run, baluster, parts } = h;
  const HIGH = 0.8;
  const stone = { tint: 50, ...look };
  /** The look of what stands at x: that of the donor's place `its`. */
  const like = (x: number, its: number): Look | undefined =>
    donor ? { ...look, borrow: [its - x, 0, 4.05 - out] } : look;
  for (const x of posts)
    yardPost(
      h,
      x,
      out,
      0.98,
      donorPost === undefined
        ? like(x, donor?.[1] ?? x)
        : { ...look, borrow: [donorPost - x, 0.3, 4.05 - out] }
    );
  const ends = [from, ...posts.filter((x) => x > from && x < to), to];
  for (const [i, end] of ends.entries()) {
    if (i === 0) continue;
    const start = ends[i - 1]!;
    // The stone in pieces no longer than the donor, each to wear it.
    const long = donor ? donor[1] - donor[0] - 0.1 : end - start;
    const pieces = Math.max(1, Math.ceil((end - start) / long));
    for (let n = 0; n < pieces; n += 1) {
      const left = start + ((end - start) * n) / pieces;
      const right = start + ((end - start) * (n + 1)) / pieces;
      const made = parts.length;
      box([left, right], [0, 0.1], [out - 0.15, out + 0.15], stone);
      box([left, right], [0.1, 0.16], [out - 0.11, out + 0.11], stone);
      run(
        [
          [out - 0.1, HIGH - 0.16],
          [out + 0.1, HIGH - 0.16],
          [out + 0.11, HIGH - 0.09],
          [out + 0.15, HIGH - 0.07],
          [out + 0.15, HIGH - 0.02],
          [out + 0.1, HIGH],
          [out - 0.1, HIGH],
          [out - 0.15, HIGH - 0.02],
          [out - 0.15, HIGH - 0.07],
          [out - 0.11, HIGH - 0.09],
        ],
        [left, right],
        stone
      );
      if (donor)
        for (const part of parts.slice(made))
          part.look = { ...part.look, ...like(left, donor[0] + 0.05) };
    }
    const room = end - start - 0.36;
    const many = Math.max(1, Math.round(room / 0.235));
    for (let k = 0; k < many; k += 1) {
      const x = start + 0.18 + ((k + 0.5) * room) / many;
      const its = donor ? donor[0] + 0.2 + (k % 2) * 0.235 : x;
      baluster(x, 0.16, out, HIGH - 0.32, x, like(x, its));
    }
  }
};

/** Iron: pointed bars on a kerb, between two rails. */
export const fence = (
  { add, box }: House,
  { from, to, out = 4.05, posts = [from, to], look }: Yard
) => {
  // Too thin for the photo: what it shows there is the yard behind.
  const iron = { hidden: true, tint: 34, ...look };
  box([from, to], [0, 0.08], [out - 0.07, out + 0.07], {
    hidden: true,
    tint: 92,
  });
  for (const y of [0.2, 1.02])
    box([from, to], [y, y + 0.035], [out - 0.015, out + 0.015], iron);
  for (let x = from + 0.09; x < to; x += 0.125) {
    box([x - 0.011, x + 0.011], [0.08, 1.16], [out - 0.01, out + 0.012], iron);
    const tip = new LatheGeometry(
      [new Vector2(0.026, 1.16), new Vector2(0, 1.27)],
      4
    );
    tip.translate(x, 0, out);
    add(tip, iron);
  }
  for (const x of posts)
    box([x - 0.025, x + 0.025], [0, 1.3], [out - 0.03, out + 0.03], iron);
};

/**
 * Low windows of a basement, with bars. Their holes are returned, to be cut
 * from the one face of the front: basement and wall above are one, so that no
 * edge shows between them (mask in the photo what stands before the foot).
 * Each pane wears the glass of an upper window `up` metres above it and
 * `over` to the right, which the photo shows.
 */
export const basement = (
  { box, reveal, face }: House,
  windows: {
    x: Spot;
    y: Spot;
    over: number;
    up: number;
    bars?: boolean;
  }[]
) =>
  windows.map(({ x: [x0, x1], y: [y0, y1], over, up, bars = true }) => {
    const hole = block([x0, x1], [y0, y1]).reverse();
    const like: Look = { borrow: [over, up], tint: 50 };
    reveal(hole, [-0.2, 0], like);
    face(hole, -0.2, like);
    if (bars)
      for (let x = x0 + 0.07; x < x1; x += 0.14)
        box([x - 0.01, x + 0.01], [y0, y1], [-0.05, -0.03], {
          hidden: true,
          tint: 30,
        });
    return hole;
  });

/** The house, wrapped in its photos; what they do not show is healed. */
export const house = (kit: Kit, { parts }: House, photos: Photo[]) =>
  wrap(kit, parts, photos.length);

/** A truck, a car or goods before the house, wearing its part of the photos. */
export const thing = (kit: Kit, { parts }: House, photos: Photo[]) =>
  wrap(kit.unmasked(), parts, photos.length);
