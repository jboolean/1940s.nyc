import {
  DataUtils,
  HalfFloatType,
  PerspectiveCamera,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Scene as World,
  type WebGLRenderer,
} from 'three';
import type { PlanPoint } from '../src/planMath.ts';

/**
 * The light that reaches a photographed wall from the sky, the street and the
 * houses across. Looked up once for each block: from four spots on each wall
 * the scene is drawn into a tiny picture, as the wall sees it.
 */
export type Surroundings = {
  /** Lower left, lower right, upper left, upper right. */
  light: Vector3[];
  corner: Vector2;
  along: Vector2;
  height: number;
  /** How high its foot stands. */
  base: { value: number };
};

/** Pixels each way. Only the average counts. */
const SIZE = 20;
/** A wall sees half the world; the rims that this leaves out add little. */
const FIELD = 140;
/** Metres out from the wall, clear of its cornice and fire escape. */
const OUT = 1.6;
/** Shares of a wall's width and height at which its spots lie. */
const SIDES = [0.12, 0.88] as const;
const LOW_METERS = 1.8;
const HIGH_SHARE = 0.85;

type Wall = { left: PlanPoint; right: PlanPoint; height: number };

export const surroundingsOf = ({ left, right, height }: Wall): Surroundings => {
  const along = new Vector2(right[0] - left[0], right[1] - left[1]);
  return {
    light: Array.from({ length: 4 }, () => new Vector3(1, 1, 1)),
    corner: new Vector2(...left),
    along,
    height,
    base: { value: 0 },
  };
};

/** How much each pixel lights the wall: its slant, and its share of the view. */
const WEIGHTS = Array.from({ length: SIZE * SIZE }, (_, index) => {
  const reach = Math.tan((FIELD * Math.PI) / 360);
  const at = (pixel: number) => ((pixel + 0.5) / SIZE - 0.5) * 2 * reach;
  const [x, y] = [at(index % SIZE), at(Math.floor(index / SIZE))];
  return 1 / (1 + x * x + y * y) ** 2;
});
const WHOLE = WEIGHTS.reduce((sum, weight) => sum + weight, 0);

export const lookAround = (
  renderer: WebGLRenderer,
  world: World,
  walls: { surroundings: Surroundings; normal: PlanPoint }[]
) => {
  const target = new WebGLRenderTarget(SIZE, SIZE, { type: HalfFloatType });
  const camera = new PerspectiveCamera(FIELD, 1, 0.1, 400);
  const pixels = new Uint16Array(SIZE * SIZE * 4);
  const found = walls.map(({ surroundings, normal: [x, z] }) => {
    const { corner, along, height, base } = surroundings;
    const heights = [LOW_METERS, Math.max(LOW_METERS, height * HIGH_SHARE)].map(
      (up) => up + base.value
    );
    return heights.flatMap((up) =>
      SIDES.map((side) => {
        camera.position.set(
          corner.x + along.x * side + x * OUT,
          up,
          corner.y + along.y * side + z * OUT
        );
        camera.lookAt(camera.position.x + x, up, camera.position.z + z);
        renderer.setRenderTarget(target);
        renderer.render(world, camera);
        renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
        const [red, green, blue] = [0, 1, 2].map(
          (channel) =>
            WEIGHTS.reduce(
              (sum, weight, index) =>
                sum +
                weight * DataUtils.fromHalfFloat(pixels[index * 4 + channel]!),
              0
            ) / WHOLE
        );
        return new Vector3(red, green, blue);
      })
    );
  });
  renderer.setRenderTarget(null);
  target.dispose();
  // Only now, or a wall's light would depend on which came first.
  found.forEach((lights, index) =>
    lights.forEach((light, spot) =>
      walls[index]!.surroundings.light[spot]!.copy(light)
    )
  );
};
