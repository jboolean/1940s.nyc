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
import { directionOf, dot, type PlanPoint } from '../src/planMath.ts';
import { FRONT_DEPTH, type Slit } from '../src/streetPlan.ts';
import { Pieces } from './pieces.ts';

const ROOF_DROP = 0.5;
const ON_FRONT_METERS = 0.9;
/** A front's own skin stands this far before the body. */
const BEHIND = 0.02;
/** Party walls were cheap brick and never washed. */
const SOOT = { color: 0.55, light: 0.72 };
const INSET = 0.06;
/** Bare walls are built in squares this big, so that stains can vary over them. */
const PATCH = 1.2;
/** How thick the wall stands above the roof, behind a front. */
const PARAPET = 0.35;
/** A stretch of wall shorter than this beside a front is not worth building. */
const SLIVER = 0.3;
const tar = new MeshStandardMaterial({ color: 0x3f3d3b, roughness: 1 });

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
  color: string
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
  const add = (a: PlanPoint, b: PlanPoint, top = height, bottom = 0) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const size = Math.hypot(dx, dz) || 1;
    const [nx, nz] = [(dz / size) * BEHIND, (-dx / size) * BEHIND];
    // Both sides, so that a wall also shows and casts a shadow from behind.
    for (const [from, to, side] of [
      [a, b, 1],
      [b, a, -1],
    ] as const) {
      const columns = Math.ceil(size / PATCH);
      const rows = Math.ceil((top - bottom) / PATCH);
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
  for (const [index, end] of ring.slice(1).entries()) {
    for (const [from, to] of uncovered(ring[index]!, end)) {
      add(drawnBack(from!), drawnBack(to!));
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
    for (const across of [BEHIND * 2, width - BEHIND * 2]) {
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
    sooty.setHSL(h, s * SOOT.color, l * SOOT.light);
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
