import type { LocationFlag } from './flagLocations.ts';

export type Photo = {
  identifier: string;
  block: number;
  lot: number;
  address: string | null;
  buildingNumberStart: string | null;
  buildingNumberEnd: string | null;
  street: string | null;
  lng: number | null;
  lat: number | null;
  /** How the site's map located the photo; `user` is a person's correction. */
  locationMethod: string | null;
};

/** Lots traced from the 1930 atlas. See process/trace-atlas.md. */
export type AtlasTrace = {
  block: number;
  /** Web map pixel, at the atlas zoom, that ring coordinates count from. */
  origin: [number, number];
  tracedBy: string;
  lots: {
    lot: number;
    /** Building corners; the first two are the street front. */
    ring: [number, number][];
    frontageFeet: number;
    stories: string | null;
    name?: string;
    note?: string;
  }[];
};

export type Outline = {
  lot: number;
  source: 'nyc-footprint' | 'atlas-1930';
  /** NYC building numbers, for outlines taken from the footprints. */
  buildingNumbers: string[];
  /** Both years are the city's, and both are often estimates. */
  footprintYear: number | null;
  plutoYearBuilt: number | null;
  plutoFloors: number | null;
  /** Width of the street front: the atlas figure, or PLUTO's. */
  frontFeet: number | null;
  roofHeightFeet: number | null;
  groundElevationFeet: number | null;
  /** Story mark as printed, for lots traced from the atlas. */
  atlasStories: string | null;
  note: string | null;
};

export type Location = {
  identifier: string;
  lot: number;
  address: string | null;
  flag: LocationFlag | null;
  lng: number | null;
  lat: number | null;
  /** The site's own method, or `lot-outline` where that was unusable. */
  method: string | null;
  metersMoved: number | null;
  metersOutsideLot: number | null;
};
