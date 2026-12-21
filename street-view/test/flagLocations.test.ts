import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flagLocations } from '../src/flagLocations.ts';
import type { Photo } from '../src/types.ts';

const photo = (identifier: string, changes: Partial<Photo> = {}): Photo => ({
  identifier,
  block: 1,
  lot: 1,
  address: `${identifier} Dey Street`,
  buildingNumberStart: null,
  buildingNumberEnd: null,
  street: 'Dey Street',
  lng: -74.0125,
  lat: 40.7115,
  locationMethod: 'pluto',
  ...changes,
});

test('flags missing, far and stacked photos, but no correction or second view', () => {
  const flags = flagLocations([
    photo('good', { lng: -74.0126 }),
    photo('good, second view', { lng: -74.0126, address: 'good Dey Street' }),
    photo('good, next door', { lng: -74.0127 }),
    photo('missing', { lng: null, lat: null }),
    photo('far', { lat: 40.7215 }),
    photo('stacked 1'),
    photo('stacked 2'),
    photo('corrected', { lat: 40.7215, lng: -74.02, locationMethod: 'user' }),
  ]);
  assert.deepEqual(Object.fromEntries(flags), {
    missing: 'missing',
    far: 'far-from-block',
    'stacked 1': 'stacked',
    'stacked 2': 'stacked',
  });
});
