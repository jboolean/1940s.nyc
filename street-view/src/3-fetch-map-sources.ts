import { bbox, buffer, multiPoint } from '@turf/turf';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import { fetchOnce } from './fetchOnce.ts';
import { flagLocations } from './flagLocations.ts';
import { ATLAS_ZOOM, TILE_SIZE, toWorldPixel } from './mapProjection.ts';
import {
  atlasImageFile,
  atlasOriginFile,
  cityDataFile,
  photosFile,
  STORE_DIR,
} from './paths.ts';
import type { Photo } from './types.ts';

const ATLAS = 'manhattan-atlas-1930';
/** Reaches the surrounding streets, since photo points sit inside their lots. */
const MARGIN_METERS = 60;
/** About 100 m. */
const BEYOND_DEGREES = 0.001;

const block = blockFromArgs();
const photos = await readJson<Photo[]>(photosFile(block));
const flags = flagLocations(photos);
const trusted = photos.filter(({ identifier }) => !flags.has(identifier));
if (trusted.length === 0) {
  throw new Error('No photo has a usable location, so the block is unplaced');
}

const [west, south, east, north] = bbox(
  buffer(
    multiPoint(trusted.map(({ lng, lat }) => [lng!, lat!])),
    MARGIN_METERS,
    {
      units: 'meters',
    }
  )!
);
const toTile = (pixel: number) => Math.floor(pixel / TILE_SIZE);
const [left, top] = toWorldPixel([west, north]).map(toTile) as [number, number];
const [right, bottom] = toWorldPixel([east, south]).map(toTile) as [
  number,
  number,
];

let downloaded = 0;
const tiles = [];
for (let x = left; x <= right; x += 1) {
  for (let y = top; y <= bottom; y += 1) {
    const tile = `${ATLAS}/${ATLAS_ZOOM}/${x}/${y}.webp`;
    const file = path.join(STORE_DIR, 'tiles', tile);
    const url = `https://maptiles.1940s.nyc/${tile.replace(ATLAS, `${ATLAS}/webp-lossy-hi`)}`;
    if (await fetchOnce(url, file)) downloaded += 1;
    tiles.push({
      input: file,
      left: (x - left) * TILE_SIZE,
      top: (y - top) * TILE_SIZE,
    });
  }
}
const cityFiles = await fetchCityData();

await mkdir(path.dirname(atlasImageFile(block)), { recursive: true });
await sharp({
  create: {
    width: (right - left + 1) * TILE_SIZE,
    height: (bottom - top + 1) * TILE_SIZE,
    channels: 3,
    background: 'white',
  },
})
  .composite(tiles)
  .png()
  .toFile(atlasImageFile(block));
await writeJson(atlasOriginFile(block), [left * TILE_SIZE, top * TILE_SIZE]);

console.log(
  `${downloaded + cityFiles} downloaded, ${tiles.length} atlas tiles in the store`
);

async function fetchCityData() {
  const area = `${north}, ${west}, ${south}, ${east}`;
  // The ground is seen from further off than the houses are built.
  const around = [
    north + BEYOND_DEGREES,
    west - BEYOND_DEGREES,
    south - BEYOND_DEGREES,
    east + BEYOND_DEGREES,
  ].join(', ');
  const queries = {
    footprints: `https://data.cityofnewyork.us/resource/5zhs-2jue.geojson?${new URLSearchParams(
      { $where: `within_box(the_geom, ${area})`, $limit: '5000' }
    )}`,
    heights: `https://data.cityofnewyork.us/resource/9uxf-ng6q.geojson?${new URLSearchParams(
      { $where: `within_box(the_geom, ${around})`, $limit: '20000' }
    )}`,
    pluto: `https://data.cityofnewyork.us/resource/64uk-42ks.json?${new URLSearchParams(
      { borough: 'MN', block: String(block), $limit: '5000' }
    )}`,
  };
  let count = 0;
  for (const dataset of ['footprints', 'heights', 'pluto'] as const) {
    if (await fetchOnce(queries[dataset], cityDataFile(block, dataset))) {
      count += 1;
    }
  }
  return count;
}
