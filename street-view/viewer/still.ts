import {
  Box3,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Frustum,
  type FrustumArray,
  type Material,
  type Object3D,
} from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import type { SceneBuilding } from '../src/scene.ts';
import { sunDirection } from './light.ts';
import type { Size } from './pieces.ts';

/**
 * Nothing in a block moves. Everything of one material is therefore joined
 * into a few big meshes, one for each square of ground, so that a view costs
 * hundreds of draws and not thousands, and squares out of view cost nothing.
 */
const SQUARE = 48;
/** Of small things that throw shadows, which only the near map takes. */
const SMALL_SQUARE = 24;
/** Bars further off than this are thinner than a third of a pixel. */
const FINE_REACH = 95;

export type Part = {
  object: Object3D;
  building?: SceneBuilding;
  /** How high the ground is where it stands; it stays level. */
  base?: number;
};

export type HeightAt = (x: number, z: number) => number;

/** `userData.lies` of what bends with the ground instead of standing on it. */
export const ALONG_GROUND = 'along the ground';
/** Metres between the corners of what bends. */
const BENDS_EVERY = 4;
const cutToBend = new TessellateModifier(BENDS_EVERY, 24);

/** A number to stand level at that height, or that it follows the ground. */
type Lies = number | typeof ALONG_GROUND;
const liesOf = (object: Object3D | null, base: number): Lies =>
  object ? (object.userData.lies ?? liesOf(object.parent, base)) : base;

/** What is drawn, and the plain shapes that throw its shadows. */
export type Still = { drawn: Group; casters: Group };

type Entry = {
  mesh: Mesh;
  building: SceneBuilding | undefined;
  lift: HeightAt;
};

/** The building of each stretch of a joined mesh's triangles. */
type Owners = { from: number; building: SceneBuilding | undefined }[];

const shadowMaterial = new MeshBasicMaterial();

const isShown = (object: Object3D | null): boolean =>
  !object || (object.visible && isShown(object.parent));

const sizeOf = (mesh: Mesh) => mesh.userData.size as Size | undefined;
const isBroad = (mesh: Mesh) => (sizeOf(mesh) ?? 'broad') === 'broad';
const isFine = (mesh: Mesh) => sizeOf(mesh) === 'fine';

const trianglesOf = ({ index, attributes }: BufferGeometry) =>
  (index?.count ?? attributes.position!.count) / 3;

/** Joins meshes into one geometry that stands in the world's own axes. */
const join = (entries: Entry[], names: string[]) => {
  const corners = entries.reduce(
    (sum, { mesh }) => sum + trianglesOf(mesh.geometry) * 3,
    0
  );
  const joined = new BufferGeometry();
  for (const name of names) {
    const size = name === 'uv' ? 2 : 3;
    const values = new Float32Array(corners * size);
    const point = new Vector3();
    const turned = new Matrix3();
    let next = 0;
    for (const { mesh, lift } of entries) {
      const { index, attributes } = mesh.geometry as BufferGeometry;
      const source = attributes[name]!;
      const count = trianglesOf(mesh.geometry) * 3;
      turned.getNormalMatrix(mesh.matrixWorld);
      for (let corner = 0; corner < count; corner += 1) {
        const at = index ? index.getX(corner) : corner;
        if (size === 2) {
          values[next] = source.getX(at);
          values[next + 1] = source.getY(at);
        } else {
          point.fromBufferAttribute(source, at);
          if (name === 'position') {
            point.applyMatrix4(mesh.matrixWorld);
            point.y += lift(point.x, point.z);
          }
          if (name === 'normal') point.applyNormalMatrix(turned);
          point.toArray(values, next);
        }
        next += size;
      }
    }
    joined.setAttribute(name, new Float32BufferAttribute(values, size));
  }
  joined.computeBoundingSphere();
  return joined;
};

/**
 * Only what faces away from the sun, since the shadow maps are drawn from the
 * back faces. The sun stands still, so the others can go beforehand.
 */
const joinCasters = (entries: Entry[], sun: Vector3) => {
  const corners: number[] = [];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const [ab, ac] = [new Vector3(), new Vector3()];
  for (const { mesh, lift } of entries) {
    const { index, attributes } = mesh.geometry as BufferGeometry;
    const count = trianglesOf(mesh.geometry) * 3;
    for (let corner = 0; corner < count; corner += 3) {
      for (const [offset, point] of [a, b, c].entries()) {
        const at = index ? index.getX(corner + offset) : corner + offset;
        point
          .fromBufferAttribute(attributes.position!, at)
          .applyMatrix4(mesh.matrixWorld);
        point.y += lift(point.x, point.z);
      }
      ab.subVectors(b, a);
      if (ab.cross(ac.subVectors(c, a)).dot(sun) >= 0) continue;
      corners.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  }
  const joined = new BufferGeometry();
  joined.setAttribute('position', new Float32BufferAttribute(corners, 3));
  joined.computeBoundingSphere();
  return joined;
};

const ownersOf = (entries: Entry[]): Owners => {
  let from = 0;
  return entries.map(({ mesh, building }) => {
    const owner = { from, building };
    from += trianglesOf(mesh.geometry);
    return owner;
  });
};

/** The building that a click has hit, from the triangle it fell on. */
export const buildingAt = ({
  object,
  faceIndex,
}: {
  object: Object3D;
  faceIndex?: number | null;
}) =>
  (object.userData.owners as Owners | undefined)?.findLast(
    ({ from }) => from <= (faceIndex ?? 0)
  )?.building;

/**
 * Joins the visible meshes of these parts. `isFar` tells the shadow frustum
 * that takes only what throws a broad shadow.
 */
export const makeStill = (
  parts: Part[],
  heightAt: HeightAt,
  isFar: (frustum: Frustum | FrustumArray) => boolean
): Still => {
  const byMaterial = new Map<string, Entry[]>();
  const byShadow = new Map<string, Entry[]>();
  const put = (map: Map<string, Entry[]>, key: string, entry: Entry) => {
    const list = map.get(key);
    if (list) list.push(entry);
    else map.set(key, [entry]);
  };
  const [box, middle] = [new Box3(), new Vector3()];
  for (const { object, building, base = 0 } of parts) {
    object.updateMatrixWorld(true);
    object.traverse((mesh) => {
      if (!(mesh instanceof Mesh) || !isShown(mesh)) return;
      const lies = liesOf(mesh, base);
      if (lies === ALONG_GROUND) {
        mesh.geometry = cutToBend.modify(mesh.geometry as BufferGeometry);
      }
      const geometry = mesh.geometry as BufferGeometry;
      if (trianglesOf(geometry) === 0) return;
      geometry.computeBoundingBox();
      box.copy(geometry.boundingBox!).applyMatrix4(mesh.matrixWorld);
      box.getCenter(middle);
      const squareOf = (size: number) =>
        [middle.x, middle.z].map((at) => Math.floor(at / size)).join();
      const material = mesh.material as Material;
      const lift = lies === ALONG_GROUND ? heightAt : () => lies;
      const entry = { mesh, building, lift };
      put(
        byMaterial,
        `${material.id}|${squareOf(SQUARE)}|${mesh.receiveShadow}|${mesh.renderOrder}|${isFine(mesh)}`,
        entry
      );
      if (mesh.castShadow) {
        const isWide = isBroad(mesh);
        put(
          byShadow,
          `${squareOf(isWide ? SQUARE : SMALL_SQUARE)}|${isWide}`,
          entry
        );
      }
    });
  }

  const [drawn, casters] = [new Group(), new Group()];
  for (const entries of byShadow.values()) {
    const mesh = new Mesh(joinCasters(entries, sunDirection), shadowMaterial);
    mesh.castShadow = true;
    if (!isBroad(entries[0]!.mesh)) {
      const { intersectsFrustum } = mesh;
      mesh.intersectsFrustum = (frustum) =>
        !isFar(frustum) && intersectsFrustum.call(mesh, frustum);
    }
    casters.add(mesh);
  }
  casters.visible = false;
  for (const entries of byMaterial.values()) {
    const { material, receiveShadow, renderOrder } = entries[0]!.mesh;
    const hasPicture = 'map' in material && material.map !== null;
    const isColored = 'vertexColors' in material && material.vertexColors;
    const mesh = new Mesh(
      join(entries, [
        'position',
        'normal',
        ...(hasPicture ? ['uv'] : []),
        ...(isColored ? ['color'] : []),
      ]),
      material
    );
    Object.assign(mesh, { receiveShadow, renderOrder });
    mesh.userData.owners = ownersOf(entries);
    mesh.userData.isFine = isFine(entries[0]!.mesh);
    drawn.add(mesh);
  }
  for (const group of [drawn, casters]) {
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
  }
  for (const entries of byMaterial.values()) {
    entries.forEach(({ mesh }) => (mesh.geometry as BufferGeometry).dispose());
  }
  // The fronts stay to make their other version; their meshes need not.
  for (const { object } of parts) object.clear();
  return { drawn, casters };
};

/** Leaves out what is too thin to see from here. */
export const showFine = ({ drawn }: Still, from: Vector3, zoom: number) => {
  for (const mesh of drawn.children) {
    if (!(mesh instanceof Mesh) || !mesh.userData.isFine) continue;
    const { center, radius } = (mesh.geometry as BufferGeometry)
      .boundingSphere!;
    mesh.visible = center.distanceTo(from) - radius < FINE_REACH * zoom;
  }
};

export const disposeStill = ({ drawn, casters }: Still) => {
  for (const group of [drawn, casters]) {
    group.removeFromParent();
    group.traverse((object) => {
      if (object instanceof Mesh) (object.geometry as BufferGeometry).dispose();
    });
  }
};
