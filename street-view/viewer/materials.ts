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
import { STOCK_FILE } from '../src/windowStock.ts';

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

const vertexColors = true;
/** The materials that every drawn front shares. */
export const kitMaterials = {
  brick: surface('brick', { vertexColors, relief: 0.8 }),
  pressed: surface('pressed-brick', { vertexColors, relief: 0.6 }),
  stone: surface('stone', { vertexColors, relief: 0.7 }),
  stucco: surface('stucco', { vertexColors, relief: 0.2 }),
  paint: new MeshStandardMaterial({ vertexColors, roughness: 0.55 }),
  iron: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.6,
    metalness: 0.25,
  }),
  cloth: new MeshStandardMaterial({ vertexColors, roughness: 0.95 }),
  glass: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.08,
    metalness: 0,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.55,
  }),
  enamel: new MeshStandardMaterial({ vertexColors, roughness: 0.22 }),
  chrome: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.2,
    metalness: 0.9,
  }),
  /** Small panes with nothing worth seeing behind them, as over a shop. */
  transom: new MeshStandardMaterial({
    vertexColors,
    roughness: 0.18,
    envMapIntensity: 2,
  }),
  /** Car windows, with nothing worth seeing behind them. */
  pane: new MeshStandardMaterial({ vertexColors, roughness: 0.06 }),
  dark: new MeshStandardMaterial({ vertexColors, roughness: 1 }),
};
export type KitMaterial = keyof typeof kitMaterials;

const stockPicture = loader.load(
  `${import.meta.env.BASE_URL}materials/${STOCK_FILE}`
);
stockPicture.colorSpace = SRGBColorSpace;
stockPicture.anisotropy = ANISOTROPY;
/**
 * Photographed windows and doors, as drawn fronts wear them. The glass has a
 * soft shine, stronger than real glass, for old panes show the sky.
 */
export const stockMaterials = {
  glass: new MeshStandardMaterial({
    map: stockPicture,
    vertexColors,
    roughness: 0.16,
    envMapIntensity: 2.5,
  }),
  wood: new MeshStandardMaterial({
    map: stockPicture,
    vertexColors,
    roughness: 0.75,
  }),
};
