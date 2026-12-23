import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { readJson } from './block.ts';
import { readCorrections, type Corrections } from './corrections.ts';
import { outlinesFile, photosFile, recordsDir } from './paths.ts';
import {
  distanceBetween,
  findFront,
  findSides,
  planProjection,
  polygonsOf,
  splitByStreets,
  type Side,
} from './plan.ts';
import { type PlanPoint } from './planMath.ts';
import type { BuildingRecord } from './schema.ts';
import type { Outline, Photo } from './types.ts';

export type Front = {
  street: string;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
  /** The front that the building's own photo shows. */
  photographed: boolean;
};

export type Building = {
  /** Every lot the building covers; the first names it. */
  lots: number[];
  record: BuildingRecord;
  outline: Outline;
  /** Outer rings, in metres from the block's middle. */
  rings: PlanPoint[][];
  fronts: Front[];
};

export type StreetSide = Side & { street: string };

const nameSides = (
  sides: Side[],
  rings: PlanPoint[][][],
  streets: (string | null)[],
  lots: number[],
  given: NonNullable<Corrections['sideStreets']>
): StreetSide[] => {
  const votes = sides.flatMap((side, index) => {
    const names = rings.flatMap((lotRings, lot) =>
      streets[lot] && findFront(lotRings, side) ? [streets[lot]!] : []
    );
    return [...new Set(names)].map((street) => ({
      index,
      street,
      count: names.filter((name) => name === street).length,
    }));
  });
  const named = new Map<number, string>();
  for (const { index, street } of votes.toSorted((a, b) => b.count - a.count)) {
    if (!named.has(index) && ![...named.values()].includes(street)) {
      named.set(index, street);
    }
  }
  for (const { lots: along, street } of given) {
    const at = along.map((lot) => lots.indexOf(lot));
    if (at.includes(-1) || [...named.values()].includes(street)) continue;
    const index = sides.findIndex(
      (side, which) =>
        !named.has(which) && at.every((lot) => findFront(rings[lot]!, side))
    );
    if (index >= 0) named.set(index, street);
  }
  return sides.flatMap((side, index) => {
    const street = named.get(index);
    return street ? [{ ...side, street }] : [];
  });
};

/** Footprints from the air leave slits between houses that touch. */
const MAX_SLIT_METERS = 1;

const closeGaps = (buildings: Building[], street: string) => {
  const fronts = buildings.flatMap((building) =>
    building.fronts.filter((front) => front.street === street)
  );
  for (const front of fronts) {
    const next = fronts.find(
      (other) =>
        other !== front &&
        distanceBetween(front.right, other.left) < MAX_SLIT_METERS
    );
    if (!next) continue;
    const middle: PlanPoint = [
      (front.right[0] + next.left[0]) / 2,
      (front.right[1] + next.left[1]) / 2,
    ];
    front.right = middle;
    next.left = middle;
  }
  for (const front of fronts) {
    front.width = distanceBetween(front.left, front.right);
  }
};

type Project = ReturnType<typeof planProjection>;

/**
 * Puts outlines, records and corrections together, in plan coordinates.
 * They are measured from the block's own middle, unless another block's
 * projection is given.
 */
export const readBuildings = async (block: number, from?: Project) => {
  const { features } = await readJson<
    FeatureCollection<Polygon | MultiPolygon, Outline>
  >(outlinesFile(block));
  const photos = await readJson<Photo[]>(photosFile(block));
  const {
    photoFronts,
    sameBuilding,
    sideStreets = [],
    cleared = [],
  } = await readCorrections(block);
  const coordinates = features.flatMap((lot) => polygonsOf(lot)[0]![0]!);
  const middle = [0, 1].map(
    (axis) =>
      (Math.min(...coordinates.map((point) => point[axis]!)) +
        Math.max(...coordinates.map((point) => point[axis]!))) /
      2
  );
  const project = from ?? planProjection(middle);

  const parts = await Promise.all(
    splitByStreets(features).map(async (all) => {
      const lots = all.filter(
        ({ properties: { lot } }) =>
          !cleared.some((group) => group.lots.includes(lot))
      );
      const rings = lots.map((lot) =>
        polygonsOf(lot).map((polygon) => polygon[0]!.map(project))
      );
      const streets = lots.map(
        ({ properties: { lot } }) =>
          photos.find((photo) => photo.lot === lot)?.street ?? null
      );
      const sides = nameSides(
        findSides(rings.flat()),
        rings,
        streets,
        lots.map(({ properties }) => properties.lot),
        sideStreets
      );

      const buildings: Building[] = [];
      for (const [index, { properties: outline }] of lots.entries()) {
        const { lot } = outline;
        const shared = sameBuilding.find((group) => group.lots.includes(lot));
        if (shared && shared.photoLot !== lot) continue;
        const members = shared?.lots ?? [lot];
        const ownRings = shared
          ? lots.flatMap(({ properties }, at) =>
              members.includes(properties.lot) ? rings[at]! : []
            )
          : rings[index]!;
        const file = path.join(recordsDir(block), `${lot}.json`);
        if (!existsSync(file)) throw new Error(`Lot ${lot} has no record`);
        const photoStreet =
          photoFronts.find((front) => front.lot === lot)?.street ??
          streets[index];
        const fronts = sides.flatMap((side): Front[] => {
          const front = findFront(ownRings, side);
          return front
            ? [
                {
                  street: side.street,
                  ...front,
                  normal: side.normal,
                  width: distanceBetween(front.left, front.right),
                  photographed: side.street === photoStreet,
                },
              ]
            : [];
        });
        buildings.push({
          lots: [lot, ...members.filter((member) => member !== lot)],
          record: await readJson<BuildingRecord>(file),
          outline,
          rings: ownRings,
          fronts,
        });
      }
      sides.forEach(({ street }) => closeGaps(buildings, street));
      return { sides, buildings };
    })
  );
  return { middle, project, parts };
};
