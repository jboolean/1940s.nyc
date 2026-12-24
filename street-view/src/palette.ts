import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';
import { agedColor } from './tint.ts';

const { walls } = JSON.parse(
  await readFile(path.join(import.meta.dirname, 'palette.json'), 'utf8')
) as { walls: Record<string, string[]> };

/** The grey of a wall in a toned photo, by how light it reads. */
const GREY = { dark: 80, mid: 108, light: 158 };
/** The scene's sun and sky light a flat colour more than a photo is lit. */
const UNDER_SUN = 0.9;

export type ColorBasis = 'documented' | 'inferred from material' | 'invented';

/**
 * Picks a building's wall colour, as it looks on a toned wall. The same
 * building always gets the same one.
 */
export const wallColor = (
  building: Reading['building'],
  key: string
): { color: string; basis: ColorBasis } => {
  const material = building.wallMaterial.value ?? 'brick';
  const lightness = building.wallLightness.value ?? 'mid';
  const painted =
    building.wallPainted.value && walls[`brick-painted-${lightness}`];
  const pale = lightness === 'light' && walls[`${material}-light`];
  const choices = painted || pale || walls[material]!;
  const picked = choices[Math.floor(seeded(key, 'wall') * choices.length)]!;
  return {
    color: agedColor(picked, UNDER_SUN, GREY[lightness]),
    basis: painted ? 'invented' : 'inferred from material',
  };
};
