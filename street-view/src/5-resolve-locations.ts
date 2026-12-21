import { distance, pointOnFeature, pointToPolygonDistance } from '@turf/turf';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import { flagLocations, TRUSTED_METHOD } from './flagLocations.ts';
import { locationsFile, outlinesFile, photosFile } from './paths.ts';
import type { Location, Outline, Photo } from './types.ts';

/** A corrected point this far outside its lot is reported, never changed. */
const MAX_METERS_OUTSIDE_LOT = 15;
/** Enough decimal places for about 10 cm. */
const COORDINATE_DECIMALS = 6;

const block = blockFromArgs();
const photos = await readJson<Photo[]>(photosFile(block));
const { features } = await readJson<
  FeatureCollection<Polygon | MultiPolygon, Outline>
>(outlinesFile(block));
const flags = flagLocations(photos);
const round = (value: number) => Number(value.toFixed(COORDINATE_DECIMALS));

const locations = photos.map(
  ({ identifier, lot, address, lng, lat, locationMethod }): Location => {
    const outline = features.find(({ properties }) => properties.lot === lot);
    const flag = flags.get(identifier) ?? null;
    const lotPoint = outline && pointOnFeature(outline).geometry.coordinates;
    const recorded = lng !== null && lat !== null ? [lng, lat] : null;
    const shared = { identifier, lot, address, flag };

    if (flag) {
      return {
        ...shared,
        lng: lotPoint ? round(lotPoint[0]!) : null,
        lat: lotPoint ? round(lotPoint[1]!) : null,
        method: lotPoint ? 'lot-outline' : null,
        metersMoved:
          lotPoint && recorded
            ? Math.round(distance(recorded, lotPoint, { units: 'meters' }))
            : null,
        metersOutsideLot: null,
      };
    }
    return {
      ...shared,
      lng,
      lat,
      method: locationMethod,
      metersMoved: null,
      metersOutsideLot:
        outline && recorded
          ? Math.max(
              0,
              Math.round(
                pointToPolygonDistance(recorded, outline, { units: 'meters' })
              )
            )
          : null,
    };
  }
);
await writeJson(locationsFile(block), locations);

const flagged = locations.filter(({ flag }) => flag);
console.log(
  `${flagged.length} of ${locations.length} photos needed a location`
);
for (const { flag, lot, address, method, metersMoved } of flagged) {
  console.log(
    `lot ${lot}, ${address}: ${flag}, ${method ?? 'UNRESOLVED'}${metersMoved === null ? '' : `, moved ${metersMoved} m`}`
  );
}
for (const { lot, address, method, metersOutsideLot } of locations) {
  if ((metersOutsideLot ?? 0) > MAX_METERS_OUTSIDE_LOT) {
    const kept =
      method === TRUSTED_METHOD ? "a person's correction" : (method ?? '');
    console.log(
      `check lot ${lot}, ${address}: ${metersOutsideLot} m outside its lot, kept (${kept})`
    );
  }
}
if (flagged.some(({ method }) => !method)) process.exitCode = 1;
