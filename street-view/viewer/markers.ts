/**
 * Where the recorded street objects will go. A marker is no part of 1940: it
 * is drawn over the finished picture, hidden only by what stands before it. An
 * object without a model has a pole and a name plate; one that the street
 * already shows has a small ring. All of them are one draw call.
 */
import {
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Scene as World,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import type { Marker } from '../src/markers.ts';
import type { HeightAt } from './still.ts';

export type Spot = Marker & { isDrawn: boolean };

const POLE = { height: 1.9, width: 0.025 };
/** A name plate, in metres. */
const PLATE = { width: 0.95, height: 0.2 };
const RING = { size: 0.16, height: 1.5 };
/** Beyond this many metres a plate grows, up to this many times. */
const NEAR = 8;
const GROWS = 3;
/** Metres from the eye: names go first, so that a long street stays clear. */
const NAME_FADE = [18, 40] as const;
const POLE_FADE = [40, 75] as const;
/** A finger or a mouse this near a marker, in pixels, means it. */
const REACH_PIXELS = 18;
const CELL = { width: 304, height: 64 };

export const nameOf = (type: string) => type.replaceAll('-', ' ');

/** The names of the types, one below the other, each on its plate. */
const platesOf = (names: string[]) => {
  const canvas = document.createElement('canvas');
  canvas.width = CELL.width;
  canvas.height = CELL.height * Math.max(1, names.length);
  const context = canvas.getContext('2d')!;
  context.font = '600 36px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  names.forEach((name, row) => {
    const top = row * CELL.height;
    context.fillStyle = '#111';
    context.fillRect(0, top, CELL.width, CELL.height);
    context.fillStyle = '#fff';
    context.fillRect(4, top + 4, CELL.width - 8, CELL.height - 8);
    context.fillStyle = '#111';
    context.fillText(
      name,
      CELL.width / 2,
      top + CELL.height / 2 + 2,
      CELL.width - 20
    );
  });
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
};

/** The parts of a marker, which the shader tells apart. */
const PARTS = { pole: 0, plate: 1, ring: 2 };

const vertexShader = `
  attribute vec2 corner;
  attribute float part;
  attribute vec3 foot;
  attribute float row;
  attribute float drawn;
  uniform float rows;
  varying vec2 at;
  varying float kind;
  varying float seen;
  void main() {
    kind = part;
    bool isRing = part > 1.5;
    // Each kind of marker leaves out the other's parts.
    if (isRing != (drawn > 0.5)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 right = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]);
    right = normalize(right);
    vec3 place = foot;
    float away = distance(cameraPosition.xz, foot.xz);
    // Plates and rings keep their size on the screen for a while.
    float scale = clamp(away / ${NEAR.toFixed(1)}, 1.0, ${GROWS.toFixed(1)});
    if (part < 0.5) {
      place += right * (corner.x - 0.5) * ${POLE.width};
      place.y += corner.y * ${POLE.height.toFixed(2)};
      at = corner;
    } else if (part < 1.5) {
      place += right * (corner.x - 0.5) * ${PLATE.width} * scale;
      place.y += ${POLE.height.toFixed(2)} + corner.y * ${PLATE.height} * scale;
      at = vec2(corner.x, 1.0 - (row + 1.0 - corner.y) / rows);
    } else {
      place += right * (corner.x - 0.5) * ${RING.size} * scale;
      place.y += ${RING.height.toFixed(2)} + corner.y * ${RING.size} * scale;
      at = corner;
    }
    seen = 1.0 - (part == 1.0
      ? smoothstep(${NAME_FADE[0].toFixed(1)}, ${NAME_FADE[1].toFixed(1)}, away)
      : smoothstep(${POLE_FADE[0].toFixed(1)}, ${POLE_FADE[1].toFixed(1)}, away));
    gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D plates;
  uniform sampler2D depth;
  uniform vec2 size;
  varying vec2 at;
  varying float kind;
  varying float seen;
  void main() {
    // The finished picture has lost the depth of the street, so it is read
    // from the pass that drew it.
    if (gl_FragCoord.z > texture2D(depth, gl_FragCoord.xy / size).r) discard;
    vec4 color = vec4(vec3(1.0), 1.0);
    if (kind > 1.5) {
      float out_ = length(at - 0.5) * 2.0;
      if (out_ > 1.0) discard;
      color.rgb = vec3(out_ > 0.5 && out_ < 0.8 ? 1.0 : 0.07);
    } else if (kind > 0.5) {
      color = texture2D(plates, at);
    } else {
      color.rgb = vec3(abs(at.x - 0.5) < 0.25 ? 1.0 : 0.07);
    }
    gl_FragColor = vec4(color.rgb, seen);
  }`;

const quads = () => {
  const geometry = new InstancedBufferGeometry();
  const square = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
  const parts = Object.values(PARTS);
  geometry.setAttribute(
    'corner',
    new Float32BufferAttribute(
      parts.flatMap(() => square),
      2
    )
  );
  geometry.setAttribute(
    'part',
    new Float32BufferAttribute(
      parts.flatMap((part) => new Array<number>(6).fill(part)),
      1
    )
  );
  // Three.js asks every geometry for positions; the shader makes its own.
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(new Array<number>(parts.length * 18).fill(0), 3)
  );
  return geometry;
};

export const makeMarkers = () => {
  const material = new ShaderMaterial({
    uniforms: {
      plates: { value: null as Texture | null },
      depth: { value: null as Texture | null },
      size: { value: new Vector2(1, 1) },
      rows: { value: 1 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(quads(), material);
  mesh.frustumCulled = false;
  const world = new World();
  world.add(mesh);
  let spots: { spot: Spot; foot: Vector3 }[] = [];

  const setSpots = (next: Spot[], heightAt: HeightAt) => {
    spots = next.map((spot) => {
      const [x, z] = spot.at;
      return { spot, foot: new Vector3(x, heightAt(x, z), z) };
    });
    const types = [...new Set(next.map(({ type }) => type))];
    material.uniforms.plates!.value?.dispose();
    material.uniforms.plates!.value = platesOf(types.map(nameOf));
    material.uniforms.rows!.value = Math.max(1, types.length);
    mesh.geometry.dispose();
    const geometry = quads();
    geometry.instanceCount = spots.length;
    const each = (size: number, values: number[]) =>
      new InstancedBufferAttribute(new Float32Array(values), size);
    geometry.setAttribute(
      'foot',
      each(
        3,
        spots.flatMap(({ foot }) => foot.toArray())
      )
    );
    geometry.setAttribute(
      'row',
      each(
        1,
        next.map(({ type }) => types.indexOf(type))
      )
    );
    geometry.setAttribute(
      'drawn',
      each(
        1,
        next.map(({ isDrawn }) => Number(isDrawn))
      )
    );
    mesh.geometry = geometry;
  };

  /** Over the finished picture, with the depth that the street was drawn at. */
  const draw = (
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: Texture
  ) => {
    material.uniforms.depth!.value = depth;
    renderer.getDrawingBufferSize(material.uniforms.size!.value as Vector2);
    renderer.autoClear = false;
    renderer.render(world, camera);
    renderer.autoClear = true;
  };

  /**
   * The marker at a point of the screen, in pixels, the nearest first.
   * `isHidden` says whether something stands between it and the eye.
   */
  const at = (
    [x, y]: [number, number],
    camera: PerspectiveCamera,
    isHidden: (point: Vector3) => boolean
  ) => {
    const onScreen = (point: Vector3) => {
      const seen = point.clone().project(camera);
      return seen.z < 1
        ? new Vector2(
            ((seen.x + 1) / 2) * innerWidth,
            ((1 - seen.y) / 2) * innerHeight
          )
        : null;
    };
    const click = new Vector2(x, y);
    return spots
      .flatMap(({ spot, foot }) => {
        const away = camera.position.distanceTo(foot);
        if (away > POLE_FADE[1]) return [];
        const up = (metres: number) => foot.clone().setY(foot.y + metres);
        const top = up(
          spot.isDrawn
            ? RING.height + RING.size / 2
            : POLE.height + PLATE.height / 2
        );
        const head = onScreen(top);
        const low = spot.isDrawn ? head : onScreen(foot);
        if (!head || !low) return [];
        const along = low.clone().sub(head);
        const share = Math.max(
          0,
          Math.min(
            1,
            click.clone().sub(head).dot(along) / (along.lengthSq() || 1)
          )
        );
        const miss = click.distanceTo(head.addScaledVector(along, share));
        return miss < REACH_PIXELS && !isHidden(top) ? [{ spot, away }] : [];
      })
      .toSorted((a, b) => a.away - b.away)[0]?.spot;
  };

  return { setSpots, draw, at };
};
