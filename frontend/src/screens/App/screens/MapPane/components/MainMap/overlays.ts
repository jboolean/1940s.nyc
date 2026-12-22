// import canUseWebP from 'utils/canUseWebP';

import { bboxPolygon, booleanIntersects } from '@turf/turf';
import { Feature } from 'geojson';
import compact from 'lodash/compact';
import flatMap from 'lodash/flatMap';
import type * as maplibregl from 'maplibre-gl';
import boroughBoundaries from './Borough Boundaries simplified.json';

const LAYER_IDS = [
  'arial-1924',
  'arial-1951',
  'district-1937',
  'atlas-1916',
  'atlas-1930',
  'atlas-1956',
  'lot-label',
  'block-label',
] as const;

const AERIAL_LAYER_IDS: readonly string[] = ['arial-1924', 'arial-1951'];

const LOWEST_STREET_NAME_LAYER = 'roads_labels_minor';

type LayerId = typeof LAYER_IDS[number];
export type OverlayId =
  | 'default-map'
  | 'default-arial'
  | 'arial-1924'
  | 'arial-1951'
  | 'district'
  | 'atlas-1916'
  | 'atlas-1930'
  | 'atlas-1956'
  | 'bbl-label';

const MANHATTAN_BOUNDS_GEOJSON = boroughBoundaries.features.find(
  (feature) => feature.properties['boro_name'] === 'Manhattan'
) as Feature;

const attributionBoundaries: Partial<Record<LayerId, Feature>> = {
  'atlas-1930': MANHATTAN_BOUNDS_GEOJSON,
  'atlas-1956': MANHATTAN_BOUNDS_GEOJSON,
  'atlas-1916': MANHATTAN_BOUNDS_GEOJSON,
};

// For tiles recompressed at edge
// const ext = canUseWebP() ? 'webp' : 'png';

// Overlays are collections of layers
const overlaysToLayers: { [overlay in OverlayId]: LayerId[] } = {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  get 'default-map'() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return
    return this['atlas-1930'];
  },
  get 'default-arial'() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return
    return [...this['arial-1951']];
  },
  'arial-1924': ['arial-1924'],
  'arial-1951': ['arial-1951'],
  district: ['district-1937'],
  'atlas-1916': ['atlas-1916'],
  'atlas-1930': ['atlas-1930'],
  'atlas-1956': ['atlas-1956'],
  'bbl-label': ['block-label', 'lot-label'],
};

const NYC_ATTRIBUTION =
  '© City of New York <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>';

const NYPL_ATTRIBUTION =
  'The Lionel Pincus & Princess Firyal Map Division, NYPL';

const MANHATTAN = [
  -74.04772962763064, 40.68291694544512, -73.90665099539478, 40.87903804730722,
] as const;

export const installLayers = (
  map: maplibregl.Map,
  photoLayer: string,
  {
    fadeOverlays = true,
  }: {
    fadeOverlays?: boolean;
  } = {}
): void => {
  const aerialBeforeLayer = map.getLayer(LOWEST_STREET_NAME_LAYER)
    ? LOWEST_STREET_NAME_LAYER
    : photoLayer;

  [
    {
      url: 'https://nypl-tiles.1940s.nyc/1067/{z}/{x}/{y}.png',
      targetId: 'district-1937',
      attribution: '[1937] ' + NYPL_ATTRIBUTION,
    },
    {
      url: 'https://nypl-tiles.1940s.nyc/862/{z}/{x}/{y}.png',
      targetId: 'atlas-1916',
      attribution: '[1916] ' + NYPL_ATTRIBUTION,
      bounds: MANHATTAN,
    },
    {
      url: 'https://maptiles.1940s.nyc/manhattan-atlas-1930/webp-lossy-hi/{z}/{x}/{y}.webp',
      targetId: 'atlas-1930',
      attribution: '[1930] ' + NYPL_ATTRIBUTION,
      bounds: MANHATTAN,
      maxzoom: 20,
    },
    {
      url: 'https://nypl-tiles.1940s.nyc/1453/{z}/{x}/{y}.png',
      targetId: 'atlas-1956',
      attribution: '[1956] ' + NYPL_ATTRIBUTION,
      bounds: MANHATTAN,
    },
    {
      url: 'https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/Ortho_1924_Mosaic/MapServer/tile/{z}/{y}/{x}',
      targetId: 'arial-1924',
      attribution: '[1924] ' + NYC_ATTRIBUTION,
      maxzoom: 18,
    },
    {
      url: 'https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_1951/MapServer/tile/{z}/{y}/{x}',
      targetId: 'arial-1951',
      attribution: '[1951] ' + NYC_ATTRIBUTION,
      maxzoom: 18,
    },
  ].forEach((mapSpec) => {
    map.addSource(mapSpec.targetId, {
      type: 'raster',
      tiles: [mapSpec.url],
      attribution: mapSpec.attribution,
      tileSize: 256,
      ...(mapSpec.bounds
        ? { bounds: mapSpec.bounds as [number, number, number, number] }
        : {}),
      ...(mapSpec.maxzoom ? { maxzoom: mapSpec.maxzoom } : {}),
    });

    map.addLayer(
      {
        id: mapSpec.targetId,
        source: mapSpec.targetId,
        type: 'raster',
        layout: {
          visibility: 'none',
        },
      },
      AERIAL_LAYER_IDS.includes(mapSpec.targetId)
        ? aerialBeforeLayer
        : photoLayer
    );
  });

  if (fadeOverlays) {
    map.setLayerZoomRange('atlas-1930', 14, 24);
    map.setPaintProperty('atlas-1930', 'raster-opacity', [
      'interpolate',
      ['linear'],
      ['zoom'],
      14,
      0,
      15,
      0.1,
      17,
      1,
    ]);
  }
};

export const setOverlay = (
  map: maplibregl.Map,
  overlayId: OverlayId | null | OverlayId[]
): void => {
  // If overlayId is not an array, convert it to an array
  const overlayIds: OverlayId[] = compact(
    Array.isArray(overlayId) ? overlayId : [overlayId]
  );

  const visibleLayers = flatMap(
    overlayIds,
    (overlayId) => overlaysToLayers[overlayId]
  );
  map.setGlobalStateProperty(
    'aerial',
    visibleLayers.some((layerId) => AERIAL_LAYER_IDS.includes(layerId))
  );

  const mapBounds = map.getBounds();

  // Convert the map bounds into a Turf polygon
  const viewportPolygon = bboxPolygon([
    mapBounds.getWest(),
    mapBounds.getSouth(),
    mapBounds.getEast(),
    mapBounds.getNorth(),
  ]);
  LAYER_IDS.forEach((layerId) => {
    const layerAttributionBounds = attributionBoundaries[layerId];
    map.setLayoutProperty(
      layerId,
      'visibility',
      visibleLayers.includes(layerId) &&
        (!layerAttributionBounds ||
          booleanIntersects(viewportPolygon, layerAttributionBounds))
        ? 'visible'
        : 'none'
    );
  });
};
