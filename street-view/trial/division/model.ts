import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  type CanvasTexture,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from '../page.ts';
import { findCamera } from '../projector.ts';
import { LETTERS } from './letters.ts';
import { photos } from './photos.ts';

export { photos };

/** 22-24 Division Street, measured in its photos. Metres. */
const WIDTH = 8.74;
const DEPTH = 24;
const TOP = 15.62;
/** Above this the photo of about 1950 shows the wall as it was. */
const CLAD = 8.05;
const MARQUEE = { bottom: 3.02, top: 3.93 };
const WALL = '#d3d1cb';
/** Openings: left, right, bottom, top. */
const UPPER = [
  [0.47, 1.5],
  [2.68, 3.74],
  [4.94, 5.99],
  [7.21, 8.28],
].flatMap(([left, right]) => [
  [left!, right!, 12.06, 14.01],
  [left!, right!, 8.36, 10.25],
]);
const SECOND = [
  [0.36, 1.68],
  [2.1, 4.2],
  [4.44, 6.61],
  [7.15, 8.38],
].map(([left, right]) => [left!, right!, 4.67, 6.37]);

type Dot = [x: number, z: number];
/** The marquee's edge seen from above, from the wall round to the wall. */
const CORNERS: [Dot, Dot] = [
  [-0.42, 3.2],
  [8.8, 3.07],
];
/** Nearly straight in front, a hand further out in the middle. */
const FRONT = Array.from({ length: 61 }, (_, i): Dot => {
  const share = i / 60;
  const [[ax, az], [bx, bz]] = CORNERS;
  return [
    ax + (bx - ax) * share,
    az + (bz - az) * share + 0.16 * Math.sin(share * Math.PI),
  ];
});
/**
 * The front rises in the middle like an eyebrow. Its height in the photo
 * gives the distance of each upright line, and so this curve.
 */
const BROW = [
  [0, 0],
  [0.4, 0.03],
  [0.73, 0.08],
  [1.09, 0.14],
  [1.53, 0.23],
  [2.01, 0.3],
  [2.88, 0.39],
  [3.6, 0.43],
  [4.19, 0.44],
] as const;
const lift = (x: number) => {
  const from = Math.max(0, x > 4.19 ? 8.38 - x : x);
  const next = BROW.findIndex(([at]) => at >= from);
  if (next < 1) return 0;
  const [[ax, ay], [bx, by]] = [BROW[next - 1]!, BROW[next]!];
  return ay + ((by - ay) * (from - ax)) / (bx - ax);
};
/** Bends what was made for a level front. */
const raised = (piece: BufferGeometry) => {
  const at = piece.getAttribute('position');
  for (let i = 0; i < at.count; i += 1)
    at.setY(i, at.getY(i) + lift(at.getX(i)));
  return piece;
};
const LEFT: Dot[] = [[0, 0], CORNERS[0]];
const RIGHT: Dot[] = [CORNERS[1], [WIDTH, 0]];

const box = (from: number[], to: number[]) =>
  new BoxGeometry(...from.map((v, i) => to[i]! - v)).translate(
    ...(from.map((v, i) => (to[i]! + v) / 2) as [number, number, number])
  );
const lengths = (line: Dot[]) => {
  let sum = 0;
  return line.map(([x, z], i) => {
    const [px, pz] = line[i - 1] ?? [x, z];
    sum += Math.hypot(x - px, z - pz);
    return sum;
  });
};
/** A place along a line, and the way it faces: away from the shop. */
const alongLine = (line: Dot[], s: number) => {
  const sums = lengths(line);
  let i = sums.findIndex((sum) => sum >= s);
  if (i < 1) i = s <= 0 ? 1 : line.length - 1;
  const [a, b] = [line[i - 1]!, line[i]!];
  const size = sums[i]! - sums[i - 1]!;
  const share = (s - sums[i - 1]!) / size;
  const way: Dot = [(b[0] - a[0]) / size, (b[1] - a[1]) / size];
  return {
    x: a[0] + (b[0] - a[0]) * share,
    z: a[1] + (b[1] - a[1]) * share,
    turn: Math.atan2(-way[1], way[0]),
  };
};
const nearest = (line: Dot[], [x, z]: Dot) => {
  const total = lengths(line).at(-1)!;
  let [best, least] = [0, Infinity];
  for (let s = 0; s <= total; s += 0.02) {
    const at = alongLine(line, s);
    const off = Math.hypot(at.x - x, at.z - z);
    if (off < least) [best, least] = [s, off];
  }
  return best;
};
/** A strip that stands on a line; `out` moves it off that line. */
const ribbon = (line: Dot[], bottom: number, top: number, out = 0) => {
  const sums = lengths(line);
  const total = sums.at(-1)!;
  const at = line.map((_, i) => {
    const { x, z, turn } = alongLine(line, sums[i]! + (i ? -0.001 : 0.001));
    return [x + Math.sin(turn) * out, z + Math.cos(turn) * out] as Dot;
  });
  const [position, uv, index]: number[][] = [[], [], []];
  at.forEach(([x, z], i) => {
    position!.push(x, bottom, z, x, top, z);
    uv!.push(sums[i]! / total, 0, sums[i]! / total, 1);
    if (i)
      index!.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position!, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  geometry.setIndex(index!);
  geometry.computeVertexNormals();
  return geometry;
};
/** A bar that follows a line. */
const rail = (line: Dot[], bottom: number, top: number, out: number) => {
  const pieces = [ribbon(line, bottom, top, out)];
  for (const y of [bottom, top]) {
    const [inner, outer] = [ribbon(line, y, y, 0), ribbon(line, y, y, out)];
    const edge = ribbon(line, y, y);
    const [a, b, p] = [inner, outer, edge].map((g) =>
      g.getAttribute('position')
    );
    for (let i = 0; i < p!.count; i += 2) {
      p!.setXYZ(i, a!.getX(i), y, a!.getZ(i));
      p!.setXYZ(i + 1, b!.getX(i), y, b!.getZ(i));
    }
    edge.computeVertexNormals();
    pieces.push(edge);
  }
  return mergeGeometries(pieces);
};

const straightened = async (number: number, out: number) => {
  const image = new Image();
  image.src = `/photo/${photos[number]!.id}.jpg`;
  await image.decode();
  const { camera } = findCamera(photos[number]!);
  const source = document.createElement('canvas');
  [source.width, source.height] = [image.width, image.height];
  const pen = source.getContext('2d')!;
  pen.drawImage(image, 0, 0);
  const { data } = pen.getImageData(0, 0, image.width, image.height);
  /** A piece of the wall as it looks straight on. */
  return (
    left: number,
    right: number,
    bottom: number,
    top: number,
    scale = 90
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((right - left) * scale);
    canvas.height = Math.round((top - bottom) * scale);
    const brush = canvas.getContext('2d')!;
    const picture = brush.createImageData(canvas.width, canvas.height);
    const point = new Vector3();
    for (let y = 0; y < canvas.height; y += 1)
      for (let x = 0; x < canvas.width; x += 1) {
        point.set(left + x / scale, top - y / scale, out).project(camera);
        const px = Math.round(((point.x + 1) / 2) * image.width);
        const py = Math.round(((1 - point.y) / 2) * image.height);
        const [from, to] = [
          (py * image.width + px) * 4,
          (y * canvas.width + x) * 4,
        ];
        for (let k = 0; k < 3; k += 1) picture.data[to + k] = data[from + k]!;
        picture.data[to + 3] = 255;
      }
    brush.putImageData(picture, 0, 0);
    return canvas;
  };
};
const isPage = typeof document !== 'undefined';
const cutWall = isPage ? await straightened(2, 0) : null;
const cutShop = isPage ? await straightened(0, 0.05) : null;

/** A flat wall with openings; its picture runs over the whole wall. */
const wallWith = (bottom: number, top: number, openings: number[][]) => {
  const shape = new Shape([
    new Vector2(0, bottom),
    new Vector2(WIDTH, bottom),
    new Vector2(WIDTH, top),
    new Vector2(0, top),
  ]);
  for (const [l, r, b, t] of openings)
    shape.holes.push(
      new Path([
        new Vector2(l, b),
        new Vector2(l, t),
        new Vector2(r, t),
        new Vector2(r, b),
      ])
    );
  const geometry = new ShapeGeometry(shape);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1)
    uv.setXY(i, uv.getX(i) / WIDTH, (uv.getY(i) - bottom) / (top - bottom));
  return geometry;
};
const jambs = ([l, r, b, t]: number[], deep: number) =>
  mergeGeometries([
    new PlaneGeometry(deep, t! - b!)
      .rotateY(Math.PI / 2)
      .translate(l!, (b! + t!) / 2, -deep / 2),
    new PlaneGeometry(deep, t! - b!)
      .rotateY(-Math.PI / 2)
      .translate(r!, (b! + t!) / 2, -deep / 2),
    new PlaneGeometry(r! - l!, deep)
      .rotateX(Math.PI / 2)
      .translate((l! + r!) / 2, t!, -deep / 2),
    new PlaneGeometry(r! - l!, deep)
      .rotateX(-Math.PI / 2)
      .translate((l! + r!) / 2, b!, -deep / 2),
  ]);

export const build = (kit: Kit) => {
  const house = new Group();
  const add = (material: Material, ...pieces: BufferGeometry[]) =>
    house.add(
      new Mesh(
        mergeGeometries(
          pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece))
        ),
        material
      )
    );
  const lit = (map: CanvasTexture, roughness = 0.8) =>
    new MeshStandardMaterial({ map, roughness, side: DoubleSide });

  /** As bright as the photo, which has its light in it. */
  const unlit = (map: CanvasTexture) =>
    new MeshBasicMaterial({ map, side: DoubleSide });

  // The upper storeys wear the photo that sees them.
  const wall = kit.photo(2, { color: WALL });
  add(
    wall,
    wallWith(CLAD, 15.4, UPPER),
    ...UPPER.map((opening) => jambs(opening, 0.2)),
    ...UPPER.map(([l, r, b]) =>
      box([l! - 0.1, b! - 0.12, 0], [r! + 0.1, b!, 0.1])
    )
  );
  const sash = kit.drawn(128, 256, (pen) => {
    pen.fillStyle = '#b9b7b1';
    pen.fillRect(0, 0, 128, 256);
    pen.fillStyle = '#c4c3bd';
    pen.fillRect(12, 12, 104, 112);
    const shade = pen.createLinearGradient(0, 132, 60, 256);
    shade.addColorStop(0, '#8a8c8b');
    shade.addColorStop(1, '#5e6162');
    pen.fillStyle = shade;
    pen.fillRect(12, 134, 104, 110);
    pen.fillStyle = 'rgba(40,40,42,0.45)';
    pen.fillRect(0, 0, 128, 14);
    pen.fillRect(0, 0, 14, 256);
  });
  add(
    unlit(sash),
    ...UPPER.map(([l, r, b, t]) =>
      new PlaneGeometry(r! - l!, t! - b!).translate(
        (l! + r!) / 2,
        (b! + t!) / 2,
        -0.2
      )
    )
  );
  // The cornice: a ledge, a frieze between brackets, and a crown on blocks.
  const teeth = Array.from({ length: 44 }, (_, i) =>
    box([0.12 + i * 0.195, 15.2, 0.02], [0.21 + i * 0.195, 15.31, 0.3])
  );
  add(
    // Plain: the photo's own brackets would show beside these.
    kit.plain('#d6d4cd'),
    box([0, 14.88, 0], [WIDTH, 15.32, 0.015]),
    box([-0.05, 14.66, 0], [WIDTH + 0.05, 14.9, 0.16]),
    ...[0.12, 1.45, 2.85, 4.2, 5.55, 6.9, 8.35].map((x) =>
      box([x, 14.88, 0], [x + 0.2, 15.32, 0.24])
    ),
    ...teeth,
    box([-0.08, 15.31, 0], [WIDTH + 0.08, 15.44, 0.36]),
    box([-0.12, 15.44, 0], [WIDTH + 0.12, TOP, 0.44])
  );

  // The second storey: its brick is the well seen strip between the storeys.
  const strip = cutWall!(0.05, WIDTH - 0.05, 10.6, 11.65);
  const brick = kit.drawn(strip.width, 400, (pen) => {
    for (let y = 0; y < 400; y += strip.height) pen.drawImage(strip, 0, y);
  });
  // As it leaves the photo: unlit, like the storeys above.
  const nowhere = unlit(brick);
  add(nowhere, wallWith(2.6, CLAD, [...SECOND, [0.1, WIDTH - 0.1, 2.6, 3]]));
  add(
    kit.plain('#b9b7b0'),
    ...SECOND.map((opening) => jambs(opening, 0.16)),
    ...SECOND.map(([l, r, b]) =>
      box([l! - 0.08, b! - 0.1, 0], [r! + 0.08, b!, 0.09])
    )
  );
  const slats = kit.drawn(512, 420, (pen) => {
    pen.fillStyle = '#b4b2ab';
    pen.fillRect(0, 0, 512, 420);
    pen.fillStyle = '#4a4b4b';
    pen.fillRect(16, 16, 480, 388);
    for (let y = 18; y < 330; y += 10) {
      pen.fillStyle = '#b8b6ae';
      pen.fillRect(18, y, 476, 6);
    }
    pen.fillStyle = '#b4b2ab';
    pen.fillRect(248, 10, 16, 400);
  });
  add(
    lit(slats),
    ...SECOND.map(([l, r, b, t]) =>
      new PlaneGeometry(r! - l!, t! - b!).translate(
        (l! + r!) / 2,
        (b! + t!) / 2,
        -0.16
      )
    )
  );

  // Sides, back and roof.
  add(
    kit.plain('#8b8580'),
    new PlaneGeometry(DEPTH, 15.4)
      .rotateY(-Math.PI / 2)
      .translate(0, 7.7, -DEPTH / 2),
    new PlaneGeometry(DEPTH, 15.4)
      .rotateY(Math.PI / 2)
      .translate(WIDTH, 7.7, -DEPTH / 2),
    new PlaneGeometry(WIDTH, 15.4)
      .rotateY(Math.PI)
      .translate(WIDTH / 2, 7.7, -DEPTH)
  );
  add(
    kit.plain('#4c4a48'),
    new PlaneGeometry(WIDTH, DEPTH)
      .rotateX(-Math.PI / 2)
      .translate(WIDTH / 2, 15, -DEPTH / 2)
  );

  addShop(kit, add, lit);
  addMarquee(kit, add, lit);
  return house;
};

type Add = (material: Material, ...pieces: BufferGeometry[]) => unknown;
type Lit = (map: CanvasTexture, roughness?: number) => Material;

/** Two glass boxes with dresses, and the way in between them. */
const addShop = (kit: Kit, add: Add, lit: Lit) => {
  const GLASS = { bottom: 0.38, top: 2.7 };
  const [l, a, b, r] = [0.39, 3.08, 5.6, 8.35];
  const BACK = -2.6;
  const tall = GLASS.top - GLASS.bottom;
  const middle = (GLASS.top + GLASS.bottom) / 2;
  // Seen only from inside the way in: the same drapes and dark room.
  const window = cutShop!(b + 0.05, r - 0.06, GLASS.bottom, 2.62, 180);
  const room = kit.drawn(512, 480, (pen) => {
    pen.drawImage(window, 0, 0, 512, 480);
    pen.fillStyle = 'rgba(20,20,20,0.3)';
    pen.fillRect(0, 0, 512, 480);
  });
  const glass = kit.photo(0, { map: room });
  add(
    glass,
    new PlaneGeometry(a - l, tall).translate((a + l) / 2, middle, 0.05),
    new PlaneGeometry(r - b, tall).translate((r + b) / 2, middle, 0.05),
    new PlaneGeometry(0.05 - BACK, tall)
      .rotateY(-Math.PI / 2)
      .translate(b, middle, (BACK + 0.05) / 2),
    new PlaneGeometry(0.05 - BACK, tall)
      .rotateY(Math.PI / 2)
      .translate(a, middle, (BACK + 0.05) / 2)
  );
  // Plinths of black marble, with a lower step.
  add(
    kit.photo(0, { color: '#262626' }),
    box([l, 0.12, BACK], [a + 0.02, 0.38, 0.08]),
    box([b - 0.02, 0.12, BACK], [r, 0.38, 0.08]),
    box([l, 0, BACK], [a + 0.08, 0.13, 0.14]),
    box([b - 0.08, 0, BACK], [r, 0.13, 0.14])
  );
  add(
    kit.plain('#9d9b95'),
    ...[l, a, b, r].map((x) =>
      box([x - 0.015, 0.38, 0.03], [x + 0.015, 2.7, 0.07])
    ),
    box([l, 2.66, 0.03], [r, 2.72, 0.09]),
    box([l, 0.36, 0.04], [a, 0.39, 0.09]),
    box([b, 0.36, 0.04], [r, 0.39, 0.09])
  );
  // The folding gates, pushed together at both ends.
  const gate = (from: number, to: number) => {
    const bars = Array.from({ length: 7 }, (_, i) =>
      new CylinderGeometry(0.022, 0.022, 2.66, 8).translate(
        from + 0.03 + (i * (to - from - 0.06)) / 6,
        1.35,
        i % 2 ? 0.1 : 0.14
      )
    );
    return [box([from, 0, 0], [to, 2.7, 0.08]), ...bars];
  };
  // A car covers half of the left one in the photo.
  add(kit.plain('#76736d'), ...gate(0, l));
  add(kit.photo(0, { color: '#4b4946' }), ...gate(r, WIDTH));
  add(
    kit.plain('#6f6d69'),
    ...[1.15, 1.2].flatMap((y) => [
      box([0, y, 0.09], [l, y + 0.015, 0.17]),
      box([r, y, 0.09], [WIDTH, y + 0.015, 0.17]),
    ])
  );
  // The way in: floor, ceiling and two doors.
  const doors = kit.drawn(512, 540, (pen) => {
    pen.fillStyle = '#3a3633';
    pen.fillRect(0, 0, 512, 540);
    for (const x of [24, 268]) {
      pen.fillStyle = '#1b1c1d';
      pen.fillRect(x, 24, 220, 76);
      pen.fillRect(x + 18, 136, 184, 330);
      pen.fillStyle = '#5d5b57';
      pen.fillRect(x + 40, 150, 34, 230);
      pen.fillRect(x + 130, 190, 26, 170);
      pen.fillStyle = '#a39d90';
      pen.fillRect(x + (x < 200 ? 200 : 8), 300, 8, 46);
    }
    pen.fillStyle = '#a7a49b';
    pen.fillRect(0, 112, 512, 6);
  });
  add(
    lit(doors),
    new PlaneGeometry(b - a, 2.7).translate((a + b) / 2, 1.35, BACK)
  );
  add(kit.plain('#85837e'), box([a, -0.05, BACK], [b, 0.02, 0.1]));
  add(kit.plain('#e4e1d8'), box([a, 2.68, BACK], [b, 2.74, 0.05]));

  // The name over the shop, lettered after both photos.
  const names = kit.drawn(2048, 78, (pen) => {
    pen.fillStyle = '#2b2a29';
    pen.fillRect(0, 0, 2048, 78);
    pen.strokeStyle = '#85827b';
    pen.lineWidth = 2;
    pen.strokeRect(5, 5, 2038, 68);
    pen.fillStyle = '#b5b2aa';
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    /** Metres from the left end of the front: middle and width. */
    const write = (
      text: string,
      middle: number,
      wide: number,
      size: number
    ) => {
      pen.save();
      pen.font = `700 ${size}px Rockwell, "Libre Caslon Text", Georgia, serif`;
      pen.translate((middle - 0.12) * 241, 42);
      pen.scale((wide * 241) / pen.measureText(text).width, 1);
      pen.fillText(text, 0, 0);
      pen.restore();
    };
    write('22', 0.42, 0.24, 44);
    write('CLOAKS', 1.4, 1.35, 56);
    write('\u00b7', 2.22, 0.06, 60);
    write('LEVINE & SMITH', 4.33, 3.85, 74);
    write('\u00b7', 6.44, 0.06, 60);
    write('DRESSES', 7.3, 1.35, 56);
    write('24', 8.33, 0.24, 44);
  });
  add(
    lit(names),
    new PlaneGeometry(WIDTH - 0.24, 0.31).translate(WIDTH / 2, 2.85, 0.13)
  );
  add(kit.plain('#2b2a29'), box([0.12, 2.695, 0], [WIDTH - 0.12, 3.005, 0.12]));

  // The neon board under the marquee, square to the street.
  const [ax, az, bx, bz] = [2.6, 0.35, 1.95, 3.6];
  const size = Math.hypot(bx - ax, bz - az);
  const board = kit.drawn(1536, 142, (pen) => {
    pen.fillStyle = '#1c1c1d';
    pen.fillRect(0, 0, 1536, 142);
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    pen.lineWidth = 6;
    pen.strokeStyle = '#d5d5d1';
    pen.font =
      '700 104px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';
    pen.save();
    pen.translate(768, 76);
    pen.scale(1090 / pen.measureText('LEVINE & SMITH').width, 1);
    pen.strokeText('LEVINE & SMITH', 0, 0);
    pen.restore();
    pen.fillStyle = '#e6e6e2';
    pen.font = '700 96px Georgia, serif';
    pen.fillText('22', 120, 74);
    pen.fillText('24', 1416, 74);
  });
  // From the left side the wall is on the left, from the right on the right;
  // the lettering reads from left to right on both.
  const turn = Math.atan2(-(bz - az), bx - ax);
  const place = (piece: BufferGeometry) =>
    piece.rotateY(turn).translate((ax + bx) / 2, 2.77, (az + bz) / 2);
  add(
    lit(board),
    place(new PlaneGeometry(size, 0.31).translate(0, 0, 0.091)),
    place(
      new PlaneGeometry(size, 0.31).rotateY(Math.PI).translate(0, 0, -0.091)
    )
  );
  add(
    kit.plain('#2a2a2b'),
    place(new BoxGeometry(size, 0.315, 0.18)),
    ...[-0.35, 0.35].map((at) =>
      place(
        new CylinderGeometry(0.015, 0.015, 0.12, 6).translate(size * at, 0.2, 0)
      )
    )
  );
};

const addMarquee = (kit: Kit, add: Add, lit: Lit) => {
  const { bottom, top } = MARQUEE;
  const lines = [LEFT, FRONT, RIGHT];
  const bend = (line: Dot[], piece: BufferGeometry) =>
    line === FRONT ? raised(piece) : piece;
  // Painted sheet metal, streaked by the rain.
  const metal = (tone: number, seams: number[]) =>
    kit.drawn(1024, 128, (pen) => {
      pen.fillStyle = `rgb(${tone},${tone},${tone - 2})`;
      pen.fillRect(0, 0, 1024, 128);
      for (let i = 0; i < 260; i += 1) {
        const share = (Math.sin(i * 91.7) * 43758.5) % 1;
        pen.fillStyle =
          i % 2 ? 'rgba(20,20,20,0.05)' : 'rgba(255,255,255,0.05)';
        pen.fillRect(
          Math.abs(share) * 1024,
          0,
          2 + (i % 7),
          40 + ((i * 37) % 88)
        );
      }
      pen.fillStyle = 'rgba(15,15,15,0.5)';
      for (const seam of seams) pen.fillRect(seam * 1024, 0, 2, 128);
    });
  const tones = [118, 92, 104];
  const seams = [[], [0.13, 0.45, 0.72], []];
  lines.forEach((line, i) =>
    add(lit(metal(tones[i]!, seams[i]!)), bend(line, ribbon(line, bottom, top)))
  );
  const trim = kit.plain('#8d8b86');
  const all = lines.flat();
  // Mouldings: two rails with a row of eggs between them, above and below.
  const eggs: BufferGeometry[] = [];
  const fringe: BufferGeometry[] = [];
  for (const line of lines) {
    const total = lengths(line).at(-1)!;
    for (let s = 0.05; s < total; s += 0.095) {
      const { x, z, turn } = alongLine(line, s);
      for (const y of [top - 0.075, bottom + 0.075])
        eggs.push(
          bend(
            line,
            new SphereGeometry(0.036, 5, 3)
              .scale(0.85, 1.15, 0.8)
              .rotateY(turn)
              .translate(
                x + Math.sin(turn) * 0.015,
                y,
                z + Math.cos(turn) * 0.015
              )
          )
        );
    }
    // Leaves of tin that hang from the lower edge, a big and a small one.
    for (let s = 0.07; s < total - 0.05; s += 0.13) {
      const { x, z, turn } = alongLine(line, s);
      const deep = Math.round(s / 0.13) % 2 ? 0.055 : 0.1;
      const leaf = new Shape([
        new Vector2(-0.066, 0.02),
        new Vector2(-0.055, -deep * 0.55),
        new Vector2(-0.02, -deep * 0.8),
        new Vector2(0, -deep),
        new Vector2(0.02, -deep * 0.8),
        new Vector2(0.055, -deep * 0.55),
        new Vector2(0.066, 0.02),
      ]);
      fringe.push(
        bend(
          line,
          new ShapeGeometry(leaf)
            .rotateY(turn)
            .translate(
              x + Math.sin(turn) * 0.02,
              bottom,
              z + Math.cos(turn) * 0.02
            )
        )
      );
    }
  }
  add(
    trim,
    ...lines.flatMap((line) =>
      [
        rail(line, top - 0.025, top + 0.01, 0.06),
        rail(line, top - 0.15, top - 0.13, 0.035),
        rail(line, bottom - 0.01, bottom + 0.025, 0.05),
        rail(line, bottom + 0.13, bottom + 0.15, 0.035),
      ].map((piece) => bend(line, piece))
    )
  );
  add(kit.plain('#98968f'), ...eggs);
  add(kit.plain('#8a8882'), ...fringe);
  // Under the brow the level ceiling ends in a strip of its own.
  const strip = ribbon(FRONT, bottom, bottom + 0.02, -0.03);
  const edge = strip.getAttribute('position');
  for (let i = 1; i < edge.count; i += 2)
    edge.setY(i, edge.getY(i) + lift(edge.getX(i)));
  const leaves = kit.drawn(2048, 64, (pen) => {
    pen.fillStyle = '#6b6964';
    pen.fillRect(0, 0, 2048, 64);
    for (let x = 0; x < 2048; x += 32) {
      pen.fillStyle = x % 64 ? '#8f8d86' : '#7f7d77';
      pen.beginPath();
      pen.ellipse(x + 16, 30, 13, 22, 0.35, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = '#4b4a47';
      pen.fillRect(x + 14, 14, 3, 34);
    }
  });
  add(lit(leaves), strip);
  // The roof, and the lit ceiling with its rows of bulbs.
  const plan = new Shape(all.map(([x, z]) => new Vector2(x, -z)));
  const flat = (y: number) =>
    new ShapeGeometry(plan).rotateX(-Math.PI / 2).translate(0, y, 0);
  add(kit.plain('#55534f'), flat(top - 0.06));
  // Lit by its own bulbs, whatever the sun does.
  add(
    new MeshBasicMaterial({ color: '#aeaba2', side: DoubleSide }),
    flat(bottom + 0.03)
  );
  const reach = (x: number) => {
    let best = 0;
    FRONT.forEach(([ax, az], i) => {
      const [bx, bz] = FRONT[i + 1] ?? [ax, az];
      if (ax <= x && bx >= x && bx > ax)
        best = az + ((x - ax) / (bx - ax)) * (bz - az);
    });
    return best || 3.1;
  };
  const ribs: BufferGeometry[] = [];
  const bulbs: BufferGeometry[] = [];
  for (let x = 0.45; x < WIDTH - 0.2; x += 0.78) {
    const end = reach(x) - 0.03;
    ribs.push(
      box([x - 0.05, bottom - 0.03, 0.02], [x + 0.05, bottom + 0.04, end])
    );
    for (let z = 0.3; z < end; z += 0.36)
      bulbs.push(
        new SphereGeometry(0.036, 6, 4)
          .scale(1, 1.3, 1)
          .translate(x, bottom - 0.07, z)
      );
  }
  add(kit.plain('#7d7a74'), ...ribs);
  add(new MeshBasicMaterial({ color: '#f1efe6' }), ...bulbs);

  // A pipe stands at the sharp corner; a thin one at the other.
  const [[lx, lz], [rx, rz]] = CORNERS;
  add(
    trim,
    new CylinderGeometry(0.075, 0.075, 1.02, 14).translate(lx, 3.51, lz),
    new CylinderGeometry(0.088, 0.088, 0.05, 14).translate(lx, 4.02, lz),
    new CylinderGeometry(0.088, 0.088, 0.04, 14).translate(lx, 3.0, lz),
    new CylinderGeometry(0.045, 0.045, 0.94, 10).translate(rx, 3.47, rz)
  );

  // Raised house numbers on a board with a round head, over each side.
  const heads = lines.flatMap((line, i) => {
    if (i === 1) return [];
    const total = lengths(line).at(-1)!;
    const at = (out: number) => (i === 0 ? out : total - out);
    const crest = [
      [0.45, 0],
      [0.62, 0.07],
      [0.85, 0.09],
      [0.95, 0.2],
      [1.12, 0.32],
      [1.35, 0.42],
      [1.65, 0.48],
      [1.95, 0.45],
      [2.2, 0.36],
      [2.42, 0.22],
      [2.55, 0.1],
      [2.8, 0.07],
      [2.95, 0],
    ].map(([out, up]) => new Vector2(at(out!), up!));
    const { turn, x, z } = alongLine(line, total / 2);
    return [
      new ExtrudeGeometry(new Shape(crest), {
        depth: 0.05,
        bevelEnabled: false,
      })
        .translate(-total / 2, 0, -0.05)
        .rotateY(turn)
        .translate(x, top, z),
    ];
  });
  add(kit.plain('#7a7873'), ...heads);

  // The letters are troughs of tin: dark sides, and a light face.
  const walls: BufferGeometry[] = [];
  const floors: BufferGeometry[] = [];
  const put = (
    sign: string,
    line: Dot[],
    s: number,
    y: number,
    tall: number,
    wide = tall,
    deep = 0.12
  ) => {
    const { width, shapes } = LETTERS[sign]!;
    const { x, z, turn } = alongLine(line, s);
    const set = (piece: BufferGeometry, out: number) =>
      piece
        .translate(-width / 2, 0, 0)
        .scale(wide, tall, 1)
        .rotateY(turn)
        .translate(x + Math.sin(turn) * out, y, z + Math.cos(turn) * out);
    const done = (piece: BufferGeometry) => bend(line, piece);
    for (const shape of shapes) {
      const body = new ExtrudeGeometry(shape, {
        depth: deep,
        bevelEnabled: false,
      });
      const sides = body.toNonIndexed
        ? body.index
          ? body.toNonIndexed()
          : body
        : body;
      const [, side] = body.groups;
      const only = new BufferGeometry();
      for (const name of ['position', 'normal', 'uv']) {
        const from = sides.getAttribute(name);
        only.setAttribute(
          name,
          new Float32BufferAttribute(
            Array.from(from.array).slice(
              side!.start * from.itemSize,
              (side!.start + side!.count) * from.itemSize
            ),
            from.itemSize
          )
        );
      }
      walls.push(done(set(only, 0.005)));
      floors.push(done(set(new ShapeGeometry(shape), deep + 0.008)));
    }
  };
  // Where each letter of the front stands, as the photo shows it.
  const places: [string, number][] = [
    ['L', 0.42],
    ['E', 1.0],
    ['V', 1.52],
    ['I', 2.0],
    ['N', 2.48],
    ['E', 3.08],
    ['&', 4.08],
    ['S', 5.12],
    ['M', 5.85],
    ['I', 6.5],
    ['T', 7.08],
    ['H', 7.78],
  ];
  for (const [sign, x] of places)
    put(sign, FRONT, nearest(FRONT, [x, 3.3]), 3.26, 0.44, 0.58);
  const text = [...'LEVINE&SMITH'];
  const gaps = text.map(
    (sign) => LETTERS[sign]!.width + (sign === '&' ? 0.66 : 0.24)
  );
  const sum = gaps.reduce((a, b) => a + b, 0);
  for (const line of [LEFT, RIGHT]) {
    const total = lengths(line).at(-1)!;
    const scale = (total - 0.4) / sum;
    let s = 0.2;
    text.forEach((sign, i) => {
      put(sign, line, s + (gaps[i]! * scale) / 2, 3.3, 0.34, scale, 0.065);
      s += gaps[i]! * scale;
    });
  }
  const numbers = (line: Dot[], digits: string, middle: number) =>
    [...digits].forEach((digit, i) =>
      put(digit, line, middle + (i - 0.5) * 0.42, 4.02, 0.26, 0.34, 0.08)
    );
  numbers(LEFT, '22', 1.68);
  numbers(RIGHT, '24', lengths(RIGHT).at(-1)! - 1.62);
  add(kit.plain('#6f6d68'), ...walls);
  add(kit.plain('#d2d0c8'), ...floors);

  // Rods from the wall carry it.
  const rod = (from: Vector3, to: Vector3) => {
    const way = to.clone().sub(from);
    return new CylinderGeometry(0.012, 0.012, way.length(), 5)
      .rotateX(Math.PI / 2)
      .lookAt(way)
      .translate(...from.clone().add(to).divideScalar(2).toArray());
  };
  add(
    kit.plain('#3b3a39'),
    ...[
      [0.2, -0.2],
      [2, 1.6],
      [6.8, 6.2],
      [8.5, 8.6],
    ].map(([x, out]) => rod(new Vector3(x, 7.1, 0), new Vector3(out, top, 2.7)))
  );
};
