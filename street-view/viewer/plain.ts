import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  Vector2,
} from 'three';
import type { PlanPoint } from '../src/planMath.ts';

/** One quiet matte grey, for every wall and roof that nothing is known of. */
const grey = new MeshStandardMaterial({ color: '#8a8782', roughness: 1 });

/**
 * A building that the factory has not reached, or what is left of one behind
 * its model: its outlines at its height, with flat roofs. `deep` is how far
 * the walls reach into the ground, for a street that slopes.
 */
export const plainBlock = (
  rings: PlanPoint[][],
  height: number,
  deep = 1.6
) => {
  const group = new Group();
  for (const ring of rings) {
    const shape = new Shape(ring.map(([x, z]) => new Vector2(x, -z)));
    const mesh = new Mesh(
      new ExtrudeGeometry(shape, {
        depth: height + deep,
        bevelEnabled: false,
      })
        .rotateX(-Math.PI / 2)
        .translate(0, -deep, 0),
      grey
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
};
