import {
  Matrix4,
  PerspectiveCamera,
  Vector3,
  WebGLRenderTarget,
  type Camera,
  type Frustum,
  type FrustumArray,
  type Light,
  type OrthographicCamera,
  type Scene as World,
  type Vector4,
  type WebGLRenderer,
} from 'three';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';

/**
 * The sun's two shadow maps, a sharp one near the walker and a broad one. The
 * maps of three.js follow the view and are drawn again in every pass of every
 * frame. Nothing here moves, so these lie around the walker, whichever way he
 * looks, and are drawn again only once he has gone some way.
 */
const NEAR = 0;
const FAR = 1;
/** Metres around the walker that each map covers. */
const REACH = [54, 210] as const;
const MOVED = 6;
/** No building is higher, so nothing further up the sun's way matters. */
const HIGHEST = 45;
/** The share of a map's depth in which it gives way to the next. */
const FADE = 0.1;
/** Pixels at a map's edge that soft shadows must not read across. */
const RIM = 3;

/** What three.js has in this class but does not declare. */
type Inner = {
  _cameras: OrthographicCamera[];
  _matrices: Matrix4[];
  _frustums: Frustum[];
  _viewports: Vector4[];
  _cascadeData: Vector4[];
  _updateMatrix: (
    camera: OrthographicCamera,
    matrix: Matrix4,
    frustum: Frustum,
    viewport: Vector4
  ) => void;
};

export class StillShadow extends SunLightShadow {
  /** Set to draw the maps again although the walker has not moved. */
  isStale = true;
  #center = new Vector3();
  /** How deep into the view the maps reach on this shape of screen. */
  #corner = 1;

  isFar = (frustum: Frustum | FrustumArray) => frustum === this.getFrustum(FAR);

  /** Whether the maps have to be drawn again for this camera. */
  follow({ position, projectionMatrixInverse }: PerspectiveCamera) {
    const corner = new Vector3(1, 1, -1).applyMatrix4(projectionMatrixInverse);
    this.#corner = corner.length() / -corner.z;
    const isMoved = position.distanceTo(this.#center) > MOVED;
    if (!isMoved && !this.isStale) return false;
    this.#center.copy(position);
    this.isStale = false;
    return true;
  }

  override updateMatrices(light: Light) {
    const inner = this as unknown as Inner;
    const down = light.position.clone().negate().normalize();
    const turn = new Matrix4().lookAt(
      new Vector3(),
      down,
      new Vector3(0, 1, 0)
    );
    const back = turn.clone().transpose();
    let begin = -1e10;
    for (const index of [NEAR, FAR]) {
      const rim = RIM / this.mapSize.x;
      const viewport = inner._viewports[index]!;
      viewport.set(index + rim, rim, 1 - 2 * rim, 1 - 2 * rim);
      const reach = REACH[index]!;
      const end = (reach - MOVED) / this.#corner;
      const fade = end * (1 - FADE);
      inner._cascadeData[index]!.set(begin, end, fade, 0);
      begin = fade;

      // Moved by whole pixels of the map, or edges would crawl.
      const pixel = (2 * reach) / (this.mapSize.x * (1 - 2 * rim));
      const middle = this.#center.clone().applyMatrix4(back);
      middle.x = Math.round(middle.x / pixel) * pixel;
      middle.y = Math.round(middle.y / pixel) * pixel;
      const above = REACH[FAR] + HIGHEST / -down.y;
      middle.z += above;
      const camera = inner._cameras[index]!;
      camera.position.copy(middle.applyMatrix4(turn));
      camera.quaternion.setFromRotationMatrix(turn);
      Object.assign(camera, {
        left: -reach,
        right: reach,
        top: reach,
        bottom: -reach,
        near: 0.5,
        far: above + REACH[FAR],
      });
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      inner._updateMatrix(
        camera,
        inner._matrices[index]!,
        inner._frustums[index]!,
        viewport
      );
    }
  }
}

/**
 * Draws the shadow maps when they are due. The shapes that throw shadows stand
 * in the world only for that one pass, which draws nothing else: its camera
 * sees no further than its own lens.
 */
export const makeShadowPass = (
  renderer: WebGLRenderer,
  world: World,
  shadow: StillShadow
) => {
  const blind = new PerspectiveCamera(1, 1, 1e-5, 2e-5);
  const nowhere = new WebGLRenderTarget(1, 1);
  renderer.shadowMap.autoUpdate = false;
  return (
    camera: PerspectiveCamera,
    showCasters: (areShown: boolean) => void
  ) => {
    if (!shadow.follow(camera)) return;
    const { background } = world;
    world.background = null;
    showCasters(true);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(nowhere);
    renderer.render(world, blind as Camera);
    renderer.setRenderTarget(null);
    showCasters(false);
    world.background = background;
  };
};
