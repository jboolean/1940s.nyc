import { distance, point } from '@turf/turf';
import type { Photo } from './types.ts';

const MAX_METERS_FROM_MEDIAN = 250;

/** A person has already corrected these, so they are never overruled. */
export const TRUSTED_METHOD = 'user';

export type LocationFlag = 'missing' | 'far-from-block' | 'stacked';

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
};

const isLocated = (
  photo: Photo
): photo is Photo & { lng: number; lat: number } =>
  photo.lng !== null && photo.lat !== null;

/** Finds the photos whose recorded location cannot be right. */
export const flagLocations = (photos: Photo[]) => {
  const located = photos.filter(isLocated);
  const flags = new Map<string, LocationFlag>();

  const addressesByPoint = Map.groupBy(
    located,
    ({ lng, lat }) => `${lng},${lat}`
  );
  const center =
    located.length > 0
      ? point([
          median(located.map(({ lng }) => lng)),
          median(located.map(({ lat }) => lat)),
        ])
      : null;

  for (const photo of photos) {
    if (!isLocated(photo)) {
      flags.set(photo.identifier, 'missing');
      continue;
    }
    if (photo.locationMethod === TRUSTED_METHOD) continue;

    const { lng, lat } = photo;
    const sharing = addressesByPoint.get(`${lng},${lat}`)!;
    if (new Set(sharing.map(({ address }) => address)).size > 1) {
      flags.set(photo.identifier, 'stacked');
    } else if (
      distance(center!, point([lng, lat]), { units: 'meters' }) >
      MAX_METERS_FROM_MEDIAN
    ) {
      flags.set(photo.identifier, 'far-from-block');
    }
  }
  return flags;
};
