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
const tar = new MeshStandardMaterial({ color: 0x3f3d3b, roughness: 1 });

type Line = { left: PlanPoint; right: PlanPoint; normal: PlanPoint };

const liesOn = (point: PlanPoint, { left, normal }: Line) =>
  Math.abs(dot([point[0] - left[0], point[1] - left[1]], normal)) <
  ON_FRONT_METERS;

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
      const at = ([x, z]: PlanPoint, y: number) => [
        x + nx * side,
        y,
        z + nz * side,
      ];
      positions.push(
        ...at(from, 0),
        ...at(to, 0),
        ...at(to, height),
        ...at(from, 0),
        ...at(to, height),
        ...at(from, height)
      );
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
  const top = new Mesh(
    new ShapeGeometry(new Shape(ring.map(([x, z]) => new Vector2(x, -z))))
      .rotateX(-Math.PI / 2)
      .translate(0, height - ROOF_DROP, 0),
    tar
  );
  top.castShadow = true;
  top.receiveShadow = true;
  return [pieces.build(), top];
};
