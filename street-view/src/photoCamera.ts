import { isClear, solidsOf, viewOf } from '../viewer/places.ts';
import { dot, inside, type PlanPoint } from './planMath.ts';
import type { Scene, SceneBuilding } from './scene.ts';

/** The room a person needs. */
const BODY = 0.5;
const STEP = 0.5;
/** Any nearer, and the front no longer fits into the picture. */
const MIN_AWAY = 5;
/** The line of sight may end this far before the front. */
const BEFORE_FRONT = 0.6;
const EYE = { min: 1.2, max: 2.2 };

/**
 * A camera measured from a photo is a few metres off, most of all where the
 * photo looks along the street. One that stands in a wall, or behind one, is
 * moved towards its front until it stands free and sees it.
 */
const clearCamera = (
  scene: Scene,
  building: SceneBuilding,
  solids: PlanPoint[][],
  walls: PlanPoint[][]
): SceneBuilding['camera'] => {
  const { camera, fronts } = building;
  const front = fronts.find(({ photo }) => photo) ?? fronts[0];
  if (!camera || !front) return camera;
  const middle: PlanPoint = [
    (front.left[0] + front.right[0]) / 2 + front.normal[0] * BEFORE_FRONT,
    (front.left[1] + front.right[1]) / 2 + front.normal[1] * BEFORE_FRONT,
  ];
  const [x, , z] = camera.position;
  const reach = Math.hypot(x - middle[0], z - middle[1]);
  const at = (distance: number): PlanPoint => [
    middle[0] + ((x - middle[0]) * distance) / reach,
    middle[1] + ((z - middle[1]) * distance) / reach,
  ];
  const y = Math.min(EYE.max, Math.max(EYE.min, camera.position[1]));
  // Out from the front, for as long as nothing is in between.
  let best: PlanPoint | null = null;
  for (let distance = STEP; distance < reach + STEP; distance += STEP) {
    const point = at(Math.min(distance, reach));
    if (walls.some((ring) => inside(point, ring))) break;
    const away = dot(
      [point[0] - middle[0], point[1] - middle[1]],
      front.normal
    );
    if (away >= Math.min(MIN_AWAY, reach) && isClear(solids, point, BODY))
      best = point;
  }
  return best
    ? { ...camera, position: [best[0], y, best[1]] }
    : viewOf(scene, { ...building, camera: null });
};

export const clearCameras = (scene: Scene) => {
  const solids = solidsOf(scene);
  const walls = [
    ...scene.buildings.flatMap(({ rings }) => rings),
    ...scene.masses.map(({ ring }) => ring),
  ];
  let moved = 0;
  for (const building of scene.buildings) {
    const camera = clearCamera(scene, building, solids, walls);
    const [from, to] = [building.camera?.position, camera?.position];
    if (from && to && Math.hypot(from[0] - to[0], from[2] - to[2]) > STEP) {
      moved += 1;
    }
    building.camera = camera;
  }
  return moved;
};
