import type { Building, Front } from './buildings.ts';
import type { FrontPose } from './camera.ts';
import { flattenFront, readGreyPhoto } from './flattenFront.ts';
import { settledPose, type MeasuredFront } from './measuredFront.ts';
import { distanceBetween } from './plan.ts';
import type { Reading } from './schema.ts';

type WallReading = Pick<
  Reading['building'],
  'wallMaterial' | 'wallPainted' | 'wallLightness'
>;

export type HouseInRow = {
  key: string;
  building: Building;
  front: Front;
  measured: MeasuredFront;
};

/** How much of each wall is compared, beside the line between two houses. */
const REACH_METERS = 3.5;
/** The street level and the cornice differ too often to be compared. */
const BAND = { top: 0.15, bottom: 0.65 };
/**
 * Walls whose brightness differs by less than this are one tone. The light
 * alone gives up to 0.17 between two houses; a painted one differs by 0.2 or
 * more.
 */
const SAME_TONE = 0.18;
/** Houses of one row have one height. */
const SAME_HEIGHT_METERS = 1.2;
/** What two records must agree on for their houses to be of one row. */
const ALIKE = ['groundFloor', 'cornice', 'fireEscape'] as const;
const JOINED_METERS = 1.5;
const COARSE_PIXELS = 12;

/** The usual brightness of a wall, without its windows. */
const wallTone = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
};

/** Brightness left and right of a line across the front, in one photo. */
const tonesBeside = async (
  { identifier, height }: MeasuredFront,
  pose: FrontPose,
  at: number
) => {
  const width = Math.round(2 * REACH_METERS * COARSE_PIXELS);
  const rows = Math.round(height * (BAND.bottom - BAND.top) * COARSE_PIXELS);
  const { data } = flattenFront(
    await readGreyPhoto(identifier),
    pose,
    [
      at - REACH_METERS,
      height * BAND.top,
      at + REACH_METERS,
      height * BAND.bottom,
    ],
    width,
    rows
  );
  const values = [...data];
  const side = (isRight: boolean) =>
    values.filter((_, index) => index % width >= width / 2 === isRight);
  const [left, right] = [side(false), side(true)];
  // Black means that the photo ends here.
  const isCut = [left, right].some(
    (half) => half.filter((value) => value < 6).length > half.length * 0.2
  );
  return isCut ? null : { left: wallTone(left), right: wallTone(right) };
};

export const isSameTone = async (house: HouseInRow, next: HouseInRow) => {
  const seen = await Promise.all([
    tonesBeside(
      house.measured,
      settledPose(house.measured),
      house.measured.width
    ),
    tonesBeside(next.measured, settledPose(next.measured), 0),
  ]);
  const gaps = seen.flatMap((tones) =>
    tones ? [Math.log((tones.left + 5) / (tones.right + 5))] : []
  );
  return (
    gaps.length > 0 &&
    Math.abs(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length) < SAME_TONE
  );
};

/**
 * Finds the houses of one uniform row. Two records may call the same wall
 * brick and painted brick, but a photo that shows both houses shows whether
 * they have one tone. Such houses share the wall that most records give, and
 * the key that picks their colours.
 */
export const rowTones = async (houses: HouseInRow[]) => {
  const groups: HouseInRow[][] = [];
  const started = new Set<HouseInRow>();
  const nextOf = (house: HouseInRow) =>
    houses.find(
      (other) =>
        other !== house &&
        other.front.street === house.front.street &&
        distanceBetween(house.front.right, other.front.left) < JOINED_METERS &&
        Math.abs(other.measured.height - house.measured.height) <
          SAME_HEIGHT_METERS &&
        other.measured.layout.columns.length ===
          house.measured.layout.columns.length &&
        ALIKE.every(
          (part) =>
            other.building.record.reading.building[part].value ===
            house.building.record.reading.building[part].value
        )
    );
  const joined = new Map<HouseInRow, HouseInRow>();
  for (const house of houses) {
    const next = nextOf(house);
    if (next && (await isSameTone(house, next))) {
      joined.set(house, next);
      started.add(next);
    }
  }
  for (const house of houses.filter((each) => !started.has(each))) {
    const group = [house];
    for (
      let next = joined.get(house);
      next && !group.includes(next);
      next = joined.get(next)
    ) {
      group.push(next);
    }
    if (group.length > 1) groups.push(group);
  }
  return new Map(
    groups.flatMap((group) => {
      const wallOf = ({ building }: HouseInRow): WallReading => {
        const { wallMaterial, wallPainted, wallLightness } =
          building.record.reading.building;
        return { wallMaterial, wallPainted, wallLightness };
      };
      const nameOf = (house: HouseInRow) =>
        Object.values(wallOf(house))
          .map(({ value }) => value)
          .join();
      const votes = Object.groupBy(group, nameOf);
      const [leader] = Object.values(votes).toSorted(
        (a, b) => b!.length - a!.length
      )[0]!;
      return group.map(
        ({ key }) => [key, { key: leader!.key, wall: wallOf(leader!) }] as const
      );
    })
  );
};
