import type { FeatureCollection } from 'geojson';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { readerFromArgs } from './args.ts';
import { blockFromArgs, readJson, writeJson } from './block.ts';
import { readCorrections } from './corrections.ts';
import { outlinesFile, recordsDir } from './paths.ts';
import { mapFloors, readLots } from './photoContext.ts';
import { readerName, recordAnswerName, savedReading } from './readers.ts';
import { BuildingRecord, SCHEMA_VERSION, type Reading } from './schema.ts';
import type { Outline } from './types.ts';

/** Period storeys run from about 9 ft in a row house to 16 ft in a loft. */
const FEET_PER_FLOOR = { min: 9, max: 18 };
/** Window columns in the houses and tenements of the two pilot blocks. */
const FEET_PER_BAY = { min: 5, max: 9 };
const MUST_BE_SEEN = ['floors', 'bays', 'groundFloor', 'cornice'] as const;

const { positionals, reader } = readerFromArgs();
const block = blockFromArgs(positionals);

const warningsFor = ({ building, target }: Reading, outline: Outline) => {
  const warnings: string[] = [];
  const floors = building.floors.value;
  const bays = building.bays.value;
  const expectedFloors = mapFloors(outline);
  if (target.confidence === 'low') warnings.push('unsure which building it is');
  for (const field of MUST_BE_SEEN) {
    if (building[field].value === null) warnings.push(`${field} not visible`);
  }
  if (floors && expectedFloors && floors !== expectedFloors) {
    warnings.push(`${floors} floors, but ${expectedFloors} on the map`);
  }
  if (floors && outline.roofHeightFeet) {
    const height = outline.roofHeightFeet / floors;
    if (height < FEET_PER_FLOOR.min || height > FEET_PER_FLOOR.max) {
      warnings.push(`${Math.round(height)} feet per floor is unlikely`);
    }
  }
  if (bays && outline.frontFeet) {
    const width = outline.frontFeet / bays;
    if (width < FEET_PER_BAY.min || width > FEET_PER_BAY.max) {
      warnings.push(`${Math.round(width)} feet per bay is unlikely`);
    }
  }
  return warnings;
};

const differencesFor = ({ building }: Reading, outline: Outline) => {
  if (outline.source === 'atlas-1930') return ['the building is gone'];
  const floors = building.floors.value;
  return floors && outline.plutoFloors && floors !== outline.plutoFloors
    ? [`${floors} floors in the photo, ${outline.plutoFloors} today`]
    : [];
};

const missing: number[] = [];
const seasons = { snow: {}, trees: {}, awnings: {}, elevatedRailway: {} };
const count = (tally: Record<string, number>, key: string) => {
  tally[key] = (tally[key] ?? 0) + 1;
};
let warned = 0;

await mkdir(recordsDir(block), { recursive: true });
const lots = await readLots(block);
const { floors: givenFloors = [] } = await readCorrections(block);

/** Storeys as corrected by hand, else as read, else as printed on the map. */
const withFloors = (reading: Reading, outline: Outline): Reading => {
  const given = givenFloors.find(({ lot }) => lot === outline.lot)?.floors;
  const { floors } = reading.building;
  const value = given ?? floors.value ?? mapFloors(outline);
  return value === floors.value
    ? reading
    : {
        ...reading,
        building: {
          ...reading.building,
          floors: { value, confidence: given ? 'high' : 'low' },
        },
      };
};

for (const lot of lots) {
  const { photo, otherPhotos, outline } = lot;
  const saved = await savedReading(reader, recordAnswerName(lot));
  if (!saved) {
    missing.push(photo.lot);
    continue;
  }
  const reading = withFloors(saved, outline);
  const record = BuildingRecord.parse({
    schemaVersion: SCHEMA_VERSION,
    block,
    lot: photo.lot,
    address: photo.address,
    status: 'observed',
    sources: {
      photo: photo.identifier,
      otherPhotos,
      readBy: readerName(reader),
      photoWidth: reader.size,
      outline: outline.source,
    },
    years: { footprint: outline.footprintYear, pluto: outline.plutoYearBuilt },
    differsFromToday: differencesFor(reading, outline),
    warnings: warningsFor(reading, outline),
    reading,
  });
  await writeJson(path.join(recordsDir(block), `${photo.lot}.json`), record);
  if (record.warnings.length > 0) {
    warned += 1;
    console.log(
      `lot ${photo.lot}, ${photo.address}: ${record.warnings.join('; ')}`
    );
  }
  for (const clue of Object.keys(seasons) as (keyof typeof seasons)[]) {
    count(seasons[clue], reading.photo[clue]);
  }
}

const invented = await inventMissing();
if (invented.length > 0) {
  console.log(`Invented, for want of a photo: lots ${invented.join(', ')}`);
}
console.log(`${lots.length - missing.length} records, ${warned} with warnings`);
console.log('Photos by season clue:', seasons);
if (missing.length > 0) {
  console.error(`No reading for lots ${missing.join(', ')}`);
  process.exitCode = 1;
}

/**
 * Gives a lot without a photo the style of its nearest photographed
 * neighbour, with the floors on the map and no signs.
 */
async function inventMissing() {
  const { sameBuilding, cleared = [] } = await readCorrections(block);
  const covered = new Set([
    ...cleared.flatMap((group) => group.lots),
    ...lots.map(({ photo }) => photo.lot),
    ...sameBuilding.flatMap((group) => group.lots),
  ]);
  const { features } = await readJson<FeatureCollection<never, Outline>>(
    outlinesFile(block)
  );
  const added: number[] = [];
  for (const { properties: outline } of features) {
    if (covered.has(outline.lot)) continue;
    const neighbour = lots.toSorted(
      (a, b) =>
        Math.abs(a.photo.lot - outline.lot) -
        Math.abs(b.photo.lot - outline.lot)
    )[0]!;
    const style = await savedReading(reader, recordAnswerName(neighbour));
    if (!style) continue;
    const record = BuildingRecord.parse({
      schemaVersion: SCHEMA_VERSION,
      block,
      lot: outline.lot,
      address: null,
      status: 'invented',
      sources: {
        photo: null,
        otherPhotos: [],
        readBy: null,
        photoWidth: null,
        outline: outline.source,
      },
      years: {
        footprint: outline.footprintYear,
        pluto: outline.plutoYearBuilt,
      },
      differsFromToday: [],
      warnings: [`style copied from lot ${neighbour.photo.lot}`],
      reading: {
        ...style,
        building: {
          ...style.building,
          floors: {
            value: Math.floor(
              givenFloors.find(({ lot }) => lot === outline.lot)?.floors ??
                mapFloors(outline) ??
                style.building.floors.value ??
                3
            ),
            confidence: 'low',
          },
          bays: { value: null, confidence: 'not-visible' },
          signs: [],
          other: '',
        },
      },
    });
    await writeJson(
      path.join(recordsDir(block), `${outline.lot}.json`),
      record
    );
    added.push(outline.lot);
  }
  return added;
}
