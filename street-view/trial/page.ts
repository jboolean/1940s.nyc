/** Shows one model of the trial. Driven by trial/look.ts. */
import {
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  WebGLRenderer,
} from 'three';
import { stand } from './stand.ts';

export type { Kit } from './stand.ts';

const name = new URLSearchParams(location.search).get('model')!;
const renderer = new WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
document.body.append(renderer.domElement);
const { photos, scene, seen, wrapped, model } = await stand(name, renderer);
const ground = new Mesh(
  new PlaneGeometry(80, 40),
  new MeshStandardMaterial({ color: '#8d8d8b' })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(5, -0.01, 0);
scene.add(ground);

let triangles = 0;
let meshes = 0;
model.traverse((part) => {
  if (!(part instanceof Mesh)) return;
  meshes += 1;
  const { index, attributes } = part.geometry;
  triangles += (index?.count ?? attributes.position.count) / 3;
});

const show = (
  view: string,
  width: number,
  height: number,
  eye?: number[],
  toward?: number[],
  isUnseen = false
) => {
  renderer.setSize(width, height);
  for (const { uniforms } of wrapped) uniforms.showsUnseen!.value = isUnseen;
  let camera = seen[Number(view) || 0]!.camera;
  if (eye && toward) {
    camera = new PerspectiveCamera(60, width / height, 0.1, 500);
    camera.position.set(eye[0]!, eye[1]!, eye[2]!);
    camera.lookAt(toward[0]!, toward[1]!, toward[2]!);
  }
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};
Object.assign(window, {
  show,
  /** For trial/bakePage.ts. */
  stage: { renderer, scene, model, photos },
  facts: {
    triangles,
    meshes,
    cameras: seen.map(({ camera, off, astray, focal }) => ({
      stands: camera.position.toArray().map((v) => +v.toFixed(2)),
      focal: Math.round(focal),
      off: off.map((v) => +v.toFixed(1)),
      centimetres: astray.map((v) => Math.round(v * 100)),
    })),
  },
});
document.body.dataset.ready = 'yes';
