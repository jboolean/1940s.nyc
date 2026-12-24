import {
  DefaultLoadingManager,
  HalfFloatType,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene as World,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { N8AOPass } from 'n8ao';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { baseOf, heightOn } from '../src/ground.ts';
import { bodyBehind } from '../src/houses.ts';
import type { Markers } from '../src/markers.ts';
import type { Scene } from '../src/scene.ts';
import { makeDarkroom } from './darkroomPanel.ts';
import { fieldOf, LENSES, magnified, USUAL_LENS } from './lens.ts';
import { planOfFinished } from './finished.ts';
import { makeFilmPass } from './filmPass.ts';
import { footing } from './footing.ts';
import { buildHouse, loadHouses } from './houses.ts';
import { lightWorld } from './light.ts';
import { richLight } from './litPhoto.ts';
import { makeMarkers } from './markers.ts';
import { makeMovement } from './movement.ts';
import { BLOCKS } from './blocks.ts';
import { showPanel, showSpot } from './panel.ts';
import { findPlaces, makeGround, viewOf } from './places.ts';
import { plainBlock } from './plain.ts';
import {
  buildingAt,
  disposeStill,
  makeStill,
  showFine,
  type HeightAt,
  type Part,
  type Still,
} from './still.ts';
import { makeShadowPass } from './stillShadow.ts';
import { buildStreets, isDrawn } from './street.ts';
import { lookAround } from './surroundings.ts';
import { setToneCurve } from './toneCurve.ts';

const sceneFiles = import.meta.glob<{ default: Scene }>(
  '../data/block-*/scene.json'
);
const markerFiles = import.meta.glob<{ default: Markers }>(
  '../data/block-*/markers.json'
);
const MARKERS_KEY = 'street-view-markers';
const LENS_KEY = 'street-view-lens';
/** Grain and soft photos hide what more pixels would show. */
const MAX_PIXEL_RATIO = 1.5;
const AMBIENT_SHADE = { aoRadius: 1.6, distanceFalloff: 1, intensity: 2.6 };
const COLOR_KEY = 'color-chosen';
/** Radio Row has no building modelled from its photos yet. */
const FIRST_BLOCK = 621;
const DIM_KEY = 'street-view-dim';
/** How much of the light an unfinished building loses. */
const DIM = 0.75;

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
/** A view for pictures: no interface, and nothing moves. */
const isStill = query.has('eye');

const renderer = new WebGLRenderer({
  canvas,
  powerPreference: 'high-performance',
  // A still view stops drawing, and its picture has to outlast the frame.
  preserveDrawingBuffer: isStill,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
// Every pass over a picture counts, not only the last.
renderer.info.autoReset = false;
const world = new World();
setToneCurve(renderer);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const { shadow, setRich } = await lightWorld(world);
const drawShadows = makeShadowPass(renderer, world, shadow);

const camera = new PerspectiveCamera(fieldOf(USUAL_LENS), 1, 0.1, 700);
const composer = new EffectComposer(
  renderer,
  new WebGLRenderTarget(1, 1, { type: HalfFloatType })
);
const shade = new N8AOPass(world, camera);
Object.assign(shade.configuration, AMBIENT_SHADE, {
  gammaCorrection: false,
  halfRes: true,
  // Would draw the glass and the wear on the ground twice more.
  transparencyAware: false,
});
const film = makeFilmPass();
composer.addPass(shade);
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass());
composer.addPass(film);

const raycaster = new Raycaster();
const markers = makeMarkers();
let hasMarkers = false;
/** Whether a wall or the like stands between a point and the eye. */
const isHidden = (point: Vector3) => {
  const toPoint = point.clone().sub(camera.position);
  const away = toPoint.length();
  raycaster.set(camera.position, toPoint.normalize());
  const [hit] = raycaster.intersectObjects(
    shownSets().map(({ drawn }) => drawn)
  );
  return Boolean(hit && hit.distance < away - 0.3);
};
const movement = makeMovement(camera, canvas, (event) => {
  const spot =
    hasMarkers && markers.at([event.clientX, event.clientY], camera, isHidden);
  if (spot) {
    showSpot(panel, spot);
    return;
  }
  const pointer = new Vector2(
    (event.clientX / innerWidth) * 2 - 1,
    1 - (event.clientY / innerHeight) * 2
  );
  raycaster.setFromCamera(pointer, camera);
  const [hit] = raycaster.intersectObjects(
    shownSets().map(({ drawn }) => drawn)
  );
  if (!hit) return;
  const building = buildingAt(hit);
  if (building) showPanel(panel, building);
  else if (movement.mode === 'step')
    movement.stepTo([hit.point.x, hit.point.z]);
});
world.add(movement.markers);

let shown: Scene | undefined;
let heightAt: HeightAt = () => 0;
/** Whether the models wear their photos, or show their bare shapes. */
let hasPhotos = query.get('photos') !== 'off';
/** What F never changes: streets and plain blocks. */
let base: Still | undefined;
/** The models, with and without photos, once each has been asked for. */
let switched = new Map<boolean, Still>();
type Wall = Parameters<typeof lookAround>[2][number];
let modelled: {
  part: Part;
  show: ReturnType<typeof buildHouse>['show'];
  wall: Wall;
}[] = [];

const shownSets = () =>
  [base, switched.get(hasPhotos)].filter((still) => still !== undefined);

const showModels = () => {
  if (!switched.has(hasPhotos)) {
    modelled.forEach(({ show }) => show(hasPhotos));
    const still = makeStill(
      modelled.map(({ part }) => part),
      heightAt,
      shadow.isFar
    );
    world.add(still.drawn, still.casters);
    switched.set(hasPhotos, still);
  }
  switched.forEach(({ drawn }, key) => {
    drawn.visible = key === hasPhotos;
  });
  shadow.isStale = true;
};
/** Needs every picture, since the walls light each other. */
const lightWalls = async () => {
  await picturesLoaded();
  drawFrame();
  lookAround(
    renderer,
    world,
    modelled.map(({ wall }) => wall)
  );
};
/** Everything that is drawn, shadows first where they are due. */
const drawFrame = () => {
  drawShadows(camera, (areShown) => {
    for (const { drawn, casters } of shownSets()) {
      drawn.visible = !areShown;
      casters.visible = areShown;
    }
  });
  for (const still of shownSets())
    showFine(still, camera.position, magnified(camera.fov));
  film.uniforms.depth!.value = shade.beautyRenderTarget.depthTexture;
  film.uniforms
    .toWorld!.value.copy(camera.matrixWorld)
    .multiply(camera.projectionMatrixInverse);
  composer.render();
  if (hasMarkers) {
    markers.draw(renderer, camera, shade.beautyRenderTarget.depthTexture!);
  }
};

const showBlock = async (block: number) => {
  const { default: plain } =
    await sceneFiles[`../data/block-${block}/scene.json`]!();
  const { scene, shapes } = await loadHouses(block, plain);
  const started = performance.now();
  shown = scene;
  heightAt = heightOn(scene.ground);
  for (const still of [base, ...switched.values()]) {
    if (still) disposeStill(still);
  }
  switched = new Map();
  modelled = [];
  const parts: Part[] = [{ object: buildStreets(scene, heightAt) }];
  for (const building of scene.buildings) {
    const { house } = building;
    const base = baseOf(heightAt, building.fronts, building.rings);
    if (!house) {
      const object = plainBlock(building.rings, building.height);
      parts.push({ object, building, base });
      continue;
    }
    const { object, wall, show } = buildHouse(
      house,
      shapes.get(house.facts.name)!,
      building.color
    );
    wall.surroundings.base.value = base;
    modelled.push({ part: { object, building, base }, show, wall });
    // Behind the model stands what is left of the building on the map.
    const { rings, height } = bodyBehind(house, building.rings);
    parts.push(
      { object: footing(house, building.rings), building, base },
      // The footing is its foot.
      { object: plainBlock(rings, height, 0), building, base }
    );
  }
  for (const { ring, height } of scene.masses) {
    const base = baseOf(heightAt, [], [ring]);
    parts.push({ object: plainBlock([ring], height), base });
  }
  base = makeStill(parts, heightAt, shadow.isFar);
  world.add(base.drawn, base.casters);
  showModels();
  film.uniforms.plan!.value?.dispose();
  film.uniforms.heights!.value?.dispose();
  const { plan, heights, area } = planOfFinished(scene, heightAt);
  Object.assign(film.uniforms.plan!, { value: plan });
  Object.assign(film.uniforms.heights!, { value: heights });
  Object.assign(film.uniforms.area!, { value: area });
  movement.setBlock(findPlaces(scene), makeGround(scene), heightAt);
  await showMarkers(scene);
  panel.hidden = true;
  document.querySelectorAll('#blocks button').forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String((button as HTMLElement).dataset.block === String(block))
    );
  });
  standAt(scene, query.get('lot'));
  // Read by src/check-speed.ts.
  document.body.dataset.workSeconds = String(
    (performance.now() - started) / 1000
  );
};

const counted = (count: number, what: string) =>
  `${count} ${what}${count === 1 ? '' : 's'}`;
/** Every recorded object of the block, whether the street shows it or not. */
const showMarkers = async (scene: Scene) => {
  const file = markerFiles[`../data/block-${scene.block}/markers.json`];
  const { waiting, markers: known } = file
    ? (await file()).default
    : { waiting: 0, markers: [] };
  const drawn = new Set(scene.items.filter(isDrawn).map(({ id }) => id));
  const spots = known.map((marker) => ({
    ...marker,
    isDrawn: drawn.has(marker.id),
  }));
  markers.setSpots(spots, heightAt);
  const wanting = spots.filter((spot) => !spot.isDrawn).length;
  byId('count').textContent =
    `${counted(wanting, 'object')} waiting for a model · ` +
    `${counted(waiting, 'sighting')} not yet placed`;
};

const TOGETHER_METERS = 40;
/** The finished building with the most other finished ones around it. */
const amongFinished = (buildings: Scene['buildings']) => {
  const finished = buildings.flatMap((building) =>
    building.house ? [{ building, spot: building.house.left }] : []
  );
  const around = ([x, z]: readonly number[]) =>
    finished.filter(
      ({ spot }) => Math.hypot(spot[0] - x!, spot[1] - z!) < TOGETHER_METERS
    ).length;
  return finished.toSorted((a, b) => around(b.spot) - around(a.spot))[0]
    ?.building;
};

/**
 * Stands before a lot's building; without one, where most buildings modelled
 * from their photos stand together. A fixed view gives `eye` and `toward`
 * instead. A lot of a neighbouring block is written with its block, as in
 * 622-61.
 */
const standAt = (scene: Scene, lotName: string | null) => {
  const [eye, toward] = ['eye', 'toward'].map((name) =>
    query.get(name)?.split(',').map(Number)
  );
  if (eye?.length === 3 && toward?.length === 3) {
    // Their heights count from the ground at each spot.
    const [position, target] = [eye, toward].map(
      ([x, y, z]) => new Vector3(x!, y! + heightAt(x!, z!), z!)
    );
    movement.stand(position!, target!.sub(position!));
    return;
  }
  const known = scene.buildings.filter(({ fronts }) => fronts.length > 0);
  const start =
    known.find(({ block, lots }) =>
      [String(lots[0]), `${block}-${lots[0]}`].includes(lotName ?? '')
    ) ??
    amongFinished(known) ??
    known[0]!;
  const { position, direction } = viewOf(scene, start);
  const [x, y, z] = position;
  const ground = heightAt(x, z);
  position[1] = y + ground;
  direction[1] += baseOf(heightAt, start.fronts, start.rings) - ground;
  movement.stand(new Vector3(...position), new Vector3(...direction));
};

for (const { block, name } of BLOCKS) {
  const button = document.createElement('button');
  button.textContent = name;
  button.dataset.block = String(block);
  button.addEventListener('click', () => {
    query.delete('lot');
    void showBlock(block).then(lightWalls);
  });
  byId('blocks').append(button);
}

const setColor = (inColor: boolean) => {
  film.uniforms.grey!.value = inColor ? 0 : 1;
  byId('color').textContent = inColor ? 'Black and white (B)' : 'Color (B)';
};
const isInColor = () => film.uniforms.grey!.value === 0;
const setPhotos = (isOn: boolean) => {
  if (isOn !== hasPhotos) {
    hasPhotos = isOn;
    showModels();
  }
  byId('photos').textContent = isOn ? 'Without photos (F)' : 'With photos (F)';
};
const setLight = (isRich: boolean) => {
  richLight.value = isRich ? 1 : 0;
  setRich(isRich);
  byId('light').textContent = isRich ? 'Plain light (L)' : 'Rich light (L)';
};
const setDim = (isDim: boolean) => {
  film.uniforms.dim!.value = isDim ? DIM : 0;
  byId('dim').textContent = isDim
    ? 'Show all buildings (N)'
    : 'Dim unfinished buildings (N)';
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
const darkroom = makeDarkroom({
  root: byId('darkroom'),
  opener: byId('darkroom-button'),
  isStored: !isStill,
  apply: film.setLook,
  onChange: () => {
    if (isInColor()) toggles.b!();
  },
});
const setMarkers = (isOn: boolean) => {
  hasMarkers = isOn;
  byId('markers').textContent = isOn ? 'Hide markers (K)' : 'Show markers (K)';
  byId('count').hidden = !isOn;
};
const toggles: Record<string, () => void> = {
  k: () => {
    setMarkers(!hasMarkers);
    localStorage.setItem(MARKERS_KEY, hasMarkers ? 'on' : 'off');
  },
  i: darkroom.toggle,
  b: () => {
    setColor(!isInColor());
    localStorage.setItem(COLOR_KEY, isInColor() ? 'on' : 'off');
  },
  f: () => setPhotos(!hasPhotos),
  l: () => setLight(richLight.value === 0),
  n: () => {
    const isDim = film.uniforms.dim!.value === 0;
    setDim(isDim);
    localStorage.setItem(DIM_KEY, isDim ? 'on' : 'off');
  },
  m: () => setMovement(movement.mode === 'step' ? 'walk' : 'step'),
};
byId('color').addEventListener('click', () => toggles.b!());
byId('photos').addEventListener('click', () => toggles.f!());
byId('light').addEventListener('click', () => toggles.l!());
byId('dim').addEventListener('click', () => toggles.n!());
byId('markers').addEventListener('click', () => toggles.k!());
byId('movement').addEventListener('click', () => toggles.m!());
window.addEventListener('keydown', ({ key, metaKey, ctrlKey, repeat }) => {
  if (!metaKey && !ctrlKey && !repeat) toggles[key.toLowerCase()]?.();
});

const lens = document.querySelector<HTMLInputElement>('#lens input')!;
const stored = Number(localStorage.getItem(LENS_KEY));
lens.max = String(LENSES.length - 1);
lens.value = String(
  LENSES.indexOf(!isStill && LENSES.includes(stored) ? stored : USUAL_LENS)
);
const setLens = () => {
  const length = LENSES[Number(lens.value)]!;
  document.querySelector('#lens output')!.textContent = `${length} mm`;
  lens.setAttribute('aria-valuetext', `${length} millimetres`);
  camera.fov = Number(query.get('fov')) || fieldOf(length);
  camera.updateProjectionMatrix();
};
lens.addEventListener('input', () => {
  query.delete('fov');
  setLens();
  localStorage.setItem(LENS_KEY, String(LENSES[Number(lens.value)]));
});
// The arrow keys walk; with the slider in hand they change the lens.
lens.addEventListener('keydown', (event) => event.stopPropagation());
// Else the keys would go on changing the lens.
lens.addEventListener('pointerup', () => lens.blur());

const resize = () => {
  camera.aspect = innerWidth / innerHeight;
  setLens();
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
};
window.addEventListener('resize', resize);
resize();

await showBlock(Number(query.get('block')) || FIRST_BLOCK);
setColor(
  query.has('color')
    ? query.get('color') === 'on'
    : localStorage.getItem(COLOR_KEY) === 'on'
);
setPhotos(hasPhotos);
setLight(query.get('light') !== 'plain');
setDim(
  query.has('dim') || isStill
    ? query.get('dim') === 'on'
    : localStorage.getItem(DIM_KEY) !== 'off'
);
// Pictures for checks show the street alone, unless they ask for markers.
setMarkers(
  query.has('markers') || isStill
    ? query.get('markers') === 'on'
    : localStorage.getItem(MARKERS_KEY) !== 'off'
);
if (isStill) {
  document.body.classList.add('no-interface');
  movement.markers.visible = false;
} else {
  setMovement('step');
}

await lightWalls();

const SETTLING_FRAMES = 2;
if (isStill) {
  // Nothing moves, so a few frames are enough. Drawing on would only slow
  // down the pictures, most of all on a computer without a GPU.
  const draw = () => {
    movement.update(0);
    renderer.info.reset();
    // The worst frame of a walk is one that draws the shadows too.
    shadow.isStale = true;
    drawFrame();
    // Read by src/check-speed.ts.
    const { calls, triangles } = renderer.info.render;
    Object.assign(document.body.dataset, { calls, triangles });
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
    setPhotos(query.get('photos') !== 'off');
    setLight(query.get('light') !== 'plain');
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
    // A frame's time may lie before `last`, after a long stretch of work: a
    // step back in time would fling a gliding camera far away.
    const seconds = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    movement.update(seconds);
    drawFrame();
    darkroom.measure(canvas, now);
  });
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
}
document.body.dataset.ready = 'yes';
