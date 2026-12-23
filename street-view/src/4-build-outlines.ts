import {
  area,
  bbox,
  difference,
  distance,
  featureCollection,
  flatten,
  intersect,
  polygon,
  union,
} from '@turf/turf';
import type {
  Feature,
  FeatureCollection,
  MultiPolygon,
  Polygon,
  Position,
} from 'geojson';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { alignAtlas } from './alignAtlas.ts';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import { fromWorldPixel, toWorldPixel } from './mapProjection.ts';
import {
  atlasImageFile,
  atlasOriginFile,
  atlasTraceFile,
  cityDataFile,
  outlineCheckFile,
  outlinesFile,
  photosFile,
} from './paths.ts';
import type { AtlasTrace, Outline, Photo } from './types.ts';

const SCENE_YEAR = 1940;
/** The city's code for a building, as opposed to a shed or a skybridge. */
const BUILDING_FEATURE_CODE = '2100';
/** A footprint belongs to a traced lot when most of it lies inside. */
const MIN_SHARE_INSIDE = 0.8;
/** Below this, a footprint only grazes a traced lot it does not share. */
const MIN_SHARED = 0.25;
const FIRST_CONDO_LOT = 7501;
const LOTS_PER_BLOCK = 10_000;
const MAX_FRONTAGE_ERROR = 0.15;
const MAX_OVERLAP_SQUARE_METERS = 2;

type Shape = Feature<Polygon | MultiPolygon>;
type Footprint = Feature<
  MultiPolygon,
  {
    bin: string;
    base_bbl: string;
    construction_year: string | null;
    height_roof: string | null;
    ground_elevation: string | null;
    feature_code: string;
  }
>;

const block = blockFromArgs();
const photos = await readJson<Photo[]>(photosFile(block));
const trace = await readJson<AtlasTrace>(atlasTraceFile(block)).catch(
  (error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
);
const { features } = await readJson<FeatureCollection>(
  cityDataFile(block, 'footprints')
);

/** Condominiums get a new lot number and keep the old one as `appbbl`. */
const pluto = new Map(
  (
    await readJson<
      {
        lot: string;
        appbbl?: string;
        yearbuilt?: string;
        numfloors?: string;
        bldgfront?: string;
      }[]
    >(cityDataFile(block, 'pluto'))
  ).map(({ lot, appbbl, yearbuilt, numfloors, bldgfront }) => [
    Number(lot) >= FIRST_CONDO_LOT && appbbl
      ? Number(appbbl) % LOTS_PER_BLOCK
      : Number(lot),
    {
      plutoYearBuilt: Number(yearbuilt) || null,
      plutoFloors: Number(numfloors) || null,
      frontFeet: Number(bldgfront) || null,
    },
  ])
);
const plutoFor = (lot: number) =>
  pluto.get(lot) ?? {
    plutoYearBuilt: null,
    plutoFloors: null,
    frontFeet: null,
  };

const blockPrefix = `1${String(block).padStart(5, '0')}`;
const standingIn1940 = (features as Footprint[]).filter(
  ({ properties }) =>
    properties.base_bbl.startsWith(blockPrefix) &&
    properties.feature_code === BUILDING_FEATURE_CODE &&
    Number(properties.construction_year) > 0 &&
    Number(properties.construction_year) <= SCENE_YEAR
);

/**
 * One or two old buildings cannot tell where the atlas lies. The blocks around
 * have old ones too, and they are on the same sheet.
 */
const ENOUGH_TO_ALIGN = 8;
const ATLAS_YEAR = 1930;
const forAligning =
  standingIn1940.length >= ENOUGH_TO_ALIGN
    ? standingIn1940
    : (features as Footprint[]).filter(
        ({ properties }) =>
          properties.feature_code === BUILDING_FEATURE_CODE &&
          Number(properties.construction_year) > 0 &&
          Number(properties.construction_year) <= ATLAS_YEAR
      );

const atlasOrigin = await readJson<[number, number]>(atlasOriginFile(block));
/** Null when no building of the period survives to align the atlas with. */
const atlasShift =
  forAligning.length > 0
    ? await alignAtlas(
        atlasImageFile(block),
        atlasOrigin,
        forAligning.map(({ geometry }) => geometry)
      )
    : null;
const [shiftX, shiftY] = atlasShift ?? [0, 0];

const problems: string[] = [];
const tracedLots = (trace?.lots ?? []).map((traced) => {
  const ring: Position[] = traced.ring.map(([x, y]) =>
    fromWorldPixel([
      trace!.origin[0] + x + shiftX,
      trace!.origin[1] + y + shiftY,
    ])
  );
  const frontage = distance(ring[0]!, ring[1]!, { units: 'feet' });
  if (Math.abs(frontage / traced.frontageFeet - 1) > MAX_FRONTAGE_ERROR) {
    problems.push(
      `lot ${traced.lot}: traced front is ${frontage.toFixed(1)} ft, the atlas prints ${traced.frontageFeet}`
    );
  }
  return { ...traced, shape: polygon([[...ring, ring[0]!]]) };
});

/** The atlas is closer in time than PLUTO, so its figures come first. */
const fromTrace = (lot: number) => {
  const traced = tracedLots.find((candidate) => candidate.lot === lot);
  return {
    atlasStories: traced?.stories ?? null,
    ...(traced && { frontFeet: traced.frontageFeet }),
  };
};

const shared = (a: Shape, b: Shape) => intersect(featureCollection([a, b]));
const merge = (shapes: Shape[]) =>
  shapes.length > 1 ? union(featureCollection(shapes))! : shapes[0]!;

/** Cutting along a party wall can leave slivers behind. */
const largestPart = (shape: Shape): Polygon =>
  flatten(shape).features.toSorted((a, b) => area(b) - area(a))[0]!
    .geometry as Polygon;

const fromFootprints = (
  lot: number,
  footprints: Footprint[],
  shape: Shape,
  note: string | null
): Feature<Polygon | MultiPolygon, Outline> => {
  const highest = footprints.toSorted(
    (a, b) =>
      Number(b.properties.height_roof) - Number(a.properties.height_roof)
  )[0]!.properties;
  return {
    type: 'Feature',
    geometry: shape.geometry,
    properties: {
      lot,
      source: 'nyc-footprint',
      buildingNumbers: footprints.map(({ properties }) => properties.bin),
      footprintYear: Number(highest.construction_year),
      ...plutoFor(lot),
      roofHeightFeet: Number(highest.height_roof),
      groundElevationFeet: Number(highest.ground_elevation),
      ...fromTrace(lot),
      note,
    },
  };
};

const outlines: Feature<Polygon | MultiPolygon, Outline>[] = [];
const claimed = new Set<Footprint>();
const cuts = new Map<Footprint, Shape[]>();

for (const { lot, shape, name, note } of tracedLots) {
  const overlaps = standingIn1940.map((footprint) => {
    const overlap = shared(footprint, shape);
    return {
      footprint,
      overlap,
      share: overlap ? area(overlap) / area(footprint) : 0,
    };
  });
  const own = overlaps.filter(({ share }) => share >= MIN_SHARE_INSIDE);
  const partial = overlaps.find(
    ({ share }) => share >= MIN_SHARED && share < MIN_SHARE_INSIDE
  );
  if (own.length > 0) {
    const footprints = own.map(({ footprint }) => footprint);
    footprints.forEach((footprint) => claimed.add(footprint));
    outlines.push(
      fromFootprints(
        lot,
        footprints,
        merge(footprints),
        'Now part of a larger lot; matched to its footprint through the atlas'
      )
    );
  } else if (partial) {
    const { footprint, overlap } = partial;
    cuts.set(footprint, [...(cuts.get(footprint) ?? []), shape]);
    outlines.push(
      fromFootprints(
        lot,
        [footprint],
        overlap!,
        'Cut to the building on the atlas, which is smaller than the one today'
      )
    );
  } else {
    // The two sources differ by a fraction of a metre along party walls.
    const clear = overlaps
      .filter(({ overlap }) => overlap)
      .reduce<Shape>(
        (rest, { footprint }) =>
          difference(featureCollection([rest, footprint])) ?? rest,
        shape
      );
    outlines.push({
      type: 'Feature',
      geometry: largestPart(clear),
      properties: {
        lot,
        source: 'atlas-1930',
        buildingNumbers: [],
        footprintYear: null,
        ...plutoFor(lot),
        roofHeightFeet: null,
        groundElevationFeet: null,
        ...fromTrace(lot),
        note: [name, note].filter(Boolean).join('. ') || null,
      },
    });
  }
}

const tracedNumbers = new Set(tracedLots.map(({ lot }) => lot));
const byLot = Map.groupBy(
  standingIn1940.filter((footprint) => !claimed.has(footprint)),
  ({ properties }) => Number(properties.base_bbl.slice(blockPrefix.length))
);
for (const [lot, footprints] of byLot) {
  if (tracedNumbers.has(lot)) continue;
  const shapes = footprints.map((footprint) =>
    (cuts.get(footprint) ?? []).reduce<Shape>(
      (rest, cut) => difference(featureCollection([rest, cut])) ?? rest,
      footprint
    )
  );
  outlines.push(fromFootprints(lot, footprints, merge(shapes), null));
}
outlines.sort((a, b) => a.properties.lot - b.properties.lot);

const outlined = new Set(outlines.map(({ properties }) => properties.lot));
const untraced = [...new Set(photos.map(({ lot }) => lot))].filter(
  (lot) => !outlined.has(lot)
);
if (untraced.length > 0) {
  problems.push(
    `trace these lots from the atlas: ${untraced.join(', ')} (process/trace-atlas.md)`
  );
}
for (const [index, a] of outlines.entries()) {
  for (const b of outlines.slice(index + 1)) {
    const overlap = shared(a, b);
    if (overlap && area(overlap) > MAX_OVERLAP_SQUARE_METERS) {
      problems.push(
        `lots ${a.properties.lot} and ${b.properties.lot} overlap by ${area(overlap).toFixed(1)} square metres`
      );
    }
  }
}

await writeJson(outlinesFile(block), {
  ...featureCollection(outlines),
  atlasShiftPixels: atlasShift,
});
await drawCheckImage();

const sources = Object.groupBy(outlines, ({ properties }) => properties.source);
for (const [source, group] of Object.entries(sources)) {
  console.log(`${source}: ${group.length} lots`);
}
console.log(
  atlasShift
    ? `atlas moved by ${atlasShift.join(', ')} pixels to meet the surviving buildings`
    : 'atlas used where it lies: no building of the period survives'
);
console.log(`Compare with the atlas: ${outlineCheckFile(block)}`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}

/** Draws the outlines over the atlas, so a misplaced one is visible. */
async function drawCheckImage() {
  const toImage = (position: Position) => {
    const [x, y] = toWorldPixel(position);
    return `${(x - atlasOrigin[0] - shiftX).toFixed(1)},${(y - atlasOrigin[1] - shiftY).toFixed(1)}`;
  };
  const shapes = outlines.map(({ geometry, properties }) => {
    const polygons =
      geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry.coordinates;
    const color = properties.source === 'atlas-1930' ? 'blue' : 'green';
    return polygons
      .flat()
      .map(
        (ring) =>
          `<polygon points="${ring.map(toImage).join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>`
      )
      .join('');
  });
  const { width, height } = await sharp(atlasImageFile(block)).metadata();
  const [west, south, east, north] = bbox(featureCollection(outlines));
  const [left, top] = toWorldPixel([west, north]);
  const [right, bottom] = toWorldPixel([east, south]);
  await mkdir(path.dirname(outlineCheckFile(block)), { recursive: true });
  const drawn = await sharp(atlasImageFile(block))
    .composite([
      {
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes.join('')}</svg>`
        ),
      },
    ])
    .toBuffer();
  await sharp(drawn)
    .extract({
      left: Math.floor(left - atlasOrigin[0] - shiftX),
      top: Math.floor(top - atlasOrigin[1] - shiftY),
      width: Math.ceil(right - left),
      height: Math.ceil(bottom - top),
    })
    .toFile(outlineCheckFile(block));
}
