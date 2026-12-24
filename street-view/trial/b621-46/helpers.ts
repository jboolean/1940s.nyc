/**
 * What the four houses at 68, 70, 76 and 78 Perry Street share beside
 * `parts.ts`: walls round a plan, the two cornices, the mansard of 68 and 70
 * and their low stoop.
 */
import {
  LatheGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import { arc, arched, block, type maker, points, type Spot } from '../parts.ts';

type House = ReturnType<typeof maker>;
const DEPTH = 10;

/** Side walls, back and flat roof. */
export const body = ({ add, box }: House, width: number, top: number) => {
  const side = { hidden: true, tint: 80 };
  for (const x of [0, width]) {
    const part = new ShapeGeometry(
      new Shape(points(block([0, DEPTH], [0, top])))
    );
    part.rotateY(x ? Math.PI / 2 : -Math.PI / 2);
    part.translate(x, 0, x ? 0 : -DEPTH);
    add(part, side);
  }
  box([0, width], [top - 0.1, top], [-DEPTH, -0.7], { hidden: true, tint: 60 });
  box([0, width], [0, top], [-DEPTH, 0.01 - DEPTH], side);
};

/** The tall bracketed cornice of 74, 76 and 78. */
export const tallCornice = ({ run, box }: House, width: number) => {
  run(
    [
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
    ],
    [0, width],
    { tint: 62, sky: 170 }
  );
  const big = [0.02, width * 0.32, width * 0.64, width - 0.24];
  for (const x of big)
    run(
      [
        [0.04, 13.82],
        [0.12, 13.84],
        [0.16, 14.1],
        [0.3, 14.32],
        [0.5, 14.5],
        [0.52, 14.76],
        [0.04, 14.76],
      ],
      [x, x + 0.22],
      { tint: 66 }
    );
  for (let x = 0.42; x < width - 0.4; x += 0.33)
    if (!big.some((b) => x > b - 0.18 && x < b + 0.26))
      box([x, x + 0.15], [14.56, 14.76], [0.04, 0.4], { tint: 56 });
};

/** Cornice and slate mansard as on 68 and 70. */
export const mansard = ({ run, box }: House, width: number) => {
  run(
    [
      [0, 13.4],
      [0.05, 13.42],
      [0.07, 13.52],
      [0.13, 13.56],
      [0.13, 13.66],
      [0.05, 13.7],
      [0.05, 13.98],
      [0.16, 14.02],
      [0.18, 14.08],
      [0.48, 14.1],
      [0.5, 14.2],
      [0.56, 14.26],
      [0.6, 14.38],
      [0, 14.44],
    ],
    [0, width],
    { tint: 62, sky: 165 }
  );
  for (let i = 0; i < 8; i += 1) {
    const x = 0.08 + (i * (width - 0.33)) / 7;
    run(
      [
        [0.05, 13.72],
        [0.13, 13.72],
        [0.17, 13.8],
        [0.2, 13.88],
        [0.34, 13.94],
        [0.46, 13.98],
        [0.47, 14.1],
        [0.05, 14.1],
      ],
      [x, x + 0.17],
      { twin: x + 0.085, tint: 58 }
    );
  }
  const slope: Spot[] = [
    [0.02, 14.38],
    [-0.15, 15.45],
    [-0.42, 16.45],
    [-0.55, 16.95],
    [-0.5, 16.97],
    [-0.5, 17.1],
    [-0.6, 17.1],
  ];
  run(slope, [0.01, width - 0.01], { tint: 96, sky: 185 });
  for (const x of [0, width - 0.14])
    run([...slope, [-4, 17.15], [-4, 14.38]], [x, x + 0.14], {
      tint: 80,
      sky: 185,
    });
  const plain = { hidden: true, tint: 80 };
  box([0, width], [17, 17.1], [-DEPTH, -0.55], plain);
  for (const x of [0, width - 0.02])
    box([x, x + 0.02], [14.38, 17.1], [-DEPTH, -4], plain);
  box([0, width], [14.38, 17.1], [-DEPTH, 0.02 - DEPTH], plain);
};

/** A dormer with one or two round-headed lights. */
export const dormer = (
  { face, reveal, slab, box, band }: House,
  centre: number,
  lights: 1 | 2
) => {
  const half = lights === 1 ? 0.52 : 0.98;
  const [x0, x1] = [centre - half, centre + half];
  const look = { twin: centre, tint: 74, sky: 185 };
  const panes: Spot[] =
    lights === 1
      ? [[centre - 0.34, centre + 0.34]]
      : [
          [centre - 0.8, centre - 0.06],
          [centre + 0.06, centre + 0.8],
        ];
  const holes = panes.map(([a, b]) => arched(a, b, 14.58, 15.85, 16.1));
  const outline: Spot[] = [
    [x1, 14.38],
    [x0, 14.38],
    ...arc(x0, x1, 16.15, 16.4),
  ];
  face(outline, 0.17, look, holes);
  reveal([...outline].reverse(), [-0.9, 0.17], look);
  for (const [i, hole] of holes.entries()) {
    const [a, b] = panes[i]!;
    reveal(hole, [-0.03, 0.22], { twin: (a + b) / 2, tint: 60 });
    face(hole, -0.03, { twin: (a + b) / 2, tint: 120 });
    slab(arched(a - 0.07, b + 0.07, 14.48, 15.9, 16.18), [0.17, 0.22], look, [
      hole,
    ]);
    box(
      [(a + b) / 2 - 0.02, (a + b) / 2 + 0.02],
      [14.58, 16.05],
      [-0.03, 0.01],
      look
    );
    box([a, b], [15.25, 15.31], [-0.03, 0.02], look);
  }
  band([x0 - 0.12, x1 + 0.12], 16.2, 16.56, 0.13, [-0.95, 0.38], look);
  band([x0 - 0.04, x1 + 0.04], 16.1, 16.45, 0.16, [-0.95, 0.3], look);
};

/**
 * The lower, shorter stoop of 68 and 70: door at 1.9 m, posts 2.8 m out.
 * `left` is where the stoop begins along the front.
 */
export const lowStoop = (h: House, left: number) => {
  const { add, box, run } = h;
  const [LANDING, RUN, EDGE, STEPS] = [1.9, 0.27, 0.7, 8];
  const rise = LANDING / (STEPS + 1);
  const x1 = left + 2.1;
  const look = { hidden: true, tint: 58 };
  box([left, x1], [LANDING - 0.08, LANDING], [0, EDGE], { ...look, tint: 90 });
  box([left + 0.03, x1 - 0.03], [0, LANDING - 0.08], [0, EDGE - 0.02], look);
  for (let i = 1; i <= STEPS; i += 1) {
    const y = LANDING - i * rise;
    const z = EDGE + (i - 1) * RUN;
    box([left, x1], [y - 0.05, y], [z - 0.02, z + RUN + 0.02], {
      ...look,
      tint: 90,
    });
    box([left + 0.03, x1 - 0.03], [0, y - 0.05], [z, z + RUN], {
      ...look,
      tint: 46,
    });
  }
  const end = EDGE + STEPS * RUN - 0.1;
  const at = (z: number) => LANDING + 0.78 - Math.max(0, z - 0.55) * 0.69;
  for (const x of [left + 0.1, x1 - 0.1]) {
    const dark = { hidden: true, tint: 42 };
    run(
      [
        [0, at(0) - 0.1],
        [0, at(0)],
        [0.55, at(0.55)],
        [end, at(end)],
        [end, at(end) - 0.12],
        [0.55, at(0.55) - 0.12],
      ],
      [x - 0.09, x + 0.09],
      { hidden: true, tint: 70 }
    );
    for (let z = 0.15; z < end - 0.1; z += 0.27) {
      const foot =
        z < EDGE ? LANDING : LANDING - Math.ceil((z - EDGE) / RUN) * rise;
      box(
        [x - 0.05, x + 0.05],
        [foot, at(z) - 0.1],
        [z - 0.05, z + 0.05],
        dark
      );
    }
    const z = end + 0.1;
    box([x - 0.17, x + 0.17], [0, 0.25], [z - 0.17, z + 0.17], dark);
    box([x - 0.12, x + 0.12], [0.25, 1.1], [z - 0.12, z + 0.12], dark);
    box([x - 0.17, x + 0.17], [1.1, 1.2], [z - 0.17, z + 0.17], dark);
    const cap = new LatheGeometry(
      [new Vector2(0.22, 1.2), new Vector2(0.05, 1.28)],
      4
    );
    cap.rotateY(Math.PI / 4);
    cap.translate(x, 0, z);
    add(cap, dark);
    const ball = new SphereGeometry(0.11, 12, 8);
    ball.translate(x, 1.38, z);
    add(ball, dark);
  }
};

/** A string course across the front. */
export const course = (
  { run }: House,
  x: Spot,
  y: number,
  out = 0.12,
  tint = 66
) =>
  run(
    [
      [0, y - 0.2],
      [out * 0.5, y - 0.17],
      [out * 0.65, y - 0.07],
      [out, y - 0.05],
      [out, y],
      [0, y + 0.03],
    ],
    x,
    { tint }
  );
