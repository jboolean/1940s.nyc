import type { FeatureCollection } from 'geojson';
import type { Position } from 'geojson';
import { readJson } from './block.ts';
import { cityDataFile } from './paths.ts';
import { distanceBetween, polygonsOf, type Shape } from './plan.ts';
import type { PlanPoint } from './planMath.ts';
import {
  BEYOND,
  corridorOf,
  crossingWidth,
  facesRiver,
  overlapArea,
  streetReach,
} from './streetPlan.ts';
import type { SceneStreet } from './scene.ts';
import { seeded } from './seed.ts';

/** The bare shape of a building across the street. */
export type Mass = {
  key: string;
  ring: PlanPoint[];
  height: number;
  isPier?: boolean;
};

const SCENE_YEAR = 1940;
const FEET_TO_METERS = 0.3048;
const LOT_METERS = 7.6;
/** Lots were not all cut alike: a party wall may lie this far off, as a share. */
const UNEVEN_LOTS = 0.16;
const ROW_DEPTH_METERS = 14;
const ROW_FLOORS = { min: 3, max: 5 };
const STOREY_METERS = 3.4;
const PIER_SHED = { width: 28, height: 11 };
/** Rows run on past the corner, to close the view down the cross streets. */
const OVERRUN_METERS = 45;

/** Where the party wall before a lot stands, in lots from the row's start. */
const wallAt = (key: string, index: number, count: number) =>
  index <= 0 || index >= count
    ? index
    : index + (seeded(key, 'party wall', index) - 0.5) * 2 * UNEVEN_LOTS;

const along = ({ left, right }: SceneStreet): PlanPoint => {
  const size = distanceBetween(left, right);
  return [(right[0] - left[0]) / size, (right[1] - left[1]) / size];
};

/** An invented row of buildings across a street. */
export const inventRow = (
  street: SceneStreet,
  kind: 'row' | 'pier',
  /** Set where real outlines stand in the row, or slits open between them. */
  isEven = false
): Mass[] => {
  const direction = along(street);
  const { normal, left, width, name } = street;
  const size = distanceBetween(left, street.right);
  const at = (across: number, out: number): PlanPoint => [
    left[0] + direction[0] * across + normal[0] * out,
    left[1] + direction[1] * across + normal[1] * out,
  ];
  const lot = kind === 'pier' ? PIER_SHED.width : LOT_METERS;
  const start = kind === 'pier' ? -OVERRUN_METERS : 0;
  const end = kind === 'pier' ? size + OVERRUN_METERS : size;
  const count = Math.round((end - start) / lot);
  const step = (end - start) / count;
  return Array.from({ length: count }, (_, index) => {
    const [from, to] = [index, index + 1].map(
      (wall) =>
        start +
        step * (isEven || kind === 'pier' ? wall : wallAt(name, wall, count))
    ) as [number, number];
    const near = width;
    const far = width + ROW_DEPTH_METERS;
    const floors =
      ROW_FLOORS.min +
      Math.floor(seeded(name, index) * (ROW_FLOORS.max - ROW_FLOORS.min + 1));
    const ring = [
      at(from, near),
      at(to, near),
      at(to, far),
      at(from, far),
      at(from, near),
    ];
    return {
      ring,
      height: kind === 'pier' ? PIER_SHED.height : floors * STOREY_METERS + 1.5,
      key: `${name}-${index}`,
      isPier: kind === 'pier',
    };
  });
};

/** What closes the view at the far end of a street. */
const CAP = { depth: 16, heights: [17, 26] };
/** How far an outline may run over a building line before it is in the way. */
const SLACK_METERS = 1;
const SLACK_AREA = 2;

/** Leaves out what would stand on a road or a sidewalk. */
export const clearOfRoads = (
  masses: Mass[],
  streets: SceneStreet[]
): Mass[] => {
  const roads = streets.map((street) =>
    corridorOf(street, streets, SLACK_METERS)
  );
  return masses.filter(({ ring }) =>
    roads.every((road) => overlapArea(ring, road) <= SLACK_AREA)
  );
};

/**
 * Plain rows on both sides of a street beyond its corners, and a row across
 * its far end, so that no view runs out of city.
 */
export const continueStreet = (
  street: SceneStreet,
  streets: SceneStreet[]
): Mass[] => {
  const direction = along(street);
  const { normal, left, width, name } = street;
  const size = distanceBetween(left, street.right);
  const at = (across: number, out: number): PlanPoint => [
    left[0] + direction[0] * across + normal[0] * out,
    left[1] + direction[1] * across + normal[1] * out,
  ];
  const block = (
    key: string,
    [from, to]: [number, number],
    [near, far]: [number, number],
    height: number,
    isPier = false
  ): Mass => ({
    key,
    isPier,
    ring: [
      at(from, near),
      at(to, near),
      at(to, far),
      at(from, far),
      at(from, near),
    ],
    height,
  });
  const rowsAndCaps = [-1, 1].flatMap((end) => {
    // The next part of the block carries the street on from here.
    if (!streetReach(street, streets, end === 1 ? 'right' : 'left').isOpen) {
      return [];
    }
    const start = end === 1 ? size : 0;
    const crossing = crossingWidth(
      street,
      streets,
      end === 1 ? 'right' : 'left'
    );
    const span = (from: number, to: number): [number, number] =>
      end === 1 ? [start + from, start + to] : [start - to, start - from];
    const rows = [0, 1].flatMap((side) => {
      const isPier = side === 1 && facesRiver(street);
      const lot = isPier ? PIER_SHED.width : LOT_METERS;
      const row = `${name}-${left[0].toFixed()}-${end}-${side}`;
      const count = Math.floor(BEYOND.reach / lot);
      return Array.from({ length: count }, (_, index) => {
        const key = `${row}-${index}`;
        // The sheds opposite the block already run on past its corner.
        const [from, to] = [index, index + 1].map((wall) =>
          isPier
            ? OVERRUN_METERS + wall * lot
            : crossing + lot * wallAt(row, wall, count)
        ) as [number, number];
        const floors =
          ROW_FLOORS.min +
          Math.floor(seeded(key) * (ROW_FLOORS.max - ROW_FLOORS.min + 1));
        return block(
          key,
          span(from, to),
          side === 0
            ? [-ROW_DEPTH_METERS, 0]
            : [width, width + ROW_DEPTH_METERS],
          isPier ? PIER_SHED.height : floors * STOREY_METERS + 1.5,
          isPier
        );
      });
    });
    const [low, high] = CAP.heights as [number, number];
    const CAPS = 4;
    const reach = width + 2 * ROW_DEPTH_METERS;
    const caps = Array.from({ length: CAPS }, (_, index) => {
      const key = `${name}-${left[0].toFixed()}-${end}-cap-${index}`;
      const from = -ROW_DEPTH_METERS + (reach * index) / CAPS;
      return block(
        key,
        span(
          crossing + BEYOND.reach + BEYOND.capGap,
          crossing + BEYOND.reach + BEYOND.capGap + CAP.depth
        ),
        [from, from + reach / CAPS],
        low + seeded(key) * (high - low)
      );
    });
    return [...rows, ...caps];
  });
  return clearOfRoads(rowsAndCaps, streets);
};

/** Real outlines and heights across the street, with invented fronts. */
export const readFacingFootprints = async (
  block: number,
  project: (position: Position) => PlanPoint
): Promise<Mass[]> => {
  const { features } = await readJson<FeatureCollection>(
    cityDataFile(block, 'footprints')
  );
  const prefix = `1${String(block).padStart(5, '0')}`;
  return features.flatMap((feature): Mass[] => {
    const properties = feature.properties as Record<string, string>;
    if (
      properties.base_bbl!.startsWith(prefix) ||
      !(Number(properties.construction_year) <= SCENE_YEAR)
    ) {
      return [];
    }
    const ring = polygonsOf(feature as Shape)[0]![0]!.map(project);
    return [
      {
        ring,
        height: Number(properties.height_roof) * FEET_TO_METERS,
        key: properties.bin!,
      },
    ];
  });
};
