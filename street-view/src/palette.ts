import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';
import { agedColor } from './tint.ts';

type Palette = {
  walls: Record<string, string[]>;
  trim: Record<string, string[]>;
} & Record<
  | 'storefront'
  | 'sign'
  | 'door'
  | 'sash'
  | 'glass'
  | 'blind'
  | 'iron'
  | 'stone',
  string[]
>;

const palette = JSON.parse(
  await readFile(path.join(import.meta.dirname, 'palette.json'), 'utf8')
) as Palette;

export type FrontColors = Record<
  | 'wall'
  | 'trim'
  | 'storefront'
  | 'sign'
  | 'door'
  | 'sash'
  | 'glass'
  | 'blind'
  | 'iron'
  | 'stone',
  string
>;
export type ColorBasis = 'documented' | 'inferred from material' | 'invented';

/** Picks a building's colours. The same building always gets the same ones. */
export const pickColors = (
  building: Reading['building'],
  key: string
): { colors: FrontColors; basis: ColorBasis } => {
  const material = building.wallMaterial.value ?? 'brick';
  const lightness = building.wallLightness.value ?? 'mid';
  const pick = (choices: string[], detail: string) =>
    choices[Math.floor(seeded(key, detail) * choices.length)]!;
  const painted =
    building.wallPainted.value && palette.walls[`brick-painted-${lightness}`];
  const pale = lightness === 'light' && palette.walls[`${material}-light`];
  return {
    colors: {
      wall: pick(painted || pale || palette.walls[material]!, 'wall'),
      trim:
        material === 'brownstone'
          ? pick(palette.walls.brownstone!, 'wall')
          : pick(palette.trim[building.trimLightness.value ?? 'mid']!, 'trim'),
      storefront: pick(palette.storefront, 'storefront'),
      sign: pick(palette.sign, 'sign'),
      door: pick(palette.door, 'door'),
      sash: pick(palette.sash, 'sash'),
      glass: pick(palette.glass, 'glass'),
      blind: pick(palette.blind, 'blind'),
      iron: pick(palette.iron, 'iron'),
      stone:
        material === 'brownstone'
          ? pick(palette.walls.brownstone!, 'wall')
          : pick(palette.stone, 'stone'),
    },
    basis: painted ? 'invented' : 'inferred from material',
  };
};

/** The scene's sun and sky light a drawn front more than a photo is lit. */
const UNDER_SUN = 0.9;

/** A building's colours as they look on a drawn front, in 3D. */
export const agedColors = (colors: FrontColors, wallGrey: number) =>
  Object.fromEntries(
    Object.entries(colors).map(([part, color]) => [
      part,
      agedColor(color, UNDER_SUN, part === 'wall' ? wallGrey : undefined),
    ])
  ) as FrontColors;
