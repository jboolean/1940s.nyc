/**
 * Wraps a photo around a model the way a slide projector would: every point
 * of the model takes the colour of the spot of the photo where it is seen.
 */
import {
  Color,
  DepthTexture,
  Matrix4,
  PerspectiveCamera,
  ShaderMaterial,
  type Texture,
  Vector3,
  WebGLRenderTarget,
} from 'three';

/** Photo places run from 0 to 1000 across and 0 to 1500 down. */
export const GRID = [1000, 1500] as const;
export type Pair = { at: [number, number, number]; seen: [number, number] };
export type Photo = {
  id: string;
  /** Points of the model and where the photo shows them: 6 or more. */
  pairs: Pair[];
  /** A first guess: where the photographer stood, in metres. */
  start: [number, number, number];
  /** Outlines of cars, people and so on, which must not be projected. */
  masks?: [number, number][][];
  /** The greys of the front that become black and white. */
  levels?: [number, number];
};

type Unknowns = number[];

const cameraOf = ([x, y, z, yaw, pitch, roll, focal]: Unknowns) => {
  const fov = (2 * Math.atan(GRID[1] / 2 / focal!) * 180) / Math.PI;
  const camera = new PerspectiveCamera(fov, GRID[0] / GRID[1], 0.3, 500);
  camera.position.set(x!, y!, z!);
  camera.rotation.set(pitch!, yaw!, roll!, 'YXZ');
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
};

const seenFrom = (camera: PerspectiveCamera, at: Pair['at']) => {
  const point = new Vector3(...at).project(camera);
  return [
    ((point.x + 1) / 2) * GRID[0],
    ((1 - point.y) / 2) * GRID[1],
  ] as const;
};

const solve = (matrix: number[][], right: number[]) => {
  const size = right.length;
  const rows = matrix.map((row, i) => [...row, right[i]!]);
  for (let i = 0; i < size; i += 1) {
    let best = i;
    for (let j = i + 1; j < size; j += 1)
      if (Math.abs(rows[j]![i]!) > Math.abs(rows[best]![i]!)) best = j;
    [rows[i], rows[best]] = [rows[best]!, rows[i]!];
    for (let j = 0; j < size; j += 1) {
      if (j === i) continue;
      const share = rows[j]![i]! / rows[i]![i]!;
      for (let k = i; k <= size; k += 1) rows[j]![k]! -= share * rows[i]![k]!;
    }
  }
  return rows.map((row, i) => row[size]! / row[i]!);
};

/** Finds where the photographer stood, by steps that lessen the misfit. */
export const findCamera = ({ pairs, start }: Photo) => {
  const middle = pairs
    .reduce((sum, { at }) => sum.add(new Vector3(...at)), new Vector3())
    .divideScalar(pairs.length);
  const away = middle.clone().sub(new Vector3(...start));
  const errors = (now: Unknowns) => {
    const camera = cameraOf(now);
    return pairs.flatMap(({ at, seen }) => {
      const [x, y] = seenFrom(camera, at);
      return [x - seen[0], y - seen[1]];
    });
  };
  const sum = (list: number[]) => list.reduce((all, one) => all + one ** 2, 0);
  let now: Unknowns = [
    ...start,
    Math.atan2(-away.x, -away.z),
    Math.atan2(away.y, Math.hypot(away.x, away.z)),
    0,
    1400,
  ];
  // Few points say little about the lens, so it is held near its usual value.
  const usual = (values: Unknowns) => (values[6]! - 1400) / 40;
  let damping = 1;
  let miss = sum(errors(now)) + usual(now) ** 2;
  const steps = [0.01, 0.01, 0.01, 1e-4, 1e-4, 1e-4, 1];
  for (let round = 0; round < 300; round += 1) {
    const base = [...errors(now), usual(now)];
    const slopes = steps.map((step, i) => {
      const moved = now.map((value, j) => (i === j ? value + step : value));
      return [...errors(moved), usual(moved)].map(
        (error, j) => (error - base[j]!) / step
      );
    });
    const normal = slopes.map((a, i) =>
      slopes.map(
        (b, j) =>
          a.reduce((all, one, k) => all + one * b[k]!, 0) *
          (i === j ? 1 + damping : 1)
      )
    );
    const right = slopes.map((a) =>
      a.reduce((all, one, k) => all - one * base[k]!, 0)
    );
    const change = solve(normal, right);
    const next = now.map((value, i) => value + change[i]!);
    const nextMiss = sum(errors(next)) + usual(next) ** 2;
    if (nextMiss < miss) {
      now = next;
      miss = nextMiss;
      damping = Math.max(1e-7, damping / 4);
    } else damping = Math.min(1e9, damping * 5);
  }
  const camera = cameraOf(now);
  const off = pairs.map(({ at, seen }) => {
    const [x, y] = seenFrom(camera, at);
    return Math.hypot(x - seen[0], y - seen[1]);
  });
  /** The same misses on the building, in metres: what a steep photo hides. */
  const astray = pairs.map(({ at, seen }) => {
    const ray = new Vector3(
      (seen[0] / GRID[0]) * 2 - 1,
      1 - (seen[1] / GRID[1]) * 2,
      0.5
    )
      .unproject(camera)
      .sub(camera.position);
    const far = (at[2] - camera.position.z) / ray.z;
    return ray
      .multiplyScalar(far)
      .add(camera.position)
      .distanceTo(new Vector3(...at));
  });
  return { camera, off, astray, focal: now[6]! };
};

export const depthTarget = () => {
  const target = new WebGLRenderTarget(1400, 2100);
  target.depthTexture = new DepthTexture(1400, 2100);
  return target;
};

/**
 * Where the photo does not see a point (beside its edge, behind another part,
 * behind a masked car), `fill` shows: a colour, or a picture with its own uv.
 */
export const projected = (
  photo: Texture,
  mask: Texture,
  depth: Texture,
  camera: PerspectiveCamera,
  fill: { color?: string; map?: Texture } = {}
) =>
  new ShaderMaterial({
    side: 2,
    uniforms: {
      photo: { value: photo },
      mask: { value: mask },
      depth: { value: depth },
      toPhoto: {
        value: new Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse
        ),
      },
      from: { value: camera.position },
      fill: { value: new Color(fill.color ?? '#8a8a8a') },
      map: { value: fill.map ?? null },
      hasMap: { value: Boolean(fill.map) },
      showsUnseen: { value: false },
    },
    vertexShader: `
      varying vec3 place; varying vec2 vUv; varying vec3 side;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        place = world.xyz; vUv = uv;
        side = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D photo, mask, depth, map; uniform mat4 toPhoto;
      uniform vec3 fill, from; uniform bool hasMap, showsUnseen;
      varying vec3 place; varying vec2 vUv; varying vec3 side;
      float away(float d) { float z = d * 2.0 - 1.0; return 300.0 / (500.3 - z * 499.7); }
      void main() {
        vec4 seen = toPhoto * vec4(place, 1.0);
        vec3 at = seen.xyz / seen.w * 0.5 + 0.5;
        bool inside = seen.w > 0.0 && all(greaterThan(at.xy, vec2(0.0))) && all(lessThan(at.xy, vec2(1.0)));
        float front = away(texture2D(depth, at.xy).r);
        bool open = inside && seen.w < front + 0.06 + 0.01 * seen.w
          && texture2D(mask, at.xy).r < 0.5
          && dot(normalize(side), normalize(from - place)) > 0.03;
        vec3 color = open ? texture2D(photo, at.xy).rgb
          : hasMap ? texture2D(map, vUv).rgb : fill;
        if (!open && showsUnseen) color = vec3(1.0, 0.2, 0.6);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
