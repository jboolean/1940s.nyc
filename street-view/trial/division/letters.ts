import { Path, Shape, Vector2 } from 'three';

/**
 * The tin letters of the marquee, drawn after the photo: block capitals with
 * square feet. One high; y up from the feet.
 */
type Dot = [number, number];
const S = 0.21;
const F = 0.13;
const poly = (...dots: Dot[]) =>
  new Shape(dots.map(([x, y]) => new Vector2(x, y)));
/** A bent stroke of even width, for the round letters. */
const stroke = (dots: Dot[], width: number) => {
  const sides = [1, -1].map((side) =>
    dots.map(([x, y], i) => {
      const [a, b] = [
        dots[Math.max(0, i - 1)]!,
        dots[Math.min(dots.length - 1, i + 1)]!,
      ];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const size = Math.hypot(dx, dy) || 1;
      return [
        x - (side * dy * width) / 2 / size,
        y + (side * dx * width) / 2 / size,
      ] as Dot;
    })
  );
  return poly(...sides[0]!, ...sides[1]!.reverse());
};
const arc = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  steps = 12
) =>
  Array.from({ length: steps + 1 }, (_, i): Dot => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  });
const ampersand = () => {
  // A tall loop over a round bowl with a foot, as it looks from the street.
  const outer = poly(
    ...arc(0.36, 0.3, 0.36, 0.31, 60, 395, 20),
    [0.62, 0.62],
    [0.42, 0.55]
  );
  outer.holes.push(
    new Path(
      arc(0.35, 0.29, 0.16, 0.13, 0, 360, 12).map(([x, y]) => new Vector2(x, y))
    )
  );
  const head = poly(...arc(0.38, 0.76, 0.27, 0.24, -110, 250, 18));
  head.holes.push(
    new Path(
      arc(0.38, 0.76, 0.1, 0.09, 0, 360, 10).map(([x, y]) => new Vector2(x, y))
    )
  );
  return [outer, head, poly([0.45, 0.3], [0.62, 0.42], [0.84, 0], [0.6, 0])];
};
export const LETTERS: Record<string, { width: number; shapes: Shape[] }> = {
  L: {
    width: 0.66,
    shapes: [
      poly(
        [0, 0],
        [0.66, 0],
        [0.66, 0.36],
        [0.55, 0.36],
        [0.5, F + 0.03],
        [0.08 + S, F],
        [0.08 + S, 1 - F],
        [0.42, 1 - F],
        [0.42, 1],
        [0, 1],
        [0, 1 - F],
        [0.08, 1 - F],
        [0.08, F],
        [0, F]
      ),
    ],
  },
  E: {
    width: 0.68,
    shapes: [
      poly(
        [0, 0],
        [0.66, 0],
        [0.68, 0.32],
        [0.57, 0.32],
        [0.52, F + 0.02],
        [0.08 + S, F + 0.02],
        [0.08 + S, 0.43],
        [0.5, 0.43],
        [0.5, 0.58],
        [0.08 + S, 0.58],
        [0.08 + S, 1 - F],
        [0.5, 1 - F],
        [0.55, 0.72],
        [0.65, 0.72],
        [0.65, 1],
        [0, 1],
        [0, 1 - F],
        [0.08, 1 - F],
        [0.08, F],
        [0, F]
      ),
    ],
  },
  V: {
    width: 0.84,
    shapes: [
      poly(
        [0.32, 0],
        [0.54, 0],
        [0.77, 1 - F],
        [0.84, 1 - F],
        [0.84, 1],
        [0.5, 1],
        [0.5, 1 - F],
        [0.6, 1 - F],
        [0.46, 0.3],
        [0.31, 1 - F],
        [0.38, 1 - F],
        [0.38, 1],
        [0, 1],
        [0, 1 - F],
        [0.07, 1 - F]
      ),
    ],
  },
  I: {
    width: 0.42,
    shapes: [
      poly(
        [0, 0],
        [0.42, 0],
        [0.42, F],
        [0.32, F],
        [0.32, 1 - F],
        [0.42, 1 - F],
        [0.42, 1],
        [0, 1],
        [0, 1 - F],
        [0.1, 1 - F],
        [0.1, F],
        [0, F]
      ),
    ],
  },
  N: {
    width: 0.86,
    shapes: [
      poly(
        [0, 0],
        [0.34, 0],
        [0.34, F],
        [0.27, F],
        [0.27, 0.68],
        [0.6, 0],
        [0.78, 0],
        [0.78, 1 - F],
        [0.86, 1 - F],
        [0.86, 1],
        [0.52, 1],
        [0.52, 1 - F],
        [0.6, 1 - F],
        [0.6, 0.38],
        [0.3, 1],
        [0, 1],
        [0, 1 - F],
        [0.08, 1 - F],
        [0.08, F],
        [0, F]
      ),
    ],
  },
  M: {
    width: 1,
    shapes: [
      poly(
        [0, 0],
        [0.33, 0],
        [0.33, F],
        [0.25, F],
        [0.25, 0.68],
        [0.44, 0.12],
        [0.55, 0.12],
        [0.73, 0.68],
        [0.73, F],
        [0.65, F],
        [0.65, 0],
        [1, 0],
        [1, F],
        [0.93, F],
        [0.93, 1 - F],
        [1, 1 - F],
        [1, 1],
        [0.7, 1],
        [0.5, 0.42],
        [0.3, 1],
        [0, 1],
        [0, 1 - F],
        [0.08, 1 - F],
        [0.08, F],
        [0, F]
      ),
    ],
  },
  T: {
    width: 0.74,
    shapes: [
      poly(
        [0.2, 0],
        [0.54, 0],
        [0.54, F],
        [0.47, F],
        [0.47, 1 - F],
        [0.58, 1 - F],
        [0.64, 0.7],
        [0.74, 0.7],
        [0.74, 1],
        [0, 1],
        [0, 0.7],
        [0.1, 0.7],
        [0.16, 1 - F],
        [0.27, 1 - F],
        [0.27, F],
        [0.2, F]
      ),
    ],
  },
  H: {
    width: 0.86,
    shapes: [
      poly(
        [0, 0],
        [0.36, 0],
        [0.36, F],
        [0.28, F],
        [0.28, 0.43],
        [0.58, 0.43],
        [0.58, F],
        [0.5, F],
        [0.5, 0],
        [0.86, 0],
        [0.86, F],
        [0.78, F],
        [0.78, 1 - F],
        [0.86, 1 - F],
        [0.86, 1],
        [0.5, 1],
        [0.5, 1 - F],
        [0.58, 1 - F],
        [0.58, 0.58],
        [0.28, 0.58],
        [0.28, 1 - F],
        [0.36, 1 - F],
        [0.36, 1],
        [0, 1],
        [0, 1 - F],
        [0.08, 1 - F],
        [0.08, F],
        [0, F]
      ),
    ],
  },
  S: {
    width: 0.66,
    shapes: [
      stroke(
        [
          ...arc(0.33, 0.73, 0.22, 0.17, 5, 180, 9),
          [0.14, 0.63],
          [0.33, 0.52],
          [0.52, 0.4],
          ...arc(0.33, 0.27, 0.22, 0.17, 10, -180, 10),
        ],
        0.2
      ),
    ],
  },
  '&': { width: 0.84, shapes: ampersand() },
  '2': {
    width: 0.66,
    shapes: [
      stroke(
        [
          ...arc(0.33, 0.72, 0.22, 0.18, 175, -20, 10),
          [0.4, 0.42],
          [0.12, 0.12],
        ],
        0.19
      ),
      poly(
        [0, 0],
        [0.64, 0],
        [0.66, 0.26],
        [0.57, 0.26],
        [0.5, 0.17],
        [0, 0.17]
      ),
    ],
  },
  '4': {
    width: 0.7,
    shapes: [
      (() => {
        const four = poly(
          [0.36, 0],
          [0.6, 0],
          [0.6, 0.22],
          [0.7, 0.22],
          [0.7, 0.38],
          [0.6, 0.38],
          [0.6, 1],
          [0.42, 1],
          [0, 0.36],
          [0, 0.22],
          [0.36, 0.22]
        );
        four.holes.push(
          new Path(
            [
              [0.17, 0.38],
              [0.38, 0.72],
              [0.38, 0.38],
            ].map(([x, y]) => new Vector2(x, y))
          )
        );
        return four;
      })(),
    ],
  },
};
