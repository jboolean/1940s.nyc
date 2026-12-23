import { readJson } from './block.ts';
import { photosFile } from './paths.ts';
import type { SceneStreet } from './scene.ts';
import type { Photo } from './types.ts';
import { readWalls } from './wallReading.ts';

/** A photo whose reader was sure of the road counts as much as so many. */
const SURE = 3;

export type Paved = {
  paving: SceneStreet['paving'];
  /** Photos that show it so, and photos that show it otherwise. */
  for: number;
  against: number;
};

/** What the road of each street is made of, by what most of its photos show. */
export const pavingFrom = (
  seen: {
    street: string;
    road: 'stone block' | 'asphalt' | 'asphalt over block' | null;
    isSure: boolean;
  }[]
): Map<string, Paved> => {
  const streets = Map.groupBy(
    seen.filter(({ road }) => road),
    ({ street }) => street
  );
  return new Map(
    [...streets].map(([street, votes]) => {
      const [blocks, asphalt] = [true, false].map((isBlock) =>
        votes.filter(({ road }) => (road === 'stone block') === isBlock)
      ) as [typeof votes, typeof votes];
      const weightOf = (some: typeof votes) =>
        some.reduce((sum, { isSure }) => sum + (isSure ? SURE : 1), 0);
      const isBlock = weightOf(blocks) > weightOf(asphalt);
      return [
        street,
        {
          paving: isBlock ? 'block' : 'asphalt',
          for: isBlock ? blocks.length : asphalt.length,
          against: isBlock ? asphalt.length : blocks.length,
        },
      ];
    })
  );
};

export const readPaving = async (block: number) => {
  const photos = await readJson<Photo[]>(photosFile(block));
  const seen = await Promise.all(
    photos.map(async ({ identifier, street }) => {
      const reading = await readWalls(identifier);
      return reading && street
        ? [{ street, road: reading.road, isSure: reading.roadSure }]
        : [];
    })
  );
  return pavingFrom(seen.flat());
};
