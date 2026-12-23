import {
  MeshLambertMaterial,
  RepeatWrapping,
  TextureLoader,
  Vector2,
  type Texture,
} from 'three';
import { textures } from '../data/materials.json';
import { sunDirection } from './light.ts';

/**
 * A photo already holds the light of its own day, so the scene's sun must not
 * light it a second time. It only takes the shadows that fall on it here.
 */
const GAIN = 1.45;
/** What is left of the photo's brightness in the shadow of something. */
const IN_SHADOW = 0.6;
/** A wall that faces away from the sun is darker than one that does not. */
const AWAY = 0.72;
/**
 * Close by, a photo has fewer pixels than the screen. The grain of the wall's
 * own material fills in below that size; from afar it averages out.
 */
const GRAIN = 0.55;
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

export const litPhoto = (
  map: Texture,
  wall?: { material: string; width: number; height: number }
) => {
  const material = new MeshLambertMaterial({ map });
  const grain = wall && grainOf(wall.material);
  material.defines = grain ? { WALL_GRAIN: '' } : {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms.toSun = { value: sunDirection };
    if (grain) {
      shader.uniforms.grain = { value: grain.map };
      shader.uniforms.grainScale = {
        value: new Vector2(
          wall.width / grain.meters,
          wall.height / grain.meters
        ),
      };
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform vec3 toSun;
        #ifdef WALL_GRAIN
          uniform sampler2D grain;
          uniform vec2 grainScale;
        #endif
        void main() {`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef WALL_GRAIN
          float detail = texture2D(grain, vMapUv * grainScale).g * 2.0;
          diffuseColor.rgb *= mix(1.0, detail, ${GRAIN.toFixed(2)});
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
        `
      );
  };
  return material;
};
