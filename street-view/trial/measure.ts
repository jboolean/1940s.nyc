/**
 * Solves the cameras of a row and says where on a plane z a point of a photo
 * lies (x along the row, y). Usage:
 * node trial/measure.ts <folder with cameras.ts> [photo u v z]...
 */
import { Vector3 } from 'three';
import { findCamera, type Photo } from './projector.ts';

const [folder, ...args] = process.argv.slice(2);
const { PHOTOS } = (await import(`./${folder}/cameras.ts`)) as {
  PHOTOS: Record<string, Photo>;
};
const solved = Object.fromEntries(
  Object.entries(PHOTOS).map(([name, photo]) => {
    const found = findCamera(photo);
    console.log(
      name,
      'stands',
      found.camera.position.toArray().map((v) => +v.toFixed(2)),
      'focal',
      Math.round(found.focal),
      'off',
      found.off.map((v) => Math.round(v)).join(' ')
    );
    return [name, found.camera];
  })
);
for (let i = 0; i < args.length; i += 4) {
  const camera = solved[args[i]!]!;
  const [u, v, z] = [1, 2, 3].map((k) => Number(args[i + k]));
  const way = new Vector3(u! / 500 - 1, 1 - v! / 750, 0.5)
    .unproject(camera)
    .sub(camera.position);
  const spot = camera.position
    .clone()
    .addScaledVector(way, (z! - camera.position.z) / way.z);
  console.log(args[i], u, v, '->', spot.x.toFixed(2), spot.y.toFixed(2));
}
