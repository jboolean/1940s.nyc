import {
  DefaultLoadingManager,
  Group,
  HalfFloatType,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene as World,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Object3D,
} from 'three';
import { N8AOPass } from 'n8ao';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import type { Scene, SceneBuilding } from '../src/scene.ts';
import { seeded } from '../src/seed.ts';
import { buildBody } from './bodies.ts';
import { makeFilmPass } from './filmPass.ts';
import { buildFront, type FrontVersion } from './fronts.ts';
import { lightWorld } from './light.ts';
import { makeMovement } from './movement.ts';
import { showPanel } from './panel.ts';
import { findPlaces, makeGround, viewOf } from './places.ts';
import { loadLettering } from './signs.ts';
import { buildStreets } from './street.ts';
import { setToneCurve } from './toneCurve.ts';

const sceneFiles = import.meta.glob<{ default: Scene }>(
  '../data/block-*/scene.json'
);
const BLOCKS = [
  { block: 59, name: 'Radio Row' },
  { block: 621, name: 'West Village' },
];
/** Same as the tax photographers' lens; see FOCAL_LENGTH in src/camera.ts. */
const PHOTO_FIELD_OF_VIEW = (2 * Math.atan(750 / 1400) * 180) / Math.PI;
const FIELD_OF_VIEW = 62;
const MAX_PIXEL_RATIO = 2;
const AMBIENT_SHADE = { aoRadius: 1.6, distanceFalloff: 1, intensity: 2.6 };
const COLOR_KEY = 'street-view-color';

let isLoading = false;
DefaultLoadingManager.onStart = () => {
  isLoading = true;
};
DefaultLoadingManager.onLoad = () => {
  isLoading = false;
};
const picturesLoaded = async () => {
  while (isLoading) await new Promise(requestAnimationFrame);
};

const byId = (id: string) => document.getElementById(id)!;
const canvas = byId('view') as HTMLCanvasElement;
const panel = byId('panel');
let query = new URLSearchParams(location.search);
const isPhotoView = query.has('lot') && query.get('view') === 'photo';
/** A view for pictures: no interface, and nothing moves. */
const isStill = isPhotoView || query.has('eye');

const renderer = new WebGLRenderer({
  canvas,
  powerPreference: 'high-performance',
  // A still view stops drawing, and its picture has to outlast the frame.
  preserveDrawingBuffer: isStill,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
const world = new World();
setToneCurve(renderer);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
await Promise.all([lightWorld(world), loadLettering()]);

const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 700);
const composer = new EffectComposer(
  renderer,
  new WebGLRenderTarget(1, 1, { type: HalfFloatType })
);
const shade = new N8AOPass(world, camera);
Object.assign(shade.configuration, AMBIENT_SHADE, { gammaCorrection: false });
const film = makeFilmPass();
composer.addPass(shade);
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass());
composer.addPass(film);

const raycaster = new Raycaster();
const movement = makeMovement(camera, canvas, (event) => {
  const pointer = new Vector2(
    (event.clientX / innerWidth) * 2 - 1,
    1 - (event.clientY / innerHeight) * 2
  );
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster
    .intersectObject(content, true)
    .find(({ object }) => isShown(object));
  if (!hit) return;
  const building = buildingOf(hit.object);
  if (building) showPanel(panel, building);
  else if (movement.mode === 'step')
    movement.stepTo([hit.point.x, hit.point.z]);
});
world.add(movement.markers);

const isShown = (object: Object3D | null): boolean =>
  !object || (object.visible && isShown(object.parent));
const buildingOf = (object: Object3D | null): SceneBuilding | undefined =>
  object
    ? ((object.userData.building as SceneBuilding | undefined) ??
      buildingOf(object.parent))
    : undefined;

let content = new Group();
let shown: Scene | undefined;
let fronts: ReturnType<typeof buildFront>[] = [];
let version: FrontVersion = query.get('fronts') === 'kit' ? 'kit' : 'photo';

const showBlock = async (block: number) => {
  const { default: scene } =
    await sceneFiles[`../data/block-${block}/scene.json`]!();
  shown = scene;
  world.remove(content);
  content.traverse((object) => {
    if (object instanceof Mesh) object.geometry.dispose();
  });
  content = new Group();
  fronts = [];
  content.add(buildStreets(scene));
  for (const building of scene.buildings) {
    const group = new Group();
    group.userData.building = building;
    for (const ring of building.rings) {
      group.add(
        ...buildBody(
          ring,
          building.height,
          building.fronts,
          building.look.colors.wall
        )
      );
    }
    for (const front of building.fronts) {
      const built = buildFront(front, building.look, seeded(front.id) * 1000);
      built.show(version);
      fronts.push(built);
      group.add(built.holder);
    }
    content.add(group);
  }
  for (const { ring, height, look, fronts: invented } of scene.masses) {
    content.add(...buildBody(ring, height, invented, look.colors.wall));
    for (const front of invented) {
      const built = buildFront(front, look, seeded(front.id) * 1000);
      built.show('kit');
      content.add(built.holder);
    }
  }
  world.add(content);
  movement.setBlock(findPlaces(scene), makeGround(scene));
  panel.hidden = true;
  document.querySelectorAll('#blocks button').forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String((button as HTMLElement).dataset.block === String(block))
    );
  });
  standAt(scene, query.get('lot'));
};

/**
 * Stands where a lot's photo was taken from; without one, before the first
 * photographed building. A fixed view gives `eye` and `toward` instead.
 * A lot of a neighbouring block is written with its block, as in 622-61.
 */
const standAt = (scene: Scene, lotName: string | null) => {
  const [eye, toward] = ['eye', 'toward'].map((name) =>
    query.get(name)?.split(',').map(Number)
  );
  if (eye?.length === 3 && toward?.length === 3) {
    const position = new Vector3(...eye);
    movement.stand(position, new Vector3(...toward).sub(position));
    return;
  }
  const photographed = scene.buildings.filter(({ camera: spot }) => spot);
  const start =
    photographed.find(({ block, lots }) =>
      [String(lots[0]), `${block}-${lots[0]}`].includes(lotName ?? '')
    ) ??
    photographed.find(({ fronts }) => fronts.some(({ photo }) => photo)) ??
    photographed[0]!;
  const { position, direction } = isPhotoView
    ? start.camera!
    : viewOf(scene, start);
  movement.stand(new Vector3(...position), new Vector3(...direction));
};

for (const { block, name } of BLOCKS) {
  const button = document.createElement('button');
  button.textContent = name;
  button.dataset.block = String(block);
  button.addEventListener('click', () => {
    query.delete('lot');
    void showBlock(block);
  });
  byId('blocks').append(button);
}

const setColor = (inColor: boolean) => {
  film.uniforms.grey!.value = inColor ? 0 : 1;
  localStorage.setItem(COLOR_KEY, inColor ? 'on' : 'off');
  byId('color').textContent = inColor ? 'Black and white (B)' : 'Color (B)';
};
const isInColor = () => film.uniforms.grey!.value === 0;
const setVersion = (next: FrontVersion) => {
  version = next;
  fronts.forEach(({ show }) => show(version));
  byId('fronts').textContent =
    version === 'photo' ? 'Drawn fronts (F)' : 'Photo fronts (F)';
};
const setMovement = (next: 'step' | 'walk') => {
  movement.setMode(next);
  byId('movement').textContent =
    next === 'step' ? 'Walk freely (M)' : 'Step from point to point (M)';
  byId('help').textContent =
    next === 'step'
      ? 'Click the ground or press up and down to step. Drag to look. Click a building for its photo.'
      : 'W A S D or arrows to walk, Shift to hurry. Drag to look. Click a building for its photo.';
};
const toggles: Record<string, () => void> = {
  b: () => setColor(!isInColor()),
  f: () => setVersion(version === 'photo' ? 'kit' : 'photo'),
  m: () => setMovement(movement.mode === 'step' ? 'walk' : 'step'),
};
byId('color').addEventListener('click', () => toggles.b!());
byId('fronts').addEventListener('click', () => toggles.f!());
byId('movement').addEventListener('click', () => toggles.m!());
window.addEventListener('keydown', ({ key, metaKey, ctrlKey, repeat }) => {
  if (!metaKey && !ctrlKey && !repeat) toggles[key.toLowerCase()]?.();
});

const resize = () => {
  camera.aspect = innerWidth / innerHeight;
  camera.fov =
    Number(query.get('fov')) ||
    (isPhotoView ? PHOTO_FIELD_OF_VIEW : FIELD_OF_VIEW);
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
};
window.addEventListener('resize', resize);
resize();

await showBlock(Number(query.get('block')) || BLOCKS[0]!.block);
setColor(
  query.has('color')
    ? query.get('color') !== 'off'
    : localStorage.getItem(COLOR_KEY) !== 'off'
);
setVersion(version);
if (isStill) {
  document.body.classList.add('no-interface');
  movement.markers.visible = false;
} else {
  setMovement('step');
}

await picturesLoaded();

const SETTLING_FRAMES = 2;
if (isStill) {
  // Nothing moves, so a few frames are enough. Drawing on would only slow
  // down the pictures, most of all on a computer without a GPU.
  const draw = () => {
    movement.update(0);
    composer.render();
  };
  const drawSettled = async () => {
    for (let frame = 0; frame < SETTLING_FRAMES; frame += 1) {
      draw();
      await new Promise(requestAnimationFrame);
    }
  };
  await drawSettled();
  // The next view of the same block, without loading everything again.
  window.addEventListener('street-view:look', (event) => {
    document.body.dataset.ready = 'no';
    query = new URLSearchParams((event as CustomEvent<string>).detail);
    resize();
    setVersion(query.get('fronts') === 'kit' ? 'kit' : 'photo');
    standAt(shown!, query.get('lot'));
    void picturesLoaded()
      .then(drawSettled)
      .then(() => {
        document.body.dataset.ready = 'yes';
      });
  });
  window.addEventListener('resize', draw);
} else {
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    movement.update(seconds);
    composer.render();
  });
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
}
document.body.dataset.ready = 'yes';
