import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { dot, type PlanPoint } from '../src/planMath.ts';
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
  const add = (a: PlanPoint, b: PlanPoint) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const size = Math.hypot(dx, dz) || 1;
    const [nx, nz] = [(dz / size) * BEHIND, (-dx / size) * BEHIND];
    // Both sides, so that a wall also shows and casts a shadow from behind.
    for (const [from, to, side] of [
      [a, b, 1],
      [b, a, -1],
    ] as const) {
      const columns = Math.ceil(size / PATCH);
      const rows = Math.ceil(height / PATCH);
      const at = (column: number, row: number) => [
        from[0] + ((to[0] - from[0]) * column) / columns + nx * side,
        (height * row) / rows,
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
  for (const [index, end] of ring.slice(1).entries()) {
    const start = ring[index]!;
    if (fronts.some((front) => liesOn(start, front) && liesOn(end, front))) {
      continue;
    }
    add(drawnBack(start), drawnBack(end));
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
  return [built, top];
};
