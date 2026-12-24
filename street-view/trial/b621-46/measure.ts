/** Prints where on the plane z a point of a photo lies: x along the row, y. */
import { Vector3 } from 'three';
import { findCamera } from '../projector.ts';
import { PHOTOS } from './cameras.ts';

const solved = Object.fromEntries(
  Object.entries(PHOTOS).map(([name, photo]) => {
    const found = findCamera(photo);
    console.log(
      name,
      found.camera.position.toArray().map((v) => +v.toFixed(2)),
      Math.round(found.focal),
      found.off.map((v) => Math.round(v)).join(' ')
    );
    return [name, found.camera];
  })
);
/** Arguments: photo u v z, repeated. */
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 4) {
  const camera = solved[args[i]!]!;
  const [u, v, z] = [1, 2, 3].map((k) => Number(args[i + k]));
  const way = new Vector3(u! / 500 - 1, 1 - v! / 750, 0.5)
    .unproject(camera)
    .sub(camera.position);
  const at = camera.position
    .clone()
    .addScaledVector(way, (z! - camera.position.z) / way.z);
  console.log(args[i], u, v, '->', at.x.toFixed(2), at.y.toFixed(2));
}
