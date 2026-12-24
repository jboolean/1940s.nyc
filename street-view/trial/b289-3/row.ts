/**
 * 9, 11 and 13 Bowery (block 289, lots 3, 4 and 5) stand in one row and share
 * two photos, taken along the row at a steep angle. All is measured in one
 * line: x = 0 is just right of the left edge of number 11. Here are the two
 * cameras, the iron and signs of the whole row, which are masked in the photos
 * and built as solid parts, and what the three houses have in common.
 */
import {
  BoxGeometry,
  type BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from '../page.ts';
import { arched, block, house, type Look, maker, type Spot } from '../parts.ts';
import type { Pair, Photo } from '../projector.ts';

type Point = [number, number, number];
/** Left foot of each front in the line of the row, and its width. */
export const LOTS = {
  5: { left: -7.36, width: 6.43 },
  4: { left: -0.93, width: 6.83 },
  3: { left: 5.9, width: 7.14 },
} as const;
export type Lot = keyof typeof LOTS;

/** Place, yaw, pitch, roll and focal length, solved with 34 points. */
const CAMERAS = [
  {
    id: 'nynyma_rec0040_1_00289_0003',
    at: [-11.382, 1.132, 4.25],
    turn: [-1.417, 0.13, -0.008],
    focal: 1449.3,
    known: [-3, 0, 3, 6, 9, 13],
  },
  {
    id: 'nynyma_rec0040_1_00289_0004',
    at: [-21.269, 1.347, 4.271],
    turn: [-1.463, 0.102, -0.002],
    focal: 1451,
    known: [-9, -5, 0, 5, 9, 14],
  },
] as const;
const cameras = CAMERAS.map(({ at, turn, focal }) => {
  const camera = new PerspectiveCamera(
    (2 * Math.atan(750 / focal) * 180) / Math.PI,
    2 / 3,
    0.3,
    500
  );
  camera.position.set(...(at as unknown as Point));
  camera.rotation.set(turn[1], turn[0], turn[2], 'YXZ');
  camera.updateMatrixWorld(true);
  return camera;
});
const seenAt = (camera: PerspectiveCamera, at: Point): Spot => {
  const point = new Vector3(...at).project(camera);
  return [((point.x + 1) / 2) * 1000, ((1 - point.y) / 2) * 1500];
};

/** A straight bar between two points, of some width along z or x, and height. */
type Bar = { from: Point; to: Point; wide: number; thick: number };
const bar = (from: Point, to: Point, wide = 0.03, thick = wide): Bar => ({
  from,
  to,
  wide,
  thick,
});
const solid = ({ from, to, wide, thick }: Bar) => {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.clone().sub(a);
  const long = way.length();
  way.normalize();
  const side =
    Math.abs(way.y) > 0.95
      ? new Vector3(1, 0, 0)
      : new Vector3(0, 1, 0).cross(way).normalize();
  const up = way.clone().cross(side);
  const part: BufferGeometry = new BoxGeometry(wide, thick, long);
  part.applyMatrix4(
    new Matrix4()
      .makeBasis(side, up, way)
      .setPosition(a.add(b).multiplyScalar(0.5))
  );
  return part;
};

/** One landing of a fire escape: slats, edges, brackets and railing. */
type Landing = {
  x: Spot;
  y: number;
  out: number;
  /** Hole for the stairs, between these x, from this z outward. */
  hole?: [number, number, number];
  rail?: number;
};
const landing = ({ x: [x0, x1], y, out, hole, rail = 0.87 }: Landing) => {
  const bars: Bar[] = [];
  for (const z of [0.06, out])
    bars.push(bar([x0, y, z], [x1, y, z], 0.03, 0.08));
  for (let z = 0.13; z < out - 0.03; z += 0.075)
    for (const [a, b] of hole && z > hole[2]
      ? [
          [x0, hole[0]],
          [hole[1], x1],
        ]
      : [[x0, x1]])
      bars.push(bar([a!, y + 0.03, z], [b!, y + 0.03, z], 0.036, 0.012));
  const many = Math.max(2, Math.round((x1 - x0) / 0.95));
  for (let i = 0; i <= many; i += 1) {
    const x = x0 + ((x1 - x0) * i) / many;
    const isOpen = hole && x > hole[0] && x < hole[1];
    bars.push(
      bar([x, y - 0.01, 0], [x, y - 0.01, isOpen ? hole[2] : out], 0.04)
    );
    if (i % 2 === 0)
      bars.push(bar([x, y - 0.42, 0.02], [x, y - 0.03, out * 0.8], 0.03));
  }
  for (const high of [rail, rail * 0.86, 0.1]) {
    bars.push(bar([x0, y + high, out], [x1, y + high, out], 0.032));
    for (const x of [x0, x1])
      bars.push(bar([x, y + high, 0], [x, y + high, out], 0.032));
  }
  for (let x = x0 + 0.13; x < x1; x += 0.135)
    bars.push(bar([x, y, out], [x, y + rail, out], 0.014));
  for (const x of [x0, x1]) {
    bars.push(bar([x, y - 0.04, out], [x, y + rail + 0.06, out], 0.045));
    for (let z = 0.16; z < out - 0.05; z += 0.14)
      bars.push(bar([x, y, z], [x, y + rail, z], 0.014));
  }
  return bars;
};
/** Stairs or a ladder that climbs along the wall, its steps square to it. */
const flight = (
  [x0, y0]: Spot,
  [x1, y1]: Spot,
  [z0, z1]: Spot,
  step: number,
  tread: number
) => {
  const bars = [z0, z1].map((z) => bar([x0, y0, z], [x1, y1, z], 0.03, 0.09));
  const many = Math.round((y1 - y0) / step);
  for (let i = 1; i < many; i += 1) {
    const [x, y] = [x0 + ((x1 - x0) * i) / many, y0 + ((y1 - y0) * i) / many];
    bars.push(bar([x, y, z0], [x, y, z1], tread, 0.02));
  }
  if (tread > 0.1)
    for (const z of [z0, z1]) {
      bars.push(bar([x0, y0 + 0.8, z], [x1, y1 + 0.8, z], 0.028));
      bars.push(bar([x0, y0, z], [x0, y0 + 0.8, z], 0.03));
    }
  return bars;
};
/** An upright ladder, its rungs along the wall. */
const ladder = ([x0, x1]: Spot, [y0, y1]: Spot, z: number) => {
  const bars = [x0, x1].map((x) => bar([x, y0, z], [x, y1, z], 0.04));
  for (let y = y0 + 0.15; y < y1; y += 0.32)
    bars.push(bar([x0, y, z], [x1, y, z], 0.02));
  return bars;
};

/** The iron of each lot, in the line of the row. */
const platforms: Record<Lot, Landing[]> = {
  3: [4.55, 7.9, 10.8, 13.62].map((y, i) => ({
    x: [6.6, 11.2],
    y,
    out: 1,
    hole: i ? [8.45, 10.15, 0.34] : undefined,
  })),
  4: [5.05, 8.35, 11.45].map((y) => ({ x: [-0.25, 2.65], y, out: 0.68 })),
  5: [4.2, 8.05, 11.1].map((y) => ({ x: [-5.1, -3], y, out: 0.85 })),
};
const climbs: Record<Lot, Bar[]> = {
  3: [
    ...flight([8.1, 4.6], [10.1, 7.93], [0.38, 0.95], 0.235, 0.2),
    ...flight([8.1, 7.95], [10.1, 10.83], [0.38, 0.95], 0.235, 0.2),
    ...flight([8.1, 10.85], [10.1, 13.65], [0.38, 0.95], 0.235, 0.2),
    ...ladder([10.6, 11], [13.65, 16.2], 0.55),
  ],
  4: [
    ...flight([0.55, 5.1], [1.5, 8.35], [0.14, 0.6], 0.31, 0.022),
    ...flight([0.55, 8.4], [1.5, 11.45], [0.14, 0.6], 0.31, 0.022),
    ...ladder([2.1, 2.5], [11.5, 17.1], 0.55),
  ],
  5: [
    ...ladder([-3.4, -3.03], [2.95, 5.6], 0.93),
    ...flight([-4.4, 4.25], [-3.5, 8.05], [0.2, 0.7], 0.31, 0.022),
    ...flight([-4.4, 8.1], [-3.5, 11.1], [0.2, 0.7], 0.31, 0.022),
  ],
};
/** Rain pipes at the edges of the houses. */
export const PIPES: Record<Lot, number[]> = { 3: [], 4: [5.76], 5: [-1.12] };
/** The railing round the cellar stairs in the sidewalk before 13 and 11. */
const CELLAR = { x: [-4.55, -1] as Spot, z: [0.25, 1.4] as Spot, high: 1.26 };
const cellar = () => {
  const { x, z, high } = CELLAR;
  const bars: Bar[] = [];
  const pipe = (a: Point, b: Point) => bars.push(bar(a, b, 0.05));
  for (const y of [high, 0.3]) {
    pipe([x[0], y, z[1]], [-2.75, y, z[1]]);
    pipe([x[0], y, z[0]], [x[0], y, z[1]]);
  }
  for (const at of [x[0], -2.75]) pipe([at, 0, z[1]], [at, high, z[1]]);
  for (const at of [-2.6, x[1]]) pipe([at, 0, z[1]], [at, 0.94, z[1]]);
  for (const y of [0.94, 0.34]) {
    pipe([-2.6, y, z[1]], [x[1], y, z[1]]);
    pipe([x[1], y, z[0]], [x[1], y, z[1]]);
  }
  return bars;
};

/** Boards with lettering, square to the wall, in the line of the row. */
type Board = {
  lot: Lot;
  x: number;
  y: Spot;
  z: Spot;
  deep: number;
  draw: (pen: CanvasRenderingContext2D, w: number, h: number) => void;
};
const letters = (
  pen: CanvasRenderingContext2D,
  text: string,
  font: string,
  [x, y]: Spot,
  room: number,
  color = '#cfccc4'
) => {
  pen.font = font;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = color;
  pen.save();
  pen.translate(x, y);
  pen.scale(Math.min(3, room / pen.measureText(text).width), 1);
  pen.fillText(text, 0, 0);
  pen.restore();
};
const SLAB = '900 {}px "Rockwell", "Roboto Slab", "DejaVu Serif", serif';
const HAND =
  'italic 700 {}px "Brush Script MT", "DejaVu Serif", cursive, serif';
const PLAIN =
  '700 {}px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';
const sized = (font: string, size: number) => font.replace('{}', String(size));
/** A painted hand that points right, as on both cellar boards. */
const hand = (
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number
) => {
  pen.fillStyle = pen.strokeStyle = '#c4c1b8';
  // Cuff, fist with its fingers, and the finger that points.
  pen.fillRect(x - s, y - s * 0.26, s * 0.24, s * 0.56);
  pen.beginPath();
  pen.ellipse(
    x - s * 0.28,
    y + s * 0.03,
    s * 0.42,
    s * 0.27,
    0,
    0,
    Math.PI * 2
  );
  pen.fill();
  pen.lineCap = 'round';
  pen.lineWidth = s * 0.17;
  pen.beginPath();
  pen.moveTo(x - s * 0.3, y - s * 0.13);
  pen.lineTo(x + s * 0.92, y - s * 0.13);
  pen.stroke();
  pen.strokeStyle = '#2b2a28';
  pen.lineWidth = s * 0.05;
  pen.beginPath();
  for (const down of [0, 0.13]) {
    pen.moveTo(x - s * 0.2, y + s * down);
    pen.lineTo(x + s * 0.12, y + s * down);
  }
  pen.stroke();
};
const BOARDS: Board[] = [
  {
    lot: 4,
    x: 0.52,
    y: [3.2, 4],
    z: [0.2, 1.58],
    deep: 0.16,
    draw: (pen, w, h) => {
      pen.fillStyle = '#a19e96';
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = '#4d4b46';
      pen.fillRect(w * 0.035, h * 0.065, w * 0.93, h * 0.87);
      pen.fillStyle = '#6f6c66';
      pen.fillRect(w * 0.05, h * 0.09, w * 0.9, h * 0.82);
      // BELMONT stands on a low arch, its letters upright.
      const word = 'BELMONT';
      const font = sized(SLAB, h * 0.31);
      pen.font = font;
      const wide = [...word].map((l) => pen.measureText(l).width * 1.02);
      const all = wide.reduce((a, b) => a + b, 0);
      let x = 0;
      [...word].forEach((letter, i) => {
        const at = (x + wide[i]! / 2) / all;
        x += wide[i]!;
        const bend = (at - 0.5) * 2;
        letters(
          pen,
          letter,
          font,
          [w * (0.13 + 0.76 * at), h * (0.4 + 0.13 * bend * bend)],
          (wide[i]! / all) * w * 0.74,
          '#f4f1e8'
        );
      });
      letters(
        pen,
        'HOTEL',
        sized(SLAB, h * 0.38),
        [w / 2, h * 0.85],
        w * 0.74,
        '#f4f1e8'
      );
    },
  },
  {
    lot: 5,
    x: -2.8,
    y: [0.02, 1.24],
    z: [0.2, 1.36],
    deep: 0.04,
    draw: (pen, w, h) => {
      pen.fillStyle = '#272624';
      pen.fillRect(0, 0, w, h);
      letters(
        pen,
        'Bowery',
        sized(HAND, h * 0.17),
        [w * 0.55, h * 0.24],
        w * 0.72
      );
      letters(
        pen,
        'SUITS',
        sized(SLAB, h * 0.2),
        [w * 0.52, h * 0.47],
        w * 0.82
      );
      letters(
        pen,
        'Pants',
        sized(PLAIN, h * 0.1),
        [w * 0.25, h * 0.61],
        w * 0.32
      );
      hand(pen, w * 0.7, h * 0.58, w * 0.18);
      pen.fillStyle = '#55534e';
      pen.fillRect(w * 0.04, h * 0.67, w * 0.92, h * 0.012);
      letters(
        pen,
        'TAILOR',
        sized(PLAIN, h * 0.11),
        [w * 0.5, h * 0.79],
        w * 0.6,
        '#8f8c85'
      );
      letters(
        pen,
        'BARBER-SHOP',
        sized(PLAIN, h * 0.1),
        [w * 0.5, h * 0.92],
        w * 0.8,
        '#8f8c85'
      );
    },
  },
  {
    lot: 5,
    x: -4.5,
    y: [0.02, 1.24],
    z: [0.24, 1.36],
    deep: 0.04,
    draw: (pen, w, h) => {
      pen.fillStyle = '#2b2a28';
      pen.fillRect(0, 0, w, h);
      letters(
        pen,
        '15 Bowery',
        sized(HAND, h * 0.13),
        [w * 0.5, h * 0.17],
        w * 0.84
      );
      hand(pen, w * 0.55, h * 0.26, w * 0.2);
      ['Suits', 'Pants', 'Coats', 'Shoes'].forEach((word, i) =>
        letters(
          pen,
          word,
          sized(PLAIN, h * 0.085),
          [w * 0.6, h * (0.42 + i * 0.1)],
          w * 0.42,
          '#aaa79f'
        )
      );
      letters(
        pen,
        'TAILOR',
        sized(PLAIN, h * 0.1),
        [w * 0.52, h * 0.85],
        w * 0.62,
        '#aaa79f'
      );
      letters(
        pen,
        'CLEANER',
        sized(PLAIN, h * 0.09),
        [w * 0.52, h * 0.96],
        w * 0.7,
        '#aaa79f'
      );
    },
  },
];
/** The white cards of the two hotels, flat on the shop fronts. */
export const card =
  (lines: [string, string]) =>
  (pen: CanvasRenderingContext2D, w: number, h: number) => {
    pen.fillStyle = '#d3d0c8';
    pen.fillRect(0, 0, w, h);
    letters(
      pen,
      lines[0],
      sized(PLAIN, h * 0.32),
      [w / 2, h * 0.42],
      w * 0.86,
      '#62605b'
    );
    letters(
      pen,
      lines[1],
      sized(PLAIN, h * 0.32),
      [w / 2, h * 0.86],
      w * 0.7,
      '#62605b'
    );
  };

const ironOf = (lot: Lot) => [
  ...platforms[lot].flatMap(landing),
  ...climbs[lot],
];
const armsOf = (lot: Lot) =>
  lot === 4
    ? [
        bar([0.52, 4.24, 0], [0.52, 4.36, 1.85], 0.045),
        bar([0.52, 3.98, 0.45], [0.52, 4.27, 0.45], 0.02),
        bar([0.52, 3.98, 1.35], [0.52, 4.32, 1.35], 0.02),
      ]
    : [];

/** The outline round some points of the photo, wider by a few pixels. */
const outlineOf = (
  camera: PerspectiveCamera,
  corners: Point[],
  more: number
) => {
  const inFront = corners.filter(([x]) => x > camera.position.x + 1);
  if (inFront.length < corners.length) return [];
  const spots = corners
    .map((corner) => seenAt(camera, corner))
    .flatMap(([x, y]): Spot[] => [
      [x - more, y - more],
      [x + more, y - more],
      [x + more, y + more],
      [x - more, y + more],
    ])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Spot[]) => {
    const hull: Spot[] = [];
    for (const spot of list) {
      while (hull.length > 1) {
        const [a, b] = [hull.at(-2)!, hull.at(-1)!];
        if (
          (b[0] - a[0]) * (spot[1] - a[1]) - (b[1] - a[1]) * (spot[0] - a[0]) >
          0
        )
          break;
        hull.pop();
      }
      hull.push(spot);
    }
    return hull.slice(0, -1);
  };
  return [...half(spots), ...half(spots.reverse())];
};
const masksOf = (camera: PerspectiveCamera) => {
  const lots = [3, 4, 5] as const;
  const list = lots.flatMap((lot) => [
    ...[...climbs[lot], ...armsOf(lot)].map(({ from, to }) =>
      outlineOf(camera, [from, to], 3)
    ),
    // The far cage as a whole: its bars are finer than the photo.
    ...(lot === 3
      ? platforms[lot].map(({ x, y, out }) =>
          outlineOf(
            camera,
            x.flatMap((a) =>
              [y - 0.3, y + 1].flatMap((b): Point[] => [
                [a, b, 0],
                [a, b, out],
              ])
            ),
            3
          )
        )
      : []),
    ...platforms[lot].flatMap((one) => [
      // The slats as a whole, then each bar of the railing.
      outlineOf(
        camera,
        one.x.flatMap((x): Point[] => [
          [x, one.y, 0],
          [x, one.y, one.out],
        ]),
        4
      ),
      ...landing(one)
        .filter(({ to }) => to[1] > one.y + 0.05)
        .map(({ from, to }) => outlineOf(camera, [from, to], 2)),
    ]),
  ]);
  for (const { from, to } of cellar())
    list.push(outlineOf(camera, [from, to], 4));
  for (const { x, y, z } of BOARDS)
    list.push(
      outlineOf(
        camera,
        y.flatMap((b) => z.map((c): Point => [x, b, c])),
        9
      )
    );
  return list.filter((outline) => outline.length > 2);
};

/** What else stands before the houses. */
const OTHERS: Spot[][][] = [
  [
    // The passer-by and the car, the board, the man in the door, the sky.
    [
      [0, 585],
      [112, 640],
      [168, 755],
      [168, 905],
      [238, 912],
      [238, 1140],
      [0, 1140],
    ],
    [
      [362, 984],
      [664, 992],
      [662, 1070],
      [362, 1062],
    ],
    [
      [515, 1000],
      [515, 975],
      [535, 958],
      [550, 975],
      [550, 1000],
    ],
    [
      [369, 895],
      [378, 874],
      [398, 878],
      [402, 900],
      [414, 930],
      [414, 1000],
      [369, 1000],
    ],
    [
      [316, 408],
      [370, 456],
      [370, 566],
      [326, 540],
    ],
    [
      [286, 982],
      [312, 982],
      [312, 1052],
      [286, 1052],
    ],
    // Lamp, wires and sign rod of number 9.
    [
      [388, 700],
      [440, 700],
      [446, 782],
      [404, 782],
    ],
    [
      [395, 726],
      [560, 722],
      [560, 742],
      [395, 742],
    ],
    [
      [0, 0],
      [1000, 0],
      [1000, 22],
      [0, 22],
    ],
    // A window that looks along the street, beside the camera.
    [
      [0, 0],
      [104, 0],
      [104, 420],
      [0, 590],
    ],
  ],
  [
    [
      [0, 0],
      [312, 0],
      [312, 1100],
      [0, 1100],
    ],
    [
      [305, 850],
      [388, 846],
      [404, 900],
      [404, 1100],
      [305, 1100],
    ],
    [
      [368, 896],
      [456, 896],
      [456, 985],
      [368, 985],
    ],
    [
      [428, 862],
      [456, 862],
      [456, 985],
      [428, 985],
    ],
    [
      [314, 974],
      [590, 982],
      [590, 1050],
      [314, 1050],
    ],
    [
      [404, 584],
      [446, 616],
      [446, 694],
      [404, 660],
    ],
    [
      [452, 990],
      [470, 948],
      [488, 990],
    ],
    [
      [444, 776],
      [474, 776],
      [474, 802],
      [444, 802],
    ],
    [
      [0, 0],
      [1000, 0],
      [1000, 20],
      [0, 20],
    ],
  ],
];

/** The two photos, seen from the left foot of one lot. */
export const photosOf = (lot: Lot): Photo[] =>
  CAMERAS.map(({ id, at, known }, i) => ({
    id,
    start: [at[0] - LOTS[lot].left, at[1], at[2]],
    pairs: known.flatMap((x): Pair[] =>
      (
        [
          [x, 0.5, 0],
          [x, 4, 1.5],
          [x, 9, 0],
        ] as Point[]
      ).map((point) => ({
        at: [point[0] - LOTS[lot].left, point[1], point[2]],
        seen: seenAt(cameras[i]!, point),
      }))
    ),
    masks: [...OTHERS[i]!, ...masksOf(cameras[i]!)],
  }));

export type House = ReturnType<typeof maker>;
export type Card = { x: Spot; y: Spot; z: number; lines: [string, string] };
/** Wraps the walls in the photos and adds the iron and the lettered boards. */
export const finish = (
  kit: Kit,
  h: House,
  lot: Lot,
  cards: Card[] = [],
  more: BufferGeometry[] = []
) => {
  const { left } = LOTS[lot];
  const group: Group = house(kit, h, photosOf(lot));
  const put = (color: string, parts: BufferGeometry[]) => {
    if (!parts.length) return;
    group.add(
      new Mesh(
        mergeGeometries(
          parts.map((part) => (part.index ? part.toNonIndexed() : part))
        ),
        kit.plain(color)
      )
    );
  };
  const here = (bars: Bar[]) =>
    bars.map((one) => solid(one).translate(-left, 0, 0));
  put('#6a6863', [...here(ironOf(lot)), ...more]);
  put('#4a4844', [...here(armsOf(lot)), ...(lot === 5 ? here(cellar()) : [])]);
  // The dark way down to the cellar, in the sidewalk.
  if (lot === 5)
    put('#1d1c1b', [
      new BoxGeometry(1.45, 0.012, 1).translate(-1.83 - left, 0.008, 0.8),
    ]);
  const picture = (
    [w, high]: Spot,
    draw: Board['draw'],
    part: BufferGeometry
  ) => {
    const scale = 512 / Math.max(w, high);
    const [a, b] = [Math.round(w * scale), Math.round(high * scale)];
    const material = kit.plain('#ffffff');
    material.map = kit.drawn(a, b, (pen) => draw(pen, a, b));
    material.map.anisotropy = 8;
    group.add(new Mesh(part, material));
  };
  for (const { lot: whose, x, y, z, deep, draw } of BOARDS) {
    if (whose !== lot) continue;
    const at = [x - left, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2] as const;
    const size: Spot = [z[1] - z[0], y[1] - y[0]];
    put('#4a4844', [new BoxGeometry(deep, size[1], size[0]).translate(...at)]);
    for (const side of [-1, 1])
      picture(
        size,
        draw,
        new PlaneGeometry(...size)
          .rotateY((side * Math.PI) / 2)
          .translate(at[0] + side * (deep / 2 + 0.004), at[1], at[2])
      );
  }
  for (const { x, y, z, lines } of cards)
    picture(
      [x[1] - x[0], y[1] - y[0]],
      card(lines),
      new PlaneGeometry(x[1] - x[0], y[1] - y[0]).translate(
        (x[0] + x[1]) / 2,
        (y[0] + y[1]) / 2,
        z
      )
    );
  return group;
};

/** A sash window: opening, glass, meeting rail, stiles and a sill. */
export const sash = (
  h: House,
  [x0, x1]: Spot,
  [foot, spring, top]: [number, number, number],
  { tint = 84, wall = 100, deep = 0.2, hidden = false, blind = 0 } = {}
) => {
  const hole =
    top > spring
      ? arched(x0, x1, foot, spring, top)
      : block([x0, x1], [foot, top]).reverse();
  const mid = foot + (top - foot) * 0.5;
  const wood: Look = { hidden, tint: 120 };
  h.openings.push(hole);
  h.reveal(hole, [-deep, 0], { hidden, tint: wall * 0.8 });
  h.face(hole, -deep, { hidden, tint });
  // A roller blind behind the glass, for windows that no photo shows well.
  if (blind)
    h.face(
      block([x0 + 0.05, x1 - 0.05], [top - (top - foot) * blind, spring]),
      -deep + 0.006,
      { hidden: true, tint: 148 }
    );
  const low = -deep + 0.03;
  h.box([x0, x0 + 0.05], [foot, spring], [-deep, low + 0.02], wood);
  h.box([x1 - 0.05, x1], [foot, spring], [-deep, low + 0.02], wood);
  h.box(
    [x0 + 0.05, x1 - 0.05],
    [mid - 0.03, mid + 0.03],
    [-deep, low + 0.02],
    wood
  );
  h.box([x0 + 0.05, x1 - 0.05], [foot, foot + 0.07], [-deep, low], wood);
  h.box([x0 - 0.1, x1 + 0.1], [foot - 0.14, foot], [0, 0.1], {
    hidden,
    tint: wall * 1.1,
  });
};

/** A framed light or panel in a shop front that stands at z. */
export const light = (
  h: House,
  x: Spot,
  y: Spot,
  z: number,
  {
    lights = 1,
    bar: wide = 0.07,
    tint = 50,
    wood = 70,
    deep = 0.06,
    hidden = false,
  } = {}
) => {
  const holes: Spot[][] = [];
  const room = (x[1] - x[0] - wide) / lights;
  for (let i = 0; i < lights; i += 1) {
    const a = x[0] + wide + i * room;
    const hole = block([a, a + room - wide], [y[0] + wide, y[1] - wide]);
    holes.push(hole.reverse());
    h.face(hole, z - deep, { tint, hidden });
  }
  h.slab(block(x, y), [z - deep, z + 0.03], { tint: wood, hidden }, holes);
};

/** Side walls, back and roof. */
export const shell = (h: House, wide: number, top: number, deep = 12) => {
  const look = { hidden: true, tint: 84 };
  h.box([0, 0.02], [0, top], [-deep, -0.01], look);
  h.box([wide - 0.02, wide], [0, top], [-deep, -0.01], look);
  h.box([0, wide], [0, top], [-deep, 0.02 - deep], look);
  h.box([0, wide], [top - 0.1, top], [-deep, 0], { hidden: true, tint: 58 });
};
