import type { Position } from 'geojson';

export const TILE_SIZE = 256;
export const ATLAS_ZOOM = 20;

const WORLD_SIZE = TILE_SIZE * 2 ** ATLAS_ZOOM;

/** Longitude and latitude to web map pixels at the atlas zoom, and back. */
export const toWorldPixel = ([lng, lat]: Position): [number, number] => {
  const sine = Math.sin((lat! * Math.PI) / 180);
  return [
    ((lng! + 180) / 360) * WORLD_SIZE,
    (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * WORLD_SIZE,
  ];
};

export const fromWorldPixel = ([x, y]: Position): [number, number] => [
  (x! / WORLD_SIZE) * 360 - 180,
  (Math.atan(Math.sinh(Math.PI * (1 - (2 * y!) / WORLD_SIZE))) * 180) / Math.PI,
];
