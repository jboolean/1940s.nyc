import type { FeatureCollection } from 'geojson';
import type { Position } from 'geojson';
import { readJson } from './block.ts';
import { cityDataFile } from './paths.ts';
import { distanceBetween, polygonsOf, type Shape } from './plan.ts';
import type { PlanPoint } from './planMath.ts';
import { crossingWidth } from './streetPlan.ts';
import type { SceneStreet } from './scene.ts';
import { seeded } from './seed.ts';

/** The bare shape of a building across the street. */
export type Mass = { key: string; ring: PlanPoint[]; height: number };

const SCENE_YEAR = 1940;
const FEET_TO_METERS = 0.3048;
const LOT_METERS = 7.6;
const ROW_DEPTH_METERS = 14;
const ROW_FLOORS = { min: 3, max: 5 };
const STOREY_METERS = 3.4;
const PIER_SHED = { width: 28, height: 11 };
/** Rows run on past the corner, to close the view down the cross streets. */
const OVERRUN_METERS = 45;

const along = ({ left, right }: SceneStreet): PlanPoint => {
  const size = distanceBetween(left, right);
  return [(right[0] - left[0]) / size, (right[1] - left[1]) / size];
};

/** An invented row of buildings across a street. */
export const inventRow = (
  street: SceneStreet,
  kind: 'row' | 'pier'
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
    const from = start + index * step;
    const to = from + step;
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
    };
  });
};

/** The street that runs across the far end. */
const CAP_GAP = 12;
/** How far the view down a street runs on, and what closes it. */
const BEYOND = { reach: 105, capDepth: 16, capHeights: [17, 26] };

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
    height: number
  ): Mass => ({
    key,
    ring: [
      at(from, near),
      at(to, near),
      at(to, far),
      at(from, far),
      at(from, near),
    ],
    height,
  });
  const lots = Math.floor(BEYOND.reach / LOT_METERS);
  return [-1, 1].flatMap((end) => {
    const start = end === 1 ? size : 0;
    const crossing = crossingWidth(
      street,
      streets,
      end === 1 ? 'right' : 'left'
    );
    const span = (from: number, to: number): [number, number] =>
      end === 1 ? [start + from, start + to] : [start - to, start - from];
    const rows = [0, 1].flatMap((side) =>
      Array.from({ length: lots }, (_, index) => {
        const key = `${name}-${left[0].toFixed()}-${end}-${side}-${index}`;
        const from = crossing + index * LOT_METERS;
        const floors =
          ROW_FLOORS.min +
          Math.floor(seeded(key) * (ROW_FLOORS.max - ROW_FLOORS.min + 1));
        return block(
          key,
          span(from, from + LOT_METERS),
          side === 0
            ? [-ROW_DEPTH_METERS, 0]
            : [width, width + ROW_DEPTH_METERS],
          floors * STOREY_METERS + 1.5
        );
      })
    );
    const [low, high] = BEYOND.capHeights as [number, number];
    const CAPS = 4;
    const reach = width + 2 * ROW_DEPTH_METERS;
    const caps = Array.from({ length: CAPS }, (_, index) => {
      const key = `${name}-${left[0].toFixed()}-${end}-cap-${index}`;
      const from = -ROW_DEPTH_METERS + (reach * index) / CAPS;
      return block(
        key,
        span(
          crossing + BEYOND.reach + CAP_GAP,
          crossing + BEYOND.reach + CAP_GAP + BEYOND.capDepth
        ),
        [from, from + reach / CAPS],
        low + seeded(key) * (high - low)
      );
    });
    return [...rows, ...caps];
  });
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
