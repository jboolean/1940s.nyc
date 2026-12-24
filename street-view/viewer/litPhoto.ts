import {
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  TextureLoader,
  Vector2,
  Vector3,
  type Texture,
} from 'three';
import { textures } from '../data/materials.json';
import type { Box, FrontLayout } from '../src/frontLayout.ts';
import { sunDirection } from './light.ts';
import { tintOf } from '../src/tint.ts';
import type { Surroundings } from './surroundings.ts';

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
/** A white wall of a modelled building is dimmed to this, or GAIN burns it. */
const LIGHTEST = 208;

/**
 * Rich light: the photo gives brightness, and the hue comes from the material
 * and from the light. The sun and the surroundings are mixed as they would
 * light a plain wall, then only the hue of that mix is used.
 */
export const richLight = { value: 1 };
const RICH = {
  /** Above 1, the hues of the light are stronger than in nature. */
  hue: 1.25,
  /**
   * The same for the guessed colour of the wall, in sun and shade alike: a
   * wall partly in shade is one paint, not two.
   */
  wall: 1.25,
  /** Pale walls lose some of the cream of src/tint.ts: the sun gives it. */
  pale: 0.8,
  /**
   * How far the light on shade goes from that of a sunlit wall to that of sky
   * and street alone. At 1 cream walls turn green below the edge of a shadow.
   */
  coolness: 0.4,
  inShadow: 0.46,
  away: 0.68,
  /**
   * A camera set for sunlight shows a white wall in the sun as nearly white,
   * and shade as blue. This is how far it is set: 1 leaves no warmth at all.
   */
  balance: 0.42,
};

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
  surroundings: Surroundings,
  wall?: { material: string; layout: FrontLayout },
  /**
   * The wall's colour, for the grey picture of a whole building: its small
   * parts have their tone at their corners, and it takes its colour here.
   */
  whole?: { color: string; light: number }
) => {
  const material = new MeshLambertMaterial({
    map,
    vertexColors: Boolean(whole),
    side: whole ? DoubleSide : FrontSide,
  });
  const shares = whole && tintOf(whole.color);
  const grain = wall && grainOf(wall.material);
  const mask = wall && maskOf(wall.layout);
  material.defines = {
    ...(grain ? { WALL_GRAIN: '' } : {}),
    ...(shares ? { WHOLE_HOUSE: '' } : {}),
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.toSun = { value: sunDirection };
    shader.uniforms.rich = richLight;
    shader.uniforms.around = { value: surroundings.light };
    shader.uniforms.corner = { value: surroundings.corner };
    shader.uniforms.along = { value: surroundings.along };
    shader.uniforms.wallHeight = { value: surroundings.height };
    shader.uniforms.wallBase = surroundings.base;
    if (shares) {
      shader.uniforms.dimmed = {
        value: Math.min(1, LIGHTEST / whole.light) ** 2.2,
      };
      shader.uniforms.darkShares = { value: new Vector3(...shares.dark) };
      shader.uniforms.paleShares = { value: new Vector3(...shares.pale) };
      shader.uniforms.paleFrom = {
        value: new Vector2(shares.from / 255, shares.to / 255),
      };
    }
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
        uniform float rich;
        uniform vec3 around[4];
        uniform vec2 corner;
        uniform vec2 along;
        uniform float wallHeight;
        uniform float wallBase;
        float lumaOf(vec3 color) {
          return dot(color, vec3(0.2126, 0.7152, 0.0722));
        }
        #ifdef WHOLE_HOUSE
          uniform float dimmed;
          uniform vec3 darkShares;
          uniform vec3 paleShares;
          uniform vec2 paleFrom;
        #endif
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
        float towards = smoothstep(0.02, 0.2, facing);
        float light = mix(
          mix(${AWAY.toFixed(2)}, ${RICH.away.toFixed(2)}, rich),
          mix(mix(${IN_SHADOW.toFixed(2)}, ${RICH.inShadow.toFixed(2)}, rich), 1.0, lit),
          towards
        );
        #ifdef WHOLE_HOUSE
          // The same as tint in src/tint.ts, which works on a picture's values.
          float value = pow(diffuseColor.g * dimmed, 1.0 / 2.2);
          vec3 shares = mix(darkShares, paleShares, smoothstep(paleFrom.x, paleFrom.y, value));
          diffuseColor.rgb = pow(min(value * shares, 1.0), vec3(2.2));
        #endif
        vec3 plain = diffuseColor.rgb;
        // Shade within the photo: much darker than the wall around it.
        float tone = lumaOf(plain);
        float wide = lumaOf(textureLod(map, fract(vMapUv), 5.0).rgb);
        #ifdef WHOLE_HOUSE
          wide *= vColor.g;
        #endif
        float inSun = smoothstep(0.2, 0.75, tone / max(wide, 0.01));
        vec3 place = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
        vec2 spot = clamp(vec2(
          dot(place.xz - corner, along) / dot(along, along),
          (place.y - wallBase) / wallHeight
        ), 0.0, 1.0);
        vec3 fill = mix(
          mix(around[0], around[1], spot.x),
          mix(around[2], around[3], spot.x),
          spot.y
        );
        vec3 falling = fill + sunLights[0].color * RECIPROCAL_PI
          * max(facing, 0.0) * lit * towards * inSun;
        // The same wall with the sun on it: shade is a cooler form of this.
        vec3 sunny = fill + sunLights[0].color * RECIPROCAL_PI * max(facing, 0.5);
        vec3 mixed = mix(
          sunny / max(lumaOf(sunny), 1e-4),
          falling / max(lumaOf(falling), 1e-4),
          ${RICH.coolness.toFixed(2)}
        );
        mixed /= mix(vec3(1.0), sunLights[0].color / lumaOf(sunLights[0].color), ${RICH.balance.toFixed(2)});
        vec3 hue = pow(mixed / max(lumaOf(mixed), 1e-4), vec3(${RICH.hue.toFixed(2)}));
        float vivid = mix(${RICH.wall.toFixed(2)}, ${RICH.pale.toFixed(2)}, smoothstep(0.2, 0.6, tone));
        vec3 colored = max(mix(vec3(tone), plain, vivid), 0.0) * hue;
        // The photo's own brightness again, whatever the hues did to it.
        colored *= tone / max(lumaOf(colored), 1e-4);
        vec3 outgoingLight = mix(plain, colored, rich) * light * ${GAIN.toFixed(2)};
        #ifdef WALL_GRAIN
          vec3 toEye = normalize(vViewPosition);
          vec3 mirrored = (vec4(reflect(-toEye, normal), 0.0) * viewMatrix).xyz;
          float glancing = pow(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 3.0);
          // Low down the glass shows the houses across the street, above them the sky.
          float up = smoothstep(0.05, 0.45, mirrored.y);
          vec3 sky = mix(vec3(${ACROSS}), vec3(${SKY}), up);
          sky = mix(sky, mix(fill * 0.6, vec3(0.24, 0.38, 0.62), up), rich);
          outgoingLight += part.g * (${SHINE.facing} + ${SHINE.glancing} * glancing) * (sky - outgoingLight);
        #endif
        `
      );
  };
  return material;
};
