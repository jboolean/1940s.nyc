import type { FeatureCollection } from 'geojson';
import { readJson } from './block.ts';
import { outlinesFile, photosFile } from './paths.ts';
import { readCorrections, type HouseCorrection } from './corrections.ts';
import type { Outline, Photo } from './types.ts';

export type LotPhotos = {
  photo: Photo;
  otherPhotos: string[];
  outline: Outline;
  house: HouseCorrection | null;
};

/** A letter after the lot number marks a further or a rejected exposure. */
const isExtraExposure = ({ identifier }: Photo) => /[a-z]$/.test(identifier);

/** Each photographed lot with the one photo to read, in lot order. */
export const readLots = async (block: number): Promise<LotPhotos[]> => {
  const photos = await readJson<Photo[]>(photosFile(block));
  const { houses } = await readCorrections(block);
  const { features } = await readJson<FeatureCollection<never, Outline>>(
    outlinesFile(block)
  );
  const outlines = new Map(
    features.map(({ properties }) => [properties.lot, properties])
  );
  return [...Map.groupBy(photos, ({ lot }) => lot)].map(([lot, group]) => {
    const [photo, ...others] = group.toSorted(
      (a, b) => Number(isExtraExposure(a)) - Number(isExtraExposure(b))
    );
    return {
      photo: photo!,
      otherPhotos: others.map(({ identifier }) => identifier),
      outline: outlines.get(lot)!,
      house: houses.find((house) => house.lot === lot) ?? null,
    };
  });
};

/** Floors according to the maps, or null when no map shows this building. */
export const mapFloors = ({ atlasStories, plutoFloors, source }: Outline) => {
  if (atlasStories) return parseInt(atlasStories, 10);
  return source === 'nyc-footprint' ? plutoFloors : null;
};

const floorsText = (outline: Outline) => {
  const floors = mapFloors(outline);
  return floors ? `, ${floors} floors` : '';
};

const describe = (lot: LotPhotos | undefined, street: string | null) =>
  lot && lot.photo.street === street
    ? `${lot.photo.address}${floorsText(lot.outline)}`
    : 'a corner, or not known';

/**
 * Tells the reader which building is meant. Manhattan lots are numbered
 * clockwise around the block, so seen from the street the next lot is on
 * the left.
 */
export const photoContext = (lots: LotPhotos[], index: number) => {
  const { photo, outline, house } = lots[index]!;
  const width = outline.frontFeet
    ? `, front ${Math.round(outline.frontFeet)} feet wide`
    : '';
  return [
    `Building: ${photo.address}, Manhattan${floorsText(outline)}${width}`,
    `Next on its left: ${describe(lots[index + 1], photo.street)}`,
    `Next on its right: ${describe(lots[index - 1], photo.street)}`,
    ...(house ? [`Which one it is, checked by hand: ${house.which}`] : []),
  ].join('\n');
};
