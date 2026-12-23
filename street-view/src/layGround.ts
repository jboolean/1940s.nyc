import type { FeatureCollection, Point } from 'geojson';
import { readJson } from './block.ts';
import { readBuildings } from './buildings.ts';
import { readCorrections } from './corrections.ts';
import { groundThrough, type GroundGrid, type Height } from './ground.ts';
import { fromWorldPixel } from './mapProjection.ts';
import { atlasOriginFile, cityDataFile, heightsFile } from './paths.ts';
import type { PlanPoint } from './planMath.ts';

/** Heights read off the 1930 atlas, for ground that was raised or dug since. */
type AtlasHeights = {
  source: string;
  points: {
    crossing: string;
    pixel: [number, number];
    feet: number;
    inches: number;
    assumed?: boolean;
  }[];
};

const METERS_PER_FOOT = 0.3048;
/** The city's code for a spot on the ground. The others are on roofs. */
const GROUND_SPOT = '300000';
/** Printed heights are exact; the city's spots lie on curbs and in yards. */
const LOOSENESS = { atlas: 0, city: 0.02 };
const STEP = 10;
/** Metres around the block that the grid covers. */
const REACH = 260;

/** No street climbs steeper than this over so few metres, as a share. */
const STEEPEST = 0.1;
const STEP_UP = 1.5;
/** One low spot may be a cellar or a railway cut; so many are the ground. */
const ENOUGH_LOWER = 3;

/** Leaves out the spots on bridges and ramps, which the city counts as ground. */
const withoutBridges = (spots: Height[]) =>
  spots.filter(
    ({ at, height }) =>
      spots.filter(
        (other) =>
          height - other.height >
          STEP_UP +
            STEEPEST * Math.hypot(at[0] - other.at[0], at[1] - other.at[1])
      ).length < ENOUGH_LOWER
  );

/** The block's ground, level zero at the middle of the plan. */
export const layGround = async (block: number): Promise<GroundGrid> => {
  const { project } = await readBuildings(block);
  const atlas = await readJson<AtlasHeights>(heightsFile(block)).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  );
  let known: Height[];
  if (atlas) {
    const [left, top] = await readJson<[number, number]>(
      atlasOriginFile(block)
    );
    known = atlas.points.map(({ pixel: [x, y], feet, inches }) => ({
      at: project(fromWorldPixel([left + x, top + y])),
      height: (feet + inches / 12) * METERS_PER_FOOT,
    }));
  } else {
    const { features } = await readJson<
      FeatureCollection<Point, { elevation: string; sub_code: string }>
    >(cityDataFile(block, 'heights'));
    const spots = features
      .filter(({ properties }) => properties.sub_code === GROUND_SPOT)
      .map(({ geometry, properties }) => ({
        at: project(geometry.coordinates),
        height: Number(properties.elevation) * METERS_PER_FOOT,
      }));
    const { ramps = [] } = await readCorrections(block);
    known = withoutBridges(spots).filter(
      ({ at, height }) =>
        !ramps.some(
          ({ from, to, above }) =>
            height > above &&
            [0, 1].every(
              (axis) => at[axis]! >= from[axis]! && at[axis]! <= to[axis]!
            )
        )
    );
    if (known.length < spots.length)
      console.log(
        `ground: ${spots.length - known.length} heights stand on bridges and are left out`
      );
  }
  const heightAt = groundThrough(
    known,
    atlas ? LOOSENESS.atlas : LOOSENESS.city
  );
  const zero = heightAt([0, 0]);
  const lines = Array.from(
    { length: (2 * REACH) / STEP + 1 },
    (_, index) => index * STEP - REACH
  );
  const off = known.map(({ at, height }) => Math.abs(heightAt(at) - height));
  const all = known.map(({ height }) => height);
  console.log(
    `ground: ${known.length} heights from ${atlas ? 'the 1930 atlas' : 'the city'}, ${Math.min(...all).toFixed(1)} to ${Math.max(...all).toFixed(1)} m; the sheet passes them by ${Math.max(...off).toFixed(2)} m at most`
  );
  const from: PlanPoint = [-REACH, -REACH];
  return {
    from,
    step: STEP,
    rows: lines.map((z) =>
      lines.map((x) => Number((heightAt([x, z]) - zero).toFixed(3)))
    ),
  };
};
