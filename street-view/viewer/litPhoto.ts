import {
  DataTexture,
  LinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  TextureLoader,
  Vector2,
  type Texture,
} from 'three';
import { textures } from '../data/materials.json';
import type { Box, FrontLayout } from '../src/frontLayout.ts';
import { sunDirection } from './light.ts';

/**
 * A photo already holds the light of its own day, so the scene's sun must not
 * light it a second time. It only takes the shadows that fall on it here.
 */
const GAIN = 1.45;
/** What is left of the photo's brightness in the shadow of something. */
const IN_SHADOW = 0.6;
/** A wall that faces away from the sun is darker than one that does not. */
const AWAY = 0.82;
/**
 * Close by, a photo has fewer pixels than the screen. The grain of the wall's
 * own material fills in below that size; from afar it averages out.
 */
const GRAIN = 0.55;
/** Sides of openings are this many halvings of the photo's size blurred. */
const SIDE_BLUR = 4.5;
/** What glass mirrors, and how much of it, seen straight on and along. */
const ACROSS = '0.16, 0.15, 0.14';
const SKY = '0.36, 0.39, 0.43';
const SHINE = { facing: 0.05, glancing: 0.4 };
const ANISOTROPY = 12;

const GRAIN_OF: Record<string, string> = {
  brick: 'brick',
  limestone: 'stone',
  'terra-cotta': 'stone',
};

const loader = new TextureLoader();
const grains = new Map<string, Texture>();
const grainOf = (material: string) => {
  const name = GRAIN_OF[material] ?? 'stucco';
  if (!grains.has(name)) {
    const map = loader.load(
      `${import.meta.env.BASE_URL}materials/${name}-color.jpg`
    );
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    map.anisotropy = ANISOTROPY;
    grains.set(name, map);
  }
  const { meters } = textures.find((texture) => texture.name === name)!;
  return { map: grains.get(name)!, meters };
};

const MASK_PIXELS_PER_METER = 10;
/** Marked edges are a little off, and frames stand around the openings. */
const FRAME_METERS = 0.15;
/** A shop front reaches this far above its windows, with sign and cornice. */
const SHOP_HEAD_METERS = 0.9;

/**
 * Tells bare wall (red) and glass (green) from the rest of a photographed
 * front. A front whose parts were never measured has neither: grain on its
 * windows would be worse than none on its wall.
 */
const maskOf = ({
  wall,
  columns,
  rows,
  cornice,
  groundFloor,
  signs,
}: FrontLayout) => {
  const [, , width, height] = wall;
  const across = Math.max(1, Math.round(width * MASK_PIXELS_PER_METER));
  const down = Math.max(1, Math.round(height * MASK_PIXELS_PER_METER));
  const data = new Uint8Array(across * down * 4);
  const fill = (
    [a, b, c, d]: Box,
    channel: number,
    value: number,
    grow = 0
  ) => {
    const at = (meters: number, limit: number) =>
      Math.min(limit, Math.max(0, Math.round(meters * MASK_PIXELS_PER_METER)));
    for (let y = at(b - grow, down); y < at(d + grow, down); y += 1) {
      for (let x = at(a - grow, across); x < at(c + grow, across); x += 1) {
        // The picture's first row is its lowest.
        data[((down - 1 - y) * across + x) * 4 + channel] = value;
      }
    }
  };
  const windows = rows.flatMap(([top, bottom]) =>
    columns.map(([left, right]): Box => [left, top, right, bottom])
  );
  if (windows.length + groundFloor.length > 0) {
    fill(wall, 0, 255);
    const shops = groundFloor.filter(
      ({ kind }) => kind === 'show-window' || kind === 'garage-door'
    );
    if (shops.length > 0) {
      const top = Math.min(...shops.map(({ box }) => box[1]));
      fill([0, top - SHOP_HEAD_METERS, width, height], 0, 0);
    }
    for (const box of [
      ...windows,
      ...[...groundFloor, ...signs].map((part) => part.box),
    ])
      fill(box, 0, 0, FRAME_METERS);
    if (cornice) fill([0, 0, width, cornice[1]], 0, 0);
    windows.forEach((box) => fill(box, 1, 255, -FRAME_METERS));
    for (const { kind, box } of groundFloor) {
      if (kind.endsWith('window')) fill(box, 1, 255);
    }
  }
  const mask = new DataTexture(data, across, down);
  mask.magFilter = LinearFilter;
  mask.minFilter = LinearFilter;
  mask.needsUpdate = true;
  return mask;
};

/**
 * Added to a texture coordinate across, where a face goes into the wall. No
 * photo shows such a face, so it takes the blurred tone of the wall beside it.
 */
export const IN_DEPTH = 8;

export const litPhoto = (
  map: Texture,
  wall?: { material: string; layout: FrontLayout }
) => {
  const material = new MeshLambertMaterial({ map });
  const grain = wall && grainOf(wall.material);
  const mask = wall && maskOf(wall.layout);
  material.defines = grain ? { WALL_GRAIN: '' } : {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms.toSun = { value: sunDirection };
    if (grain) {
      shader.uniforms.grain = { value: grain.map };
      shader.uniforms.grainScale = {
        value: new Vector2(
          wall.layout.wall[2] / grain.meters,
          wall.layout.wall[3] / grain.meters
        ),
      };
      shader.uniforms.parts = { value: mask };
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform vec3 toSun;
        #ifdef WALL_GRAIN
          uniform sampler2D grain;
          uniform sampler2D parts;
          uniform vec2 grainScale;
        #endif
        void main() {`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef WALL_GRAIN
          bool isInDepth = vMapUv.x > ${(IN_DEPTH / 2).toFixed(1)};
          vec4 seen = texture2D(map, vMapUv);
          vec4 beside = textureLod(map, vMapUv - vec2(${IN_DEPTH.toFixed(1)}, 0.0), ${SIDE_BLUR.toFixed(1)});
          diffuseColor *= isInDepth ? beside : seen;
          vec2 part = isInDepth ? vec2(0.0) : texture2D(parts, vMapUv).rg;
          float detail = texture2D(grain, vMapUv * grainScale).g * 2.0;
          diffuseColor.rgb *= mix(1.0, detail, ${GRAIN.toFixed(2)} * part.r);
        #else
          #include <map_fragment>
        #endif`
      )
      .replace(
        /vec3 outgoingLight = [^;]+;/,
        `
        vec3 sunView = normalize((viewMatrix * vec4(toSun, 0.0)).xyz);
        float facing = dot(normal, sunView);
        float full = max(facing, 0.0) * RECIPROCAL_PI * sunLights[0].color.g;
        float lit = clamp(reflectedLight.directDiffuse.g / max(1e-4, diffuseColor.g * full), 0.0, 1.0);
        float light = mix(${AWAY.toFixed(2)}, mix(${IN_SHADOW.toFixed(2)}, 1.0, lit), smoothstep(0.02, 0.2, facing));
        vec3 outgoingLight = diffuseColor.rgb * light * ${GAIN.toFixed(2)};
        #ifdef WALL_GRAIN
          vec3 toEye = normalize(vViewPosition);
          vec3 mirrored = (vec4(reflect(-toEye, normal), 0.0) * viewMatrix).xyz;
          float glancing = pow(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 3.0);
          // Low down the glass shows the houses across the street, above them the sky.
          vec3 sky = mix(vec3(${ACROSS}), vec3(${SKY}), smoothstep(0.05, 0.45, mirrored.y));
          outgoingLight += part.g * (${SHINE.facing} + ${SHINE.glancing} * glancing) * (sky - outgoingLight);
        #endif
        `
      );
  };
  return material;
};
