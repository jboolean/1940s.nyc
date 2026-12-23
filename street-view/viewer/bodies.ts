import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { directionOf, dot, inside, type PlanPoint } from '../src/planMath.ts';
import { FRONT_DEPTH, type Slit } from '../src/streetPlan.ts';
import { Pieces } from './pieces.ts';

const ROOF_DROP = 0.5;
const ON_FRONT_METERS = 0.9;
/** A front's own skin stands this far before the body. */
const BEHIND = 0.02;
/** Party walls were cheap brick and never washed. */
const SOOT = { color: 0.55, light: 0.72 };
/** They were brick behind any front, so a stone or stucco front lends no grey. */
const COMMON_BRICK = { hue: 0.053, leastColor: 0.2, ofItsOwn: 0.1 };
const INSET = 0.06;
/** Bare walls are built in squares this big, so that stains can vary over them. */
const PATCH = 1.6;
/** How thick the wall stands above the roof, behind a front. */
const PARAPET = 0.35;
/** A stretch of wall shorter than this beside a front is not worth building. */
const SLIVER = 0.3;
/** Two fronts of one corner stand this square to each other, and this near. */
const CORNER = 0.6;
const AT_CORNER = 0.3;
/** `add` builds the side to the right of a line first; see `turn`. */
const INNER = 1;
const tar = new MeshStandardMaterial({ color: 0x3f3d3b, roughness: 1 });

/** How far outside a wall a neighbour is looked for, in metres. */
const TO_NEIGHBOUR = 0.35;
const NEIGHBOUR_SAMPLES = 7;
/** Stains run on a little below a neighbour's roof. */
const BELOW_ROOF = 1;

type Solid = { ring: PlanPoint[]; height: number };

/** Up to where a neighbouring house hides a wall. */
const hiddenHeight = (
  [ax, az]: PlanPoint,
  [bx, bz]: PlanPoint,
  own: PlanPoint[],
  solids: Solid[]
) => {
  const size = Math.hypot(bx - ax, bz - az) || 1;
  const across = [(bz - az) / size, (ax - bx) / size] as const;
  const near = solids.filter(({ ring }) => ring !== own);
  const heights = Array.from({ length: NEIGHBOUR_SAMPLES }, (_, index) => {
    const share = (index + 0.5) / NEIGHBOUR_SAMPLES;
    const [x, z] = [ax + (bx - ax) * share, az + (bz - az) * share];
    const sides = [1, -1].map((side): PlanPoint => [
      x + across[0] * TO_NEIGHBOUR * side,
      z + across[1] * TO_NEIGHBOUR * side,
    ]);
    // One side lies in the building itself.
    const outer = sides.find((point) => !inside(point, own));
    if (!outer) return Infinity;
    return Math.max(
      0,
      ...near
        .filter(({ ring }) => inside(outer, ring))
        .map(({ height }) => height)
    );
  });
  return Math.min(...heights);
};

type Line = { left: PlanPoint; right: PlanPoint; normal: PlanPoint };

const liesOn = (point: PlanPoint, { left, normal }: Line) =>
  Math.abs(dot([point[0] - left[0], point[1] - left[1]], normal)) <
  ON_FRONT_METERS;

/** A smooth random value from 0 to 1 that depends only on the place. */
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  const [a, b, c, d] = [
    [i, j],
    [i + 1, j],
    [i, j + 1],
    [i + 1, j + 1],
  ].map(([p, q]) => {
    const wave = Math.sin(p! * 127.1 + q! * 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  });
  const low = a! + (b! - a!) * u!;
  return low + (c! + (d! - c!) * u! - low) * v!;
};

/**
 * Damp, soot and repointing, which break up the repeat of the brick: broad
 * patches, narrow runs down from the roof, and dirt at the foot.
 */
const weather = (geometry: BufferGeometry, height: number) => {
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  for (let index = 0; index < position.count; index += 1) {
    const y = position.getY(index);
    const along = position.getX(index) + position.getZ(index);
    const broad = noise(along / 4.5, y / 3.5) - 0.5;
    const run = noise(along / 1.3, y / 9) - 0.5;
    const foot = Math.max(0, 1 - y / 2.5);
    const top = Math.max(0, 1 - (height - y) / 2);
    const shade = 1 + broad * 0.5 + run * 0.25 - foot * 0.22 - top * 0.12;
    color.setXYZ(
      index,
      color.getX(index) * shade,
      color.getY(index) * shade,
      color.getZ(index) * shade
    );
  }
};

/** Party walls and roof. Walls that a front covers are left out. */
export const buildBody = (
  ring: PlanPoint[],
  height: number,
  fronts: Line[],
  color: string,
  /** The buildings around, itself included. */
  solids: Solid[]
) => {
  const positions: number[] = [];
  /** Keeps party walls from showing at the edges of the fronts. */
  const drawnBack = (point: PlanPoint): PlanPoint =>
    fronts.reduce(
      ([x, z], front): PlanPoint =>
        liesOn(point, front)
          ? [x - front.normal[0] * INSET, z - front.normal[1] * INSET]
          : [x, z],
      point
    );
  // Which side of the outline's walls looks into the building.
  const turn = Math.sign(
    ring.reduce((sum, [x, z], index) => {
      const [px, pz] = ring.at(index - 1)!;
      return sum + px * z - x * pz;
    }, 0)
  );
  const add = (
    a: PlanPoint,
    b: PlanPoint,
    top = height,
    bottom = 0,
    hidden: number | 'both' | null = null
  ) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const size = Math.hypot(dx, dz) || 1;
    const [nx, nz] = [(dz / size) * BEHIND, (-dx / size) * BEHIND];
    // Both sides, so that a wall also shows and casts a shadow from behind.
    for (const [from, to, side] of [
      [a, b, 1],
      [b, a, -1],
    ] as const) {
      // Nobody sees the inner side, so it needs no patches for stains.
      const patch = side === hidden || hidden === 'both' ? Infinity : PATCH;
      const columns = Math.max(1, Math.ceil(size / patch));
      const rows = Math.max(1, Math.ceil((top - bottom) / patch));
      const at = (column: number, row: number) => [
        from[0] + ((to[0] - from[0]) * column) / columns + nx * side,
        bottom + ((top - bottom) * row) / rows,
        from[1] + ((to[1] - from[1]) * column) / columns + nz * side,
      ];
      for (let column = 0; column < columns; column += 1) {
        for (let row = 0; row < rows; row += 1) {
          const [left, right] = [column, column + 1];
          positions.push(
            ...at(left, row),
            ...at(right, row),
            ...at(right, row + 1),
            ...at(left, row),
            ...at(right, row + 1),
            ...at(left, row + 1)
          );
        }
      }
    }
  };
  /** The parts of a wall on a front's line that no front stands before. */
  const uncovered = (start: PlanPoint, end: PlanPoint) => {
    const size = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const way = [(end[0] - start[0]) / size, (end[1] - start[1]) / size];
    const reach = (point: PlanPoint) =>
      (point[0] - start[0]) * way[0]! + (point[1] - start[1]) * way[1]!;
    let open: [number, number][] = [[0, size]];
    for (const front of fronts) {
      if (!liesOn(start, front) || !liesOn(end, front)) continue;
      const [a, b] = [reach(front.left), reach(front.right)];
      const [from, to] = [Math.min(a, b), Math.max(a, b)];
      open = open.flatMap(([left, right]): [number, number][] => [
        [left, Math.min(right, from)],
        [Math.max(left, to), right],
      ]);
      open = open.filter(([left, right]) => right - left > SLIVER);
    }
    return open.map((span) =>
      span.map((far): PlanPoint => [
        start[0] + way[0]! * far,
        start[1] + way[1]! * far,
      ])
    );
  };
  const reachOf = (points: PlanPoint[]) =>
    [0, 1].flatMap((axis) => [
      Math.min(...points.map((point) => point[axis]!)),
      Math.max(...points.map((point) => point[axis]!)),
    ]);
  const [x1, x2, z1, z2] = reachOf(ring);
  const near = solids.filter((solid) => {
    const [a, b, c, d] = reachOf(solid.ring);
    return a! - 1 < x2! && b! + 1 > x1! && c! - 1 < z2! && d! + 1 > z1!;
  });
  for (const [index, end] of ring.slice(1).entries()) {
    for (const [from, to] of uncovered(ring[index]!, end)) {
      // What a neighbour hides stays shut, but needs no stains.
      const seen = Math.max(
        0,
        Math.min(height, hiddenHeight(from!, to!, ring, near)) - BELOW_ROOF
      );
      const [a, b] = [drawnBack(from!), drawnBack(to!)];
      if (seen > 0) add(a, b, seen, 0, 'both');
      add(a, b, height, seen, INNER * turn);
    }
  }

  // Each front is closed at both ends, along its top and over its roof, so
  // that it never stands free: no black boxes, fins or slits of sun.
  const roofs: number[] = [];
  const flat = (corners: [PlanPoint, number][], into: number[]) => {
    const [a, b, c, d] = corners.map(([[x, z], y]) => [x, y, z]);
    into.push(...a!, ...b!, ...c!, ...a!, ...c!, ...d!);
    into.push(...a!, ...c!, ...b!, ...a!, ...d!, ...c!);
  };
  for (const front of fronts) {
    const along = directionOf(front);
    const width = Math.hypot(
      front.right[0] - front.left[0],
      front.right[1] - front.left[1]
    );
    /** A point behind this front, and behind every other front near it. */
    const behind = (across: number, deep: number): PlanPoint =>
      fronts.reduce(
        ([x, z], other): PlanPoint => {
          const out = dot([x - other.left[0], z - other.left[1]], other.normal);
          if (other === front || out <= -INSET || out > ON_FRONT_METERS) {
            return [x, z];
          }
          return [
            x - other.normal[0] * (out + INSET),
            z - other.normal[1] * (out + INSET),
          ];
        },
        [
          front.left[0] + along[0] * across - front.normal[0] * deep,
          front.left[1] + along[1] * across - front.normal[1] * deep,
        ]
      );
    const top = height - 0.02;
    const roof = height - ROOF_DROP;
    for (const [across, corner] of [
      [BEHIND * 2, front.left],
      [width - BEHIND * 2, front.right],
    ] as const) {
      // Round a corner the other front closes the end. A wall here would stand
      // right behind its windows.
      const isClosed = fronts.some(
        (other) =>
          other !== front &&
          Math.abs(dot(other.normal, front.normal)) < CORNER &&
          [other.left, other.right].some(
            ([x, z]) => Math.hypot(x - corner[0], z - corner[1]) < AT_CORNER
          )
      );
      if (isClosed) continue;
      add(behind(across, BEHIND * 2), behind(across, FRONT_DEPTH), top);
    }
    const [left, right] = [BEHIND * 2, width - BEHIND * 2];
    add(behind(left, PARAPET), behind(right, PARAPET), top, roof);
    flat(
      [
        [behind(left, BEHIND * 2), top],
        [behind(right, BEHIND * 2), top],
        [behind(right, PARAPET), top],
        [behind(left, PARAPET), top],
      ],
      positions
    );
    flat(
      [
        [behind(left, BEHIND), roof],
        [behind(right, BEHIND), roof],
        [behind(right, FRONT_DEPTH), roof],
        [behind(left, FRONT_DEPTH), roof],
      ],
      roofs
    );
  }
  const pieces = new Pieces();
  if (positions.length > 0) {
    const walls = new BufferGeometry();
    walls.setAttribute('position', new Float32BufferAttribute(positions, 3));
    walls.computeVertexNormals();
    const sooty = new Color(color);
    const { h, s, l } = sooty.getHSL({ h: 0, s: 0, l: 0 });
    sooty.setHSL(
      s < COMMON_BRICK.ofItsOwn ? COMMON_BRICK.hue : h,
      Math.max(COMMON_BRICK.leastColor, s * SOOT.color),
      l * SOOT.light
    );
    pieces.add('brick', `#${sooty.getHexString()}`, walls);
  }
  const built = pieces.build();
  built.traverse((object) => {
    if (object instanceof Mesh) weather(object.geometry, height);
  });
  const top = new Mesh(
    new ShapeGeometry(new Shape(ring.map(([x, z]) => new Vector2(x, -z))))
      .rotateX(-Math.PI / 2)
      .translate(0, height - ROOF_DROP, 0),
    tar
  );
  top.castShadow = true;
  top.receiveShadow = true;
  if (roofs.length === 0) return [built, top];
  const strip = new BufferGeometry();
  strip.setAttribute('position', new Float32BufferAttribute(roofs, 3));
  strip.computeVertexNormals();
  const edge = new Mesh(strip, tar);
  edge.castShadow = true;
  edge.receiveShadow = true;
  return [built, top, edge];
};

/** Dark brick at the back of each narrow slot between two fronts. */
export const buildSlitWalls = (slits: Slit[]) => {
  const pieces = new Pieces();
  for (const { from, to, height } of slits) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    pieces.add(
      'brick',
      '#3a302a',
      new BoxGeometry(Math.hypot(dx, dz), height - 0.1, 0.1)
        .rotateY(Math.atan2(-dz, dx))
        .translate(
          (from[0] + to[0]) / 2,
          (height - 0.1) / 2,
          (from[1] + to[1]) / 2
        )
    );
  }
  return pieces.build();
};
