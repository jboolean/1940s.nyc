/**
 * Stands finished models side by side in a plain street. Driven by
 * factory/street.ts. Every model keeps its own place at 0, since its photo is
 * laid on from there: the eye moves instead, over one common picture.
 */
import {
  AmbientLight,
  BoxGeometry,
  Color,
  Fog,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import { lights, stand } from './stand.ts';

const query = new URLSearchParams(location.search);
const names = query.get('models')!.split(',');
const widths = query.get('widths')!.split(',').map(Number);
/** From wall to wall, and the sidewalk on each side, in metres. */
const across = Number(query.get('across'));
const walk = Number(query.get('walk'));
const long = widths.reduce((sum, width) => sum + width, 0);

const renderer = new WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.autoClear = false;
document.body.append(renderer.domElement);

const street = new Scene();
street.background = new Color('#d3d3d3');
street.fog = new Fog('#d3d3d3', 40, 260);
street.add(...lights(), new AmbientLight('#fff', 0.3));
const FAR = 200;
const slab = async (
  picture: string | null,
  grey: string,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  [z0, z1]: [number, number],
  metres = 4
) => {
  const material = new MeshStandardMaterial({ color: grey, roughness: 1 });
  if (picture) {
    const map = await new TextureLoader().loadAsync(`/surface/${picture}.jpg`);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
    map.repeat.set((x1 - x0) / metres, (z1 - z0 || y1 - y0) / metres);
    material.map = map;
  }
  const part = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material);
  part.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  street.add(part);
};
const ends: [number, number] = [-FAR, long + FAR];
await slab('sidewalk', '#ffffff', ends, [-0.3, 0], [-1, walk]);
await slab('sidewalk', '#ffffff', ends, [-0.3, 0], [across - walk, across + 1]);
await slab('asphalt', '#ffffff', ends, [-0.4, -0.15], [walk, across - walk]);
// Houses not built yet: plain blocks, as on the finished map.
let seed = 7;
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [from, step, z] of [
  [0, -1, [-12, 0]],
  [long, 1, [-12, 0]],
  [-FAR, 1, [across, across + 12]],
] as [number, number, [number, number]][])
  for (let x = from; Math.abs(x - from) < FAR;) {
    const to = x + step * (6 + 3 * next());
    const grey = Math.round(105 + 45 * next());
    await slab(
      null,
      `rgb(${grey},${grey},${grey})`,
      [Math.min(x, to), Math.max(x, to)],
      [0, 14 + 5 * next()],
      z
    );
    x = to;
  }

const houses: { scene: Scene; left: number }[] = [];
let left = 0;
for (const [i, name] of names.entries()) {
  const { scene } = await stand(name, renderer);
  scene.background = null;
  houses.push({ scene, left });
  left += widths[i]!;
}

Object.assign(window, {
  shot: (
    eye: number[],
    toward: number[],
    width: number,
    height: number,
    angle: number
  ) => {
    renderer.setSize(width, height);
    renderer.clear();
    for (const { scene, left } of [{ scene: street, left: 0 }, ...houses]) {
      const camera = new PerspectiveCamera(angle, width / height, 0.1, 500);
      camera.position.set(eye[0]! - left, eye[1]!, eye[2]!);
      camera.lookAt(toward[0]! - left, toward[1]!, toward[2]!);
      renderer.render(scene, camera);
    }
    return renderer.domElement.toDataURL('image/png');
  },
});
document.body.dataset.ready = 'yes';
