import {
  BoxGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  Shape,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import {
  mergeGeometries,
  toCreasedNormals,
} from 'three/addons/utils/BufferGeometryUtils.js';
import { kitMaterials, type KitMaterial } from './materials.ts';

/** Car bodies are smooth up to this angle between faces, in radians. */
const CREASE = 0.8;

type Corner = [x: number, y: number, z: number];

/** A box between two corners. */
export const box = ([x1, y1, z1]: Corner, [x2, y2, z2]: Corner) =>
  new BoxGeometry(
    Math.abs(x2 - x1),
    Math.abs(y2 - y1),
    Math.abs(z2 - z1)
  ).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);

/** A straight bar between two points. */
export const bar = (from: Vector3, to: Vector3, thickness: number) => {
  const direction = to.clone().sub(from);
  return new BoxGeometry(thickness, thickness, direction.length()).applyMatrix4(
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
 * Collects the parts of something and joins those of one material, so that a
 * whole front costs only a few draws.
 */
export class Pieces {
  #parts = new Map<KitMaterial, BufferGeometry[]>();

  add(material: KitMaterial, color: string, ...geometries: BufferGeometry[]) {
    const { r, g, b } = new Color(color);
    for (const geometry of geometries) {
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
      flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
      flat.deleteAttribute('uv');
      const parts = this.#parts.get(material) ?? [];
      parts.push(flat);
      this.#parts.set(material, parts);
    }
  }

  build(place = new Matrix4()) {
    const group = new Group();
    for (const [name, parts] of this.#parts) {
      const geometry = mergeGeometries(parts);
      measureUvs(geometry);
      const mesh = new Mesh(geometry, kitMaterials[name] as Material);
      mesh.castShadow = name !== 'glass';
      mesh.receiveShadow = true;
      group.add(mesh);
      parts.forEach((part) => part.dispose());
    }
    group.applyMatrix4(place);
    return group;
  }
}
