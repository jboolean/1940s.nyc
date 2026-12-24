import {
  DoubleSide,
  MeshLambertMaterial,
  Vector2,
  Vector3,
  type Texture,
} from 'three';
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

export const litPhoto = (
  map: Texture,
  surroundings: Surroundings,
  /**
   * The wall's colour, for the grey picture of a whole building: its small
   * parts have their tone at their corners, and it takes its colour here.
   */
  whole: { color: string; light: number }
) => {
  const material = new MeshLambertMaterial({
    map,
    vertexColors: true,
    side: DoubleSide,
  });
  const shares = tintOf(whole.color);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.toSun = { value: sunDirection };
    shader.uniforms.rich = richLight;
    shader.uniforms.around = { value: surroundings.light };
    shader.uniforms.corner = { value: surroundings.corner };
    shader.uniforms.along = { value: surroundings.along };
    shader.uniforms.wallHeight = { value: surroundings.height };
    shader.uniforms.wallBase = surroundings.base;
    shader.uniforms.dimmed = {
      value: Math.min(1, LIGHTEST / whole.light) ** 2.2,
    };
    shader.uniforms.darkShares = { value: new Vector3(...shares.dark) };
    shader.uniforms.paleShares = { value: new Vector3(...shares.pale) };
    shader.uniforms.paleFrom = {
      value: new Vector2(shares.from / 255, shares.to / 255),
    };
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
        uniform float dimmed;
        uniform vec3 darkShares;
        uniform vec3 paleShares;
        uniform vec2 paleFrom;
        void main() {`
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
        // The same as tint in src/tint.ts, which works on a picture's values.
          float value = pow(diffuseColor.g * dimmed, 1.0 / 2.2);
          vec3 shares = mix(darkShares, paleShares, smoothstep(paleFrom.x, paleFrom.y, value));
          diffuseColor.rgb = pow(min(value * shares, 1.0), vec3(2.2));
        vec3 plain = diffuseColor.rgb;
        // Shade within the photo: much darker than the wall around it.
        float tone = lumaOf(plain);
        float wide = lumaOf(textureLod(map, fract(vMapUv), 5.0).rgb) * vColor.g;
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
        `
      );
  };
  return material;
};
