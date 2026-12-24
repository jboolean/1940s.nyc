import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  Shape,
  Vector3,
  type Material,
} from 'three';
import {
  mergeGeometries,
  toCreasedNormals,
} from 'three/addons/utils/BufferGeometryUtils.js';
import type { PlanPoint } from '../src/planMath.ts';
import { kitMaterials, type KitMaterial } from './materials.ts';

/** Car bodies are smooth up to this angle between faces, in radians. */
const CREASE = 0.8;

type Place = { left: PlanPoint; right: PlanPoint; normal: PlanPoint };

/** Places the axes of a street or a wall (right, up, out) in the scene. */
export const frontMatrix = ({ left, right, normal }: Place) => {
  const width = Math.hypot(right[0] - left[0], right[1] - left[1]) || 1;
  const [x, z] = [(right[0] - left[0]) / width, (right[1] - left[1]) / width];
  // Square to the line itself. The street's normal is not quite, and a skewed
  // matrix would turn what is placed off its line.
  const side = Math.sign(x * normal[1] - z * normal[0]) || 1;
  return new Matrix4()
    .makeBasis(
      new Vector3(x, 0, z),
      new Vector3(0, 1, 0),
      new Vector3(-z * side, 0, x * side)
    )
    .setPosition(left[0], 0, left[1]);
};

type Corner = [x: number, y: number, z: number];

/** A box between two corners. */
export const box = ([x1, y1, z1]: Corner, [x2, y2, z2]: Corner) =>
  new BoxGeometry(
    Math.abs(x2 - x1),
    Math.abs(y2 - y1),
    Math.abs(z2 - z1)
  ).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);

type Side = 'left' | 'right' | 'bottom' | 'top' | 'back' | 'front';

/**
 * Only some sides of a box, for the many small parts of a front whose other
 * sides are in the wall. Windows are by far the most numerous thing here.
 */
export const boxSides = (
  [x1, y1, z1]: Corner,
  [x2, y2, z2]: Corner,
  ...sides: Side[]
) => {
  const all: Record<Side, [normal: Corner, corners: Corner[]]> = {
    left: [
      [-1, 0, 0],
      [
        [x1, y1, z1],
        [x1, y1, z2],
        [x1, y2, z2],
        [x1, y2, z1],
      ],
    ],
    right: [
      [1, 0, 0],
      [
        [x2, y1, z2],
        [x2, y1, z1],
        [x2, y2, z1],
        [x2, y2, z2],
      ],
    ],
    bottom: [
      [0, -1, 0],
      [
        [x1, y1, z1],
        [x2, y1, z1],
        [x2, y1, z2],
        [x1, y1, z2],
      ],
    ],
    top: [
      [0, 1, 0],
      [
        [x1, y2, z2],
        [x2, y2, z2],
        [x2, y2, z1],
        [x1, y2, z1],
      ],
    ],
    back: [
      [0, 0, -1],
      [
        [x2, y1, z1],
        [x1, y1, z1],
        [x1, y2, z1],
        [x2, y2, z1],
      ],
    ],
    front: [
      [0, 0, 1],
      [
        [x1, y1, z2],
        [x2, y1, z2],
        [x2, y2, z2],
        [x1, y2, z2],
      ],
    ],
  };
  const chosen = sides.map((side) => all[side]);
  const geometry = new BufferGeometry();
  const FACE = [0, 1, 2, 0, 2, 3];
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      chosen.flatMap(([, corners]) => FACE.flatMap((at) => corners[at]!)),
      3
    )
  );
  geometry.setAttribute(
    'normal',
    new Float32BufferAttribute(
      chosen.flatMap(([normal]) => FACE.flatMap(() => normal)),
      3
    )
  );
  return geometry;
};

/** Thinner than this, nobody counts the sides of a bar or misses its ends. */
const THIN_BAR = 0.031;

/** A straight bar between two points. */
export const bar = (from: Vector3, to: Vector3, thickness: number) => {
  const length = from.distanceTo(to);
  const shape =
    thickness < THIN_BAR
      ? new CylinderGeometry(
          thickness * 0.62,
          thickness * 0.62,
          length,
          3,
          1,
          true
        ).rotateX(Math.PI / 2)
      : new BoxGeometry(thickness, thickness, length);
  shape.userData.thickness = thickness;
  return shape.applyMatrix4(
    new Matrix4()
      .lookAt(to, from, new Vector3(0.01, 1, 0))
      .setPosition(from.clone().add(to).multiplyScalar(0.5))
  );
};

/** A moulding: a profile, given as out and up, run along the front. */
export const run = (
  profile: [out: number, up: number][],
  from: number,
  to: number
) =>
  new ExtrudeGeometry(
    new Shape().setFromPoints(
      profile.map(([out, up]) => new Vector3(-out, up, 0) as never)
    ),
    { depth: to - from, bevelEnabled: false }
  )
    .rotateY(Math.PI / 2)
    .translate(from, 0, 0);

/** Gives every face texture coordinates in metres, by the way it faces. */
const measureUvs = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uvs = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index += 1) {
    const [x, y, z] = [
      position.getX(index),
      position.getY(index),
      position.getZ(index),
    ];
    const [a, b, c] = [
      Math.abs(normal.getX(index)),
      Math.abs(normal.getY(index)),
      Math.abs(normal.getZ(index)),
    ];
    const [u, v] = c >= a && c >= b ? [x, y] : a >= b ? [z, y] : [x, z];
    uvs.set([u, v], index * 2);
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
};

/**
 * How far off a part matters. A `fine` one, a thin bar, is thinner than a
 * pixel from the next corner, and a `small` one throws no shadow worth drawing
 * from there.
 */
export type Size = 'fine' | 'small' | 'broad';
const FINE = 0.05;
const SMALL = 0.36;
const sizeOf = (geometry: BufferGeometry): Size => {
  const { thickness } = geometry.userData as { thickness?: number };
  if (thickness !== undefined) return thickness < FINE ? 'fine' : 'small';
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  // The middle one of the three, since a long thin thing is still thin.
  const [, across] = [max.x - min.x, max.y - min.y, max.z - min.z].toSorted(
    (a, b) => a - b
  );
  return across! < SMALL ? 'small' : 'broad';
};

/** Narrower than this from front to back, a ledge. */
const LEDGE = 0.35;

/**
 * The top of a narrow ledge, seen from across a street, is less than a pixel
 * high and mirrors the bright sky at that shallow angle: it showed as a row of
 * white dashes. It is lit as if it faced mostly forwards.
 */
const turnLedges = (geometry: BufferGeometry) => {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const normal = geometry.getAttribute('normal');
  if (!normal || max.z - min.z >= LEDGE) return;
  for (let index = 0; index < normal.count; index += 1) {
    if (normal.getY(index) > 0.5) normal.setXYZ(index, 0, 0.2, 0.98);
  }
};

/**
 * Collects the parts of something and joins those of one material, so that a
 * whole front costs only a few draws.
 */
export class Pieces {
  #parts = new Map<
    string,
    { name: KitMaterial; size: Size; geometries: BufferGeometry[] }
  >();

  add(material: KitMaterial, color: string, ...geometries: BufferGeometry[]) {
    const { r, g, b } = new Color(color);
    for (const geometry of geometries) {
      const size = sizeOf(geometry);
      const flat =
        material === 'enamel'
          ? toCreasedNormals(geometry, CREASE)
          : geometry.index
            ? geometry.toNonIndexed()
            : geometry;
      const count = flat.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      for (let index = 0; index < count; index += 1) {
        colors.set([r, g, b], index * 3);
      }
      turnLedges(flat);
      flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
      flat.deleteAttribute('uv');
      const key = `${material}-${size}`;
      const part = this.#parts.get(key);
      if (part) part.geometries.push(flat);
      else this.#parts.set(key, { name: material, size, geometries: [flat] });
    }
  }

  build(place = new Matrix4()) {
    const group = new Group();
    for (const { name, size, geometries } of this.#parts.values()) {
      const geometry = mergeGeometries(geometries);
      measureUvs(geometry);
      const mesh = new Mesh(geometry, kitMaterials[name] as Material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.size = size;
      group.add(mesh);
      geometries.forEach((part) => part.dispose());
    }
    group.applyMatrix4(place);
    return group;
  }
}
