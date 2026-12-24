/**
 * 15, 17, 19 and 21 Bowery (block 289, lots 6 to 9) stand in one row and share
 * seven photos, taken along the row at a steep angle. All is measured in one
 * line: x = 0 is the left edge of number 21, its front stands 0.3 m further
 * out. Here are the cameras, the iron and the signs, which are masked in the
 * photos and built as solid parts, and what the four houses have in common.
 */
import {
  BoxGeometry,
  type BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Path,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from '../page.ts';
import {
  arched,
  block,
  type Look,
  maker,
  points,
  type Spot,
} from '../parts.ts';
import { wrap } from '../wrap.ts';
import type { Pair, Photo } from '../projector.ts';

export type Point = [number, number, number];
export type House = ReturnType<typeof maker>;
export type Lot = 6 | 7 | 8 | 9;
type Name = '04' | '05' | '06' | '07' | '08' | '10';

/**
 * Place, yaw to the right, pitch, roll, focal length: solved together with
 * 60 points of all houses, most within 3 of 1000. Number 21 has its own set:
 * the photos show it half a metre wider than the map does.
 */
const CAMERAS: Record<'near' | 'far', Partial<Record<Name, number[]>>> = {
  near: {
    '07': [-5.6048, 1.579, 3.271, 1.4981, 0.1294, -0.0101, 1434.1883],
    '08': [-13.2418, 1.6197, 2.8445, 1.4681, 0.1255, -0.0141, 1412.1054],
    '10': [-17.8334, 1.4417, 4.4446, 1.2485, 0.0729, -0.0161, 1413.4651],
  },
  far: {
    '04': [22.893, 1.4499, 3.3336, 1.4894, 0.0913, 0.0134, 1370.9123],
    '05': [13.3958, 1.2755, 3.4481, 1.4012, 0.1075, -0.0324, 1388.677],
    '06': [7.575, 1.4468, 3.2889, 1.4081, 0.1003, -0.0013, 1371.5872],
    '07': [-5.9019, 1.5537, 3.4252, 1.4936, 0.1308, -0.0114, 1435.0088],
  },
};
/** Left foot of each front, its width, and the photos that show it. */
export const LOTS: Record<
  Lot,
  { at: Point; width: number; set: 'near' | 'far'; photos: Name[] }
> = {
  9: { at: [0, 0, 0.3], width: 9.36, set: 'near', photos: ['07', '08', '10'] },
  8: { at: [9.36, 0, 0], width: 10.38, set: 'far', photos: ['06', '07', '05'] },
  7: { at: [19.74, 0, 0], width: 9.26, set: 'far', photos: ['05', '06'] },
  6: { at: [29, 0, 0], width: 8.05, set: 'far', photos: ['04', '05'] },
};
const cameraOf = (lot: Lot, name: Name) => {
  const [x, y, z, yaw, pitch, roll, focal] = (CAMERAS[LOTS[lot].set][name] ??
    CAMERAS.far[name])!;
  const camera = new PerspectiveCamera(
    (2 * Math.atan(750 / focal!) * 180) / Math.PI,
    2 / 3,
    0.3,
    500
  );
  camera.position.set(x!, y!, z!);
  camera.rotation.set(pitch!, -yaw!, roll!, 'YXZ');
  camera.updateMatrixWorld(true);
  return camera;
};
/** Where a photo shows a place of a lot, or nothing if it lies behind. */
const seenAt = (camera: PerspectiveCamera, lot: Lot, at: Point) => {
  const point = new Vector3(...at).add(new Vector3(...LOTS[lot].at));
  if (point.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.4) return;
  point.project(camera);
  return [((point.x + 1) / 2) * 1000, ((1 - point.y) / 2) * 1500] as Spot;
};

/** A straight bar between two points, of some width and height. */
export type Bar = { from: Point; to: Point; wide: number; thick: number };
export const bar = (
  from: Point,
  to: Point,
  wide = 0.03,
  thick = wide
): Bar => ({
  from,
  to,
  wide,
  thick,
});
const solid = ({ from, to, wide, thick }: Bar): BufferGeometry => {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.clone().sub(a);
  const long = way.length();
  way.normalize();
  const side =
    Math.abs(way.y) > 0.95
      ? new Vector3(1, 0, 0)
      : new Vector3(0, 1, 0).cross(way).normalize();
  const up = way.clone().cross(side);
  return new BoxGeometry(wide, thick, long).applyMatrix4(
    new Matrix4()
      .makeBasis(side, up, way)
      .setPosition(a.add(b).multiplyScalar(0.5))
  );
};
/** A ring of iron: the scrolls of a railing. */
const scroll = (x: number, y: number, z: number, r: number) =>
  Array.from({ length: 9 }, (_, i) => {
    const at = (k: number): Point => {
      const [turn, far] = [(k / 9) * Math.PI * 3, r * (1 - k * 0.085)];
      return [x + far * Math.cos(turn), y + far * Math.sin(turn), z];
    };
    return bar(at(i), at(i + 1), 0.018);
  });

type Landing = {
  x: Spot;
  y: number;
  out: number;
  /** Hole for the stairs, between these x. */
  hole?: Spot;
  /** Height of the railing, and its scrolls instead of plain bars. */
  rail?: number;
  isCurled?: boolean;
  /** Slats across, square to the wall. */
  isAcross?: boolean;
};
export const landing = ({
  x: [x0, x1],
  y,
  out,
  hole,
  rail = 0.85,
  isCurled,
  isAcross,
}: Landing) => {
  const bars: Bar[] = [];
  for (const z of [0.06, out])
    bars.push(bar([x0, y, z], [x1, y, z], 0.03, 0.09));
  if (isAcross)
    for (let x = x0 + 0.06; x < x1; x += 0.13)
      bars.push(bar([x, y + 0.03, 0.02], [x, y + 0.03, out], 0.07, 0.012));
  else
    for (let z = 0.13; z < out - 0.03; z += 0.08)
      for (const [a, b] of hole && z > 0.2
        ? [
            [x0, hole[0]],
            [hole[1], x1],
          ]
        : [[x0, x1]])
        bars.push(bar([a!, y + 0.03, z], [b!, y + 0.03, z], 0.036, 0.012));
  const many = Math.max(2, Math.round((x1 - x0) / 1.05));
  for (let i = 0; i <= many; i += 1) {
    const x = x0 + ((x1 - x0) * i) / many;
    if (!hole || x < hole[0] || x > hole[1])
      bars.push(bar([x, y - 0.01, 0], [x, y - 0.01, out], 0.04));
    if (i % 2 === 0)
      bars.push(bar([x, y - 0.42, 0.01], [x, y - 0.03, out * 0.8], 0.03));
  }
  for (const high of [rail, 0.12]) {
    bars.push(bar([x0, y + high, out], [x1, y + high, out], 0.032));
    for (const x of [x0, x1])
      bars.push(bar([x, y + high, 0], [x, y + high, out], 0.032));
  }
  if (isCurled)
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.4) {
      bars.push(...scroll(x, y + 0.3, out, 0.14));
      bars.push(...scroll(x, y + 0.62, out, 0.12));
      bars.push(bar([x + 0.2, y, out], [x + 0.2, y + rail, out], 0.016));
    }
  else
    for (let x = x0 + 0.14; x < x1; x += 0.14)
      bars.push(bar([x, y, out], [x, y + rail, out], 0.014));
  for (const x of [x0, x1]) {
    bars.push(bar([x, y - 0.04, out], [x, y + rail + 0.05, out], 0.045));
    for (let z = 0.16; z < out - 0.05; z += 0.14)
      bars.push(bar([x, y, z], [x, y + rail, z], 0.014));
  }
  return bars;
};
/** Stairs along the wall between two strings, with hand rails. */
export const flight = (
  [x0, y0]: Spot,
  [x1, y1]: Spot,
  [z0, z1]: Spot,
  step = 0.24
) => {
  const bars = [z0, z1].flatMap((z) => [
    bar([x0, y0, z], [x1, y1, z], 0.03, 0.13),
    bar([x0, y0 + 0.8, z], [x1, y1 + 0.8, z], 0.026),
    bar([x0, y0, z], [x0, y0 + 0.8, z], 0.026),
    bar([x1, y1, z], [x1, y1 + 0.8, z], 0.026),
  ]);
  const many = Math.max(
    Math.round(Math.abs(y1 - y0) / step),
    Math.round(Math.abs(x1 - x0) / 0.28)
  );
  for (let i = 1; i < many; i += 1) {
    const [x, y] = [x0 + ((x1 - x0) * i) / many, y0 + ((y1 - y0) * i) / many];
    bars.push(bar([x, y, z0], [x, y, z1], 0.17, 0.02));
  }
  return bars;
};
/** An upright ladder, its rungs along the wall. */
export const ladder = ([x0, x1]: Spot, [y0, y1]: Spot, z: number) => {
  const bars = [x0, x1].map((x) => bar([x, y0, z], [x, y1, z], 0.045));
  for (let y = y0 + 0.15; y < y1; y += 0.32)
    bars.push(bar([x0, y, z], [x1, y, z], 0.022));
  return bars;
};

/** The iron of each lot, from its own left foot. */
const IRON: Record<Lot, Bar[]> = {
  9: [
    ...landing({ x: [2, 7.4], y: 5.2, out: 0.67, hole: [5.2, 6.6] }),
    ...landing({ x: [2, 7.4], y: 8.5, out: 0.67, hole: [3.4, 4.8] }),
    ...landing({ x: [2, 7.4], y: 11.05, out: 0.67 }),
    ...flight([4.7, 8.5], [6.4, 5.25], [0.24, 0.62]),
    ...flight([3.4, 11.05], [4.7, 8.55], [0.24, 0.62]),
    ...flight([6.6, 5.2], [7.7, 3.95], [0.24, 0.62]),
    // The bridge in front of the shop's cornice, on to number 19.
    ...landing({
      x: [6.2, 9.36],
      y: 3.95,
      out: 0.82,
      rail: 0.8,
      isAcross: true,
    }).filter(({ from, to }) => !(to[1] - from[1] > 0.7 && from[2] < 0.8)),
  ],
  8: [
    ...landing({
      x: [0, 1.6],
      y: 3.85,
      out: 1.05,
      rail: 0.8,
      isAcross: true,
    }).filter(({ from, to }) => !(to[1] - from[1] > 0.7 && from[2] < 1)),
    ...flight([2.7, 3.05], [7.3, 4.45], [0.45, 1.05]),
    ...landing({ x: [7.3, 9], y: 4.45, out: 1.05, isCurled: true }),
    ...landing({
      x: [4.2, 7.9],
      y: 7.45,
      out: 0.8,
      isCurled: true,
      hole: [5.9, 7.3],
    }),
    ...landing({ x: [4.2, 7.9], y: 10.05, out: 0.8, hole: [4.7, 6.1] }),
    ...landing({ x: [4.2, 7.9], y: 12.65, out: 0.8 }),
    ...flight([5.9, 10.05], [7.2, 7.5], [0.3, 0.74]),
    ...flight([4.8, 12.65], [6.1, 10.1], [0.3, 0.74]),
    ...ladder([7.4, 7.75], [4.5, 7.45], 0.7),
  ],
  7: [],
  6: [
    ...landing({ x: [1.9, 5.3], y: 6.2, out: 0.8 }),
    ...landing({ x: [1.9, 5.3], y: 8.55, out: 0.8, hole: [3.5, 4.8] }),
    ...landing({ x: [1.9, 5.3], y: 10.75, out: 0.8, hole: [2.3, 3.6] }),
    ...flight([3.5, 8.55], [4.75, 6.25], [0.3, 0.74]),
    ...flight([2.3, 10.75], [3.6, 8.6], [0.3, 0.74]),
    ...ladder([5.35, 5.7], [2.9, 7.1], 0.62),
    ...ladder([2.2, 2.55], [10.8, 14.2], 0.52),
  ],
};
/** Window guards with scrolls before the second floor of number 19. */
for (const [a, b] of [
  [1.9, 5.5],
  [5.95, 7.2],
] as const) {
  for (const y of [4.62, 5.45])
    IRON[8].push(bar([a, y, 0.2], [b, y, 0.2], 0.034));
  for (let x = a + 0.18; x < b; x += 0.36) {
    IRON[8].push(...scroll(x, 4.86, 0.2, 0.15), ...scroll(x, 5.22, 0.2, 0.13));
    IRON[8].push(bar([x + 0.18, 4.6, 0.2], [x + 0.18, 5.45, 0.2], 0.016));
  }
}

type Draw = (pen: CanvasRenderingContext2D, w: number, h: number) => void;
/** What a sign shows: drawn, or cut from a photo between four corners. */
export type Picture =
  Draw | { photo: Name; corners: [Spot, Spot, Spot, Spot]; gain?: number };
type Board = {
  x: number;
  y: Spot;
  z: Spot;
  deep: number;
  shows: Picture;
  /** Height of the arm that carries it. */
  arm?: number;
};
export const SANS =
  '"Liberation Sans Narrow", "Arial Narrow", Arial, sans-serif';
type Line = {
  text: string;
  /** Middle, foot and height of its letters, as shares of the picture. */
  at: [number, number, number];
  wide: number;
  tint?: string;
  /** How far the ends hang below the middle, as a share of the height. */
  arch?: number;
  font?: string;
};
/** Letters of a set width, straight or on an arch. */
export const words =
  (ground: string, lines: Line[], border?: string): Draw =>
  (pen, w, h) => {
    pen.fillStyle = ground;
    pen.fillRect(0, 0, w, h);
    if (border) {
      pen.strokeStyle = border;
      pen.lineWidth = h * 0.02;
      pen.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    }
    pen.textBaseline = 'alphabetic';
    for (const {
      text,
      at,
      wide,
      tint = '#c9c6bd',
      arch = 0,
      font = SANS,
    } of lines) {
      pen.font = `700 ${(at[2] * h) / 0.72}px ${font}`;
      pen.fillStyle = tint;
      const sizes = [...text].map((letter) => pen.measureText(letter).width);
      const all = sizes.reduce((a, b) => a + b, 0);
      const scale = (wide * w) / all;
      let x = -all / 2;
      [...text].forEach((letter, i) => {
        const middle = x + sizes[i]! / 2;
        x += sizes[i]!;
        pen.save();
        pen.translate(
          at[0] * w + middle * scale,
          at[1] * h + arch * h * (middle / (all / 2)) ** 2
        );
        pen.rotate(
          Math.atan((arch * h * 4 * middle) / (all * all * scale)) || 0
        );
        pen.scale(scale, 1);
        pen.fillText(letter, -sizes[i]! / 2, 0);
        pen.restore();
      });
    }
  };

const BOARDS: Record<Lot, Board[]> = {
  9: [
    {
      x: 1.43,
      y: [2.71, 3.2],
      z: [0.09, 0.79],
      deep: 0.05,
      arm: 3.24,
      shows: {
        photo: '07',
        corners: [
          [36, 625],
          [175, 619],
          [175, 715],
          [31, 719],
        ],
      },
    },
    // The board of the cellar hatch.
    {
      x: 1.36,
      y: [0.58, 1.14],
      z: [0.14, 1.02],
      deep: 0.05,
      shows: {
        photo: '07',
        corners: [
          [43, 1003],
          [208, 1003],
          [208, 1097],
          [39, 1093],
        ],
      },
    },
  ],
  8: [
    {
      x: 9.2,
      y: [3.15, 3.77],
      z: [0.72, 1.86],
      deep: 0.16,
      arm: 3.95,
      shows: {
        photo: '05',
        corners: [
          [63, 317],
          [296, 273],
          [296, 414],
          [59, 447],
        ],
      },
    },
    {
      x: 9.2,
      y: [2.64, 3.11],
      z: [0.8, 1.79],
      deep: 0.03,
      shows: {
        photo: '05',
        corners: [
          [82, 469],
          [295, 443],
          [293, 552],
          [81, 581],
        ],
      },
    },
    // Before the cellar of the barber.
    {
      x: 3.3,
      y: [0.5, 1.02],
      z: [0.3, 1.36],
      deep: 0.04,
      shows: (pen, w, h) =>
        words(
          '#7d7a73',
          [
            {
              text: 'BARBER SHOP',
              at: [0.5, 0.45, 0.28],
              wide: 0.86,
              tint: '#33312e',
            },
            {
              text: 'HAIRCUT 20',
              at: [0.5, 0.88, 0.26],
              wide: 0.72,
              tint: '#33312e',
            },
          ],
          '#4b4944'
        )(pen, w, h),
    },
    // Rooms, in the hotel's entry.
    {
      x: 8.6,
      y: [1.85, 2.68],
      z: [-0.5, 0.12],
      deep: 0.03,
      shows: (pen, w, h) =>
        words(
          '#bdbab1',
          [...'ROOMS'].map((text, i) => ({
            text,
            at: [0.5, 0.2 + i * 0.187, 0.14],
            wide: 0.3,
            tint: '#33312e',
          })),
          '#6b6963'
        )(pen, w, h),
    },
  ],
  7: [
    {
      x: 0.75,
      y: [2.88, 3.48],
      z: [0.75, 2.07],
      deep: 0.18,
      arm: 4.05,
      shows: (pen, w, h) => {
        words('#3d3b38', [
          { text: 'HOMER', at: [0.5, 0.46, 0.3], wide: 0.74, tint: '#d2cfc6' },
          { text: 'HOTEL', at: [0.5, 0.86, 0.3], wide: 0.84, tint: '#d2cfc6' },
        ])(pen, w, h);
        pen.strokeStyle = '#bdbab1';
        pen.lineWidth = h * 0.03;
        pen.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
      },
    },
  ],
  6: [],
};
const armOf = ({ x, y, z, arm }: Board): Bar[] =>
  arm
    ? [
        bar([x, arm, 0], [x, arm, z[1] + 0.05], 0.035),
        bar([x, arm + 0.55, 0], [x, arm, z[1]], 0.014),
        bar([x, arm, z[0] + 0.1], [x, y[1], z[0] + 0.1], 0.02),
        bar([x, arm, z[1] - 0.1], [x, y[1], z[1] - 0.1], 0.02),
      ]
    : [];

const hullOf = (points: Spot[]) => {
  const list = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: Spot[]) => {
    const line: Spot[] = [];
    for (const p of from) {
      for (; line.length > 1; line.pop()) {
        const [a, b] = [line.at(-2)!, line.at(-1)!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0)
          break;
      }
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...half(list), ...half(list.toReversed())];
};
const outline = (
  camera: PerspectiveCamera,
  lot: Lot,
  points: Point[],
  wider: number
) => {
  const seen = points.flatMap((at) => {
    const spot = seenAt(camera, lot, at);
    return spot ? [spot] : [];
  });
  if (seen.length < points.length) return [];
  return hullOf(
    seen.flatMap(([x, y]): Spot[] =>
      [0, 1, 2, 3, 4, 5].map((k) => [
        x + wider * Math.cos((k * Math.PI) / 3),
        y + wider * Math.sin((k * Math.PI) / 3),
      ])
    )
  );
};
/** The iron and signs of all four houses, as one photo shows them. */
const masksOf = (name: Name) => {
  const list: Spot[][] = [];
  for (const lot of [6, 7, 8, 9] as const) {
    const { set } = LOTS[lot];
    if (!CAMERAS[set][name]) continue;
    const camera = cameraOf(lot, name);
    for (const { from, to } of IRON[lot])
      list.push(outline(camera, lot, [from, to], 2));
    for (const board of BOARDS[lot]) {
      const { x, y, z } = board;
      list.push(
        outline(
          camera,
          lot,
          y.flatMap((b) => z.map((c): Point => [x, b, c])),
          9
        ),
        ...armOf(board).map(({ from, to }) =>
          outline(camera, lot, [from, to], 3)
        )
      );
    }
  }
  return list.filter((one) => one.length > 2);
};

/** People, the surveyor's board, the railway and signs as the photos show them. */
const EDGE: Spot[][] = [
  [
    [0, 0],
    [1000, 0],
    [1000, 24],
    [0, 24],
  ],
  [
    [0, 0],
    [14, 0],
    [14, 1500],
    [0, 1500],
  ],
];
const OTHERS: Partial<Record<Name, Spot[][]>> = {
  '04': [
    [
      [160, 850],
      [200, 842],
      [250, 860],
      [300, 890],
      [292, 960],
      [265, 1010],
      [275, 1110],
      [170, 1110],
      [150, 1000],
      [140, 900],
    ],
    [
      [300, 885],
      [432, 890],
      [432, 1060],
      [300, 1060],
    ],
    [
      [314, 975],
      [592, 982],
      [592, 1050],
      [314, 1045],
    ],
    // The iron stairs of number 13, and what lies behind them.
    [
      [296, 0],
      [1000, 0],
      [1000, 1500],
      [320, 1500],
      [300, 640],
    ],
  ],
  '05': [
    [
      [0, 740],
      [30, 715],
      [90, 712],
      [150, 733],
      [178, 765],
      [172, 792],
      [240, 838],
      [266, 900],
      [266, 1060],
      [255, 1500],
      [0, 1500],
    ],
    [
      [262, 1010],
      [262, 880],
      [275, 850],
      [290, 840],
      [320, 842],
      [322, 885],
      [332, 960],
      [332, 1150],
      [255, 1150],
    ],
    [
      [412, 972],
      [724, 980],
      [724, 1055],
      [412, 1040],
    ],
    [
      [540, 885],
      [650, 885],
      [650, 985],
      [540, 985],
    ],
    // Both hotel signs, the neon sign and their arms.
    [
      [52, 312],
      [300, 268],
      [320, 268],
      [320, 444],
      [55, 455],
    ],
    [
      [76, 463],
      [300, 438],
      [300, 558],
      [76, 586],
    ],
    [
      [195, 560],
      [297, 476],
      [380, 463],
      [442, 478],
      [474, 520],
      [474, 592],
      [440, 612],
      [225, 630],
      [196, 618],
    ],
    [
      [10, 208],
      [330, 228],
      [330, 248],
      [10, 236],
    ],
    [
      [28, 290],
      [325, 232],
      [325, 250],
      [28, 304],
    ],
    [
      [295, 388],
      [470, 358],
      [470, 378],
      [295, 410],
    ],
    [
      [235, 610],
      [430, 610],
      [430, 648],
      [235, 668],
    ],
    // The flat board of the hotel, which the photo cuts.
    [
      [10, 520],
      [84, 545],
      [84, 712],
      [10, 700],
    ],
    [
      [448, 100],
      [560, 100],
      [610, 600],
      [560, 700],
      [528, 600],
    ],
  ],
  '06': [
    [
      [0, 700],
      [60, 672],
      [110, 668],
      [160, 690],
      [195, 760],
      [212, 830],
      [205, 900],
      [220, 1010],
      [218, 1085],
      [190, 1500],
      [0, 1500],
    ],
    [
      [255, 960],
      [258, 845],
      [283, 830],
      [283, 790],
      [300, 780],
      [332, 788],
      [352, 850],
      [372, 960],
      [352, 1060],
      [338, 1150],
      [282, 1150],
    ],
    [
      [345, 850],
      [352, 825],
      [375, 820],
      [400, 800],
      [438, 802],
      [452, 850],
      [478, 900],
      [474, 1135],
      [398, 1135],
      [355, 1040],
    ],
    [
      [392, 978],
      [1000, 988],
      [1000, 1055],
      [392, 1048],
    ],
    [
      [412, 603],
      [544, 598],
      [547, 682],
      [412, 684],
    ],
    [
      [418, 682],
      [539, 680],
      [539, 745],
      [418, 747],
    ],
    [
      [533, 672],
      [592, 672],
      [600, 700],
      [598, 742],
      [533, 742],
    ],
    [
      [368, 562],
      [550, 577],
      [550, 594],
      [368, 602],
    ],
    [
      [300, 330],
      [352, 366],
      [402, 380],
      [416, 470],
      [432, 520],
      [430, 544],
      [395, 518],
      [350, 508],
      [300, 480],
    ],
    [
      [245, 24],
      [360, 24],
      [350, 95],
      [280, 110],
      [245, 60],
    ],
    [
      [360, 358],
      [412, 370],
      [442, 520],
      [438, 550],
      [360, 522],
    ],
    // Loose cloth and wires at the drinks stand.
    [
      [10, 480],
      [92, 480],
      [98, 560],
      [70, 690],
      [10, 690],
    ],
  ],
  '07': [
    [
      [240, 1190],
      [240, 930],
      [262, 875],
      [272, 856],
      [330, 856],
      [362, 920],
      [362, 1000],
      [370, 1060],
      [330, 1200],
    ],
    [
      [298, 992],
      [1000, 1022],
      [1000, 1085],
      [298, 1065],
    ],
    [
      [405, 905],
      [452, 912],
      [482, 1005],
      [405, 1005],
    ],
    // The braces of the lowest stairs, and the pale end of the iron beam.
    [
      [190, 180],
      [300, 24],
      [430, 24],
      [430, 390],
      [330, 420],
      [260, 640],
      [215, 600],
    ],
  ],
  '08': [
    [
      [385, 1005],
      [1000, 1022],
      [1000, 1080],
      [385, 1060],
    ],
    [
      [285, 668],
      [438, 668],
      [438, 768],
      [285, 768],
    ],
    [
      [465, 24],
      [600, 24],
      [600, 700],
      [560, 700],
      [485, 280],
    ],
  ],
  '10': [
    [
      [420, 235],
      [600, 380],
      [700, 480],
      [800, 580],
      [850, 600],
      [1000, 600],
      [1000, 0],
      [300, 0],
    ],
    [
      [575, 662],
      [663, 660],
      [663, 722],
      [575, 724],
    ],
    [
      [430, 935],
      [745, 945],
      [745, 1100],
      [430, 1100],
    ],
    [
      [800, 805],
      [1000, 700],
      [1000, 1500],
      [700, 1500],
      [770, 920],
    ],
  ],
};

/** The photos of one lot, seen from its left foot. */
export const photosOf = (lot: Lot): Photo[] =>
  LOTS[lot].photos.map((name): Photo => {
    const camera = cameraOf(lot, name);
    const [x, y, z] = LOTS[lot].at;
    const start = camera.position.toArray() as Point;
    // Any places do: the camera is known, and is found again from them.
    const pairs = [100, 500, 900].flatMap((u) =>
      [200, 750, 1300].flatMap((v) =>
        [5, 15].map((far): Pair => {
          const way = new Vector3(u / 500 - 1, 1 - v / 750, 0.5)
            .unproject(camera)
            .sub(camera.position)
            .normalize()
            .multiplyScalar(far)
            .add(camera.position);
          return { at: [way.x - x, way.y - y, way.z - z], seen: [u, v] };
        })
      )
    );
    return {
      id: `nynyma_rec0040_1_00289_00${name}`,
      start: [start[0] - x, start[1] - y, start[2] - z],
      pairs,
      masks: [...EDGE, ...(OTHERS[name] ?? []), ...masksOf(name)],
    };
  });

/** Lays the piece of a photo between four corners flat. */
const flat =
  (
    image: HTMLImageElement,
    corners: [Spot, Spot, Spot, Spot],
    gain = 1
  ): Draw =>
  (pen, w, h) => {
    const k = image.naturalWidth / 1000;
    const from = document.createElement('canvas');
    Object.assign(from, {
      width: image.naturalWidth,
      height: image.naturalHeight,
    });
    const read = from.getContext('2d', { willReadFrequently: true })!;
    read.drawImage(image, 0, 0);
    const [a, b, c, d] = corners.map(([x, y]) => [x * k, y * k]) as Spot[];
    // The square to four corners, as a photo bends it.
    const [dx1, dx2, sx] = [
      b![0] - c![0],
      d![0] - c![0],
      a![0] - b![0] + c![0] - d![0],
    ];
    const [dy1, dy2, sy] = [
      b![1] - c![1],
      d![1] - c![1],
      a![1] - b![1] + c![1] - d![1],
    ];
    const whole = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / whole;
    const f = (dx1 * sy - sx * dy1) / whole;
    const row = [
      b![0] - a![0] + g * b![0],
      d![0] - a![0] + f * d![0],
      a![0],
      b![1] - a![1] + g * b![1],
      d![1] - a![1] + f * d![1],
      a![1],
    ];
    const { data, width } = read.getImageData(0, 0, from.width, from.height);
    const out = pen.createImageData(w, h);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1) {
        const [u, v] = [(x + 0.5) / w, (y + 0.5) / h];
        const deep = g * u + f * v + 1;
        const px = (row[0]! * u + row[1]! * v + row[2]!) / deep;
        const py = (row[3]! * u + row[4]! * v + row[5]!) / deep;
        const [ix, iy] = [Math.floor(px), Math.floor(py)];
        const [s, t] = [px - ix, py - iy];
        const at = (iy * width + ix) * 4;
        const grey =
          gain *
          ((data[at]! * (1 - s) + data[at + 4]! * s) * (1 - t) +
            (data[at + width * 4]! * (1 - s) + data[at + width * 4 + 4]! * s) *
              t);
        out.data.set([grey, grey, grey, 255], (y * w + x) * 4);
      }
    pen.putImageData(out, 0, 0);
  };

/** A picture that lies flat on the front, at z. */
export type Card = {
  x: Spot;
  y: Spot;
  z: number;
  /** A photo's name alone: what it shows at this very place. */
  shows: Picture | Name;
  /** Makes it darker, to meet what is round it. */
  gain?: number;
  /** Letters alone, on what lies behind them. */
  isClear?: boolean;
};
/**
 * A wall of drawn brick, in the tone of the photos: for walls that no photo
 * shows, or only through iron. `side` turns it to the left or right end.
 */
export type Brick = {
  outline: Spot[];
  holes?: Spot[][];
  tint: number;
  side?: { x: number; way: -1 | 1 };
};
const COURSE = 0.075;
const bricks =
  (tint: number): Draw =>
  (pen, w, h) => {
    let seed = 11;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const grey = (value: number) => {
      const v = Math.round(Math.max(0, Math.min(255, value)));
      return `rgb(${v},${v},${v})`;
    };
    pen.fillStyle = grey(tint * 1.05);
    pen.fillRect(0, 0, w, h);
    const [rows, many] = [32, 12];
    for (let row = 0; row < rows; row += 1)
      for (let i = -1; i <= many; i += 1) {
        const isEnd = row % 6 === 5;
        const wide = w / many / (isEnd ? 2 : 1);
        for (let k = 0; k < (isEnd ? 2 : 1); k += 1) {
          // The same brick at both edges, so that the picture repeats.
          const at = (i + (row % 2) * 0.5) * (w / many) + k * wide;
          if (at >= w || at + wide <= 0) continue;
          pen.fillStyle = grey(tint * (0.9 + 0.13 * random()));
          pen.fillRect(at + 1, (row * h) / rows + 1, wide - 2, h / rows - 2);
        }
      }
  };
/** Wraps the walls in the photos; adds the iron and the lettered boards. */
export const finish = (
  kit: Kit,
  h: House,
  lot: Lot,
  cards: Card[] = [],
  walls: Brick[] = [],
  front?: HTMLImageElement
) => {
  const photos = LOTS[lot].photos;
  const group: Group = wrap(kit, h.parts, photos.length, front);
  const put = (color: string, parts: BufferGeometry[]) => {
    if (parts.length)
      group.add(
        new Mesh(
          mergeGeometries(parts.map((part) => part.toNonIndexed())),
          kit.plain(color)
        )
      );
  };
  put('#4b4946', IRON[lot].map(solid));
  put('#33322f', BOARDS[lot].flatMap(armOf).map(solid));
  put(
    '#4a4844',
    BOARDS[lot].map(({ x, y, z, deep }) =>
      new BoxGeometry(deep, y[1] - y[0], z[1] - z[0]).translate(
        x,
        (y[0] + y[1]) / 2,
        (z[0] + z[1]) / 2
      )
    )
  );
  const picture = (
    [w, high]: Spot,
    shows: Picture,
    parts: BufferGeometry[],
    isClear = false
  ) => {
    const scale = 640 / Math.max(w, high);
    const [a, b] = [Math.round(w * scale), Math.round(high * scale)];
    const draw =
      typeof shows === 'function'
        ? shows
        : flat(
            kit.photo(photos.indexOf(shows.photo)).uniforms.photo!.value.image,
            shows.corners,
            shows.gain
          );
    const map = kit.drawn(a, b, (pen) => draw(pen, a, b));
    map.anisotropy = 8;
    group.add(
      new Mesh(
        mergeGeometries(parts),
        new MeshBasicMaterial({ map, transparent: isClear })
      )
    );
  };
  for (const { x, y, z, deep, shows } of BOARDS[lot])
    picture(
      [z[1] - z[0], y[1] - y[0]],
      shows,
      [-1, 1].map((side) =>
        new PlaneGeometry(z[1] - z[0], y[1] - y[0])
          .rotateY((side * Math.PI) / 2)
          .translate(
            x + side * (deep / 2 + 0.004),
            (y[0] + y[1]) / 2,
            (z[0] + z[1]) / 2
          )
      )
    );
  for (const { outline: edge, holes = [], tint, side } of walls) {
    const shape = new Shape(points(edge));
    shape.holes = holes.map((hole) => new Path(points(hole)));
    const part = new ShapeGeometry(shape);
    if (side) part.rotateY((side.way * Math.PI) / 2).translate(side.x, 0, 0);
    const map = kit.drawn(768, 768, (pen) => bricks(tint)(pen, 768, 768));
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(1 / (12 * 0.21), 1 / (32 * COURSE));
    map.anisotropy = 8;
    group.add(new Mesh(part, new MeshBasicMaterial({ map })));
  }
  for (const { x, y, z, shows: what, gain, isClear } of cards) {
    const shows: Picture =
      typeof what === 'string'
        ? {
            photo: what,
            gain,
            corners: [
              [x[0], y[1]],
              [x[1], y[1]],
              [x[1], y[0]],
              [x[0], y[0]],
            ].map(([a, b]) =>
              seenAt(cameraOf(lot, what), lot, [a!, b!, z])!
            ) as [Spot, Spot, Spot, Spot],
          }
        : what;
    picture(
      [x[1] - x[0], y[1] - y[0]],
      shows,
      [
        new PlaneGeometry(x[1] - x[0], y[1] - y[0]).translate(
          (x[0] + x[1]) / 2,
          (y[0] + y[1]) / 2,
          z
        ),
      ],
      isClear
    );
  }
  return group;
};

/** The fronts that an image model made; `trial/look.ts` serves no store yet. */
const FRONTS = '/@fs/root/street-view-store/1940s-street-view/restored';
/** Nothing outside a browser: `trial/bake.ts` also reads the models in Node. */
export const frontPicture = async (name: string) => {
  if (typeof document === 'undefined') return undefined;
  const image = new Image();
  image.src = `${FRONTS}/${name}.jpg`;
  await image.decode();
  return image;
};
/** A window that is one pane set back, as the front picture shows it. */
export const framed = (
  h: House,
  hole: Spot[],
  look: Look,
  { deep = 0.2, wall = 120 } = {}
) => {
  h.openings.push(hole);
  h.reveal(hole, [-deep, 0], { hidden: true, tint: wall * 0.7 });
  h.face(hole, -deep, { hidden: true, ...look });
};

/** A sash window: opening, two sashes of two panes, a stone sill. */
export const sash = (
  h: House,
  [x0, x1]: Spot,
  [foot, spring, top]: [number, number, number],
  {
    wall = 120,
    deep = 0.2,
    shade = 0,
    wood = 130,
    glass = 58,
    sill = true,
  } = {}
) => {
  const hole =
    top > spring
      ? arched(x0, x1, foot, spring, top)
      : block([x0, x1], [foot, top]).reverse();
  h.openings.push(hole);
  const own = (tint: number): Look => ({ hidden: true, tint });
  h.reveal(hole, [-deep, 0], own(wall * 0.75));
  const mid = foot + (top - foot) * 0.5;
  const pane = (y0: number, y1: number, z: number, tint: number) =>
    h.face(block([x0, x1], [y0, y1]), z, own(tint));
  const light = Math.max(shade * (top - foot), 0);
  if (light) pane(top - light, top, -deep, 158);
  pane(foot, top - light, -deep, glass);
  const front = -deep + 0.035;
  const middle = (x0 + x1) / 2;
  for (const [a, b] of [
    [x0, x0 + 0.055],
    [x1 - 0.055, x1],
    [middle - 0.014, middle + 0.014],
  ] as Spot[])
    h.box([a, b], [foot, top], [-deep, front], own(wood));
  for (const [a, b] of [
    [foot, foot + 0.08],
    [mid - 0.03, mid + 0.03],
    [top - 0.06, top],
  ] as Spot[])
    h.box([x0 + 0.05, x1 - 0.05], [a, b], [-deep, front + 0.004], own(wood));
  if (sill)
    h.box([x0 - 0.12, x1 + 0.12], [foot - 0.15, foot], [0, 0.1], {
      tint: wall * 0.95,
      hidden: wall < 190,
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
    hidden = true,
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
export const shell = (
  h: House,
  wide: number,
  top: number,
  { deep = 12, left = 96 } = {}
) => {
  const look = { hidden: true, tint: 96 };
  h.box([0, 0.02], [0, top], [-deep, -0.01], { hidden: true, tint: left });
  h.box([wide - 0.02, wide], [0, top], [-deep, -0.01], look);
  h.box([0, wide], [0, top], [-deep, 0.02 - deep], look);
  h.box([0, wide], [top - 0.1, top], [-deep, 0], { hidden: true, tint: 58 });
};
