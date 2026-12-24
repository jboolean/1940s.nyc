import {
  Color,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type MeshStandardMaterialParameters,
  type Texture,
} from 'three';
import { textures } from '../data/materials.json';
import { richLight } from './litPhoto.ts';

const ANISOTROPY = 12;
/** Every color picture has this mean, so a material's color shows as it is. */
const PICTURE_MEAN = new Color('#808080').r;

const loader = new TextureLoader();
const loaded = new Map<string, Texture>();
/** Two surfaces may wear one picture, which then goes to the GPU once. */
const load = (file: string, meters: number) => {
  const known = loaded.get(file);
  if (known) return known;
  const texture = loader.load(`${import.meta.env.BASE_URL}materials/${file}`);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / meters, 1 / meters);
  texture.anisotropy = ANISOTROPY;
  loaded.set(file, texture);
  return texture;
};

/**
 * A surface with grain and relief. Its texture coordinates are metres. With
 * vertex colors, the parts of one mesh can have colors of their own.
 */
export const surface = (
  name: string,
  parameters: MeshStandardMaterialParameters & { relief?: number } = {}
) => {
  const { relief = 1, ...rest } = parameters;
  const { meters } = textures.find((texture) => texture.name === name)!;
  const map = load(`${name}-color.jpg`, meters);
  map.colorSpace = SRGBColorSpace;
  const material = new MeshStandardMaterial({
    map,
    normalMap: load(`${name}-normal.jpg`, meters),
    roughnessMap: load(`${name}-rough.jpg`, meters),
    ...rest,
  });
  material.normalScale.setScalar(relief);
  material.color.multiplyScalar(1 / PICTURE_MEAN);
  return material;
};

/**
 * In the rich light photographed walls are coloured more strongly than their
 * guessed colour, see litPhoto.ts. Drawn masonry gets a little of the same.
 */
const RICH_WALL = 1.25;
const rich = (material: MeshStandardMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rich = richLight;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float rich;\nvoid main() {')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float own = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = max(mix(vec3(own), diffuseColor.rgb,
          mix(1.0, ${RICH_WALL.toFixed(2)}, rich)), 0.0);`
      );
  };
  return material;
};

const vertexColors = true;
/** The materials that the small things built from pieces share. */
export const kitMaterials = {
  stone: rich(surface('stone', { vertexColors, relief: 0.7 })),
  stucco: rich(surface('stucco', { vertexColors, relief: 0.2 })),
  paint: new MeshStandardMaterial({ vertexColors, roughness: 0.55 }),
  iron: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.6,
    metalness: 0.25,
  }),
  cloth: new MeshStandardMaterial({ vertexColors, roughness: 0.95 }),
  enamel: new MeshStandardMaterial({ vertexColors, roughness: 0.22 }),
  chrome: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.2,
    metalness: 0.9,
  }),
  /** Car windows, with nothing worth seeing behind them. */
  pane: new MeshStandardMaterial({ vertexColors, roughness: 0.06 }),
  dark: new MeshStandardMaterial({ vertexColors, roughness: 1 }),
};
export type KitMaterial = keyof typeof kitMaterials;
