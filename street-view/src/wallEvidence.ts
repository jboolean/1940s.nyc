import type { WallView, MapFace } from './wallViews.ts';
import type { Signs, Wall } from './wallReading.ts';
import { areaOf } from './wallViews.ts';
import type { Photo } from './types.ts';

/**
 * Holds the matches of a photo against what else is known: the house numbers
 * read on its walls, and the lot board. A match that they speak against is
 * listed for a person to check. It is still used: a sign may hang on the house
 * next door, and a small figure is misread now and then.
 */

export type Doubt = { photo: string; wall?: number; why: string };

/** The house numbers from one end of a lot's address to the other. */
type Range = { block: number; lot: number; street: string; numbers: number[] };

const streetName = (street: string) =>
  street.toLowerCase().replace(/ (street|st\.?)$/, '');

export const addressRanges = (photos: Photo[]) => {
  const ranges = photos.flatMap(({ block, lot, street, ...photo }): Range[] => {
    const numbers = [photo.buildingNumberStart, photo.buildingNumberEnd]
      .map((value) => parseFloat(value ?? ''))
      .filter(Number.isFinite);
    return street && numbers.length > 0
      ? [{ block, lot, street: streetName(street), numbers }]
      : [];
  });
  // A lot that claims the numbers of other lots too has a wrong address.
  return ranges.filter(
    (range) =>
      !ranges.some(
        (other) =>
          other.street === range.street &&
          other.lot !== range.lot &&
          other.numbers.every(
            (n) =>
              n > Math.min(...range.numbers) && n < Math.max(...range.numbers)
          )
      )
  );
};

const rangesOf = (ranges: Range[], face: MapFace) => {
  const block = Number(face.key.split('-')[0]);
  return face.street
    ? ranges.filter(
        (range) =>
          range.street === streetName(face.street!) &&
          range.block === block &&
          face.building.lots.includes(range.lot)
      )
    : [];
};

/** How far a number is from the numbers of a face's own lots. */
export const numberGapIn =
  (ranges: Range[]) =>
  (face: MapFace, number: number): number | null => {
    const own = rangesOf(ranges, face);
    return own.length === 0
      ? null
      : Math.min(
          ...own.map(({ numbers }) =>
            Math.max(
              0,
              Math.floor(Math.min(...numbers)) - number,
              number - Math.max(...numbers)
            )
          )
        );
  };

/** A shop's sign may be a house off, or a figure of it misread. */
const NEAR = 2;

/** So far inside a wall the board's arrow has to point, in grid units. */
const CLEAR_OF_EDGE = 20;

/** Whether a face's address says that a number cannot be on it. */
const isElsewhere = (ranges: Range[], face: MapFace, number: number) =>
  (numberGapIn(ranges)(face, number) ?? 0) > NEAR;

export const doubtsOf = (
  photo: string,
  walls: Wall[],
  signs: Signs,
  views: Map<string, WallView>,
  faces: MapFace[],
  ranges: Range[],
  /** Where the arrow of the lot board points, across the photo. */
  board: number | null,
  /** The fronts of the photo's own lot. */
  own: MapFace[]
): Doubt[] => {
  const facesOf = (wall: number) =>
    faces.filter((face) => views.get(face.key)?.wall.id === wall);
  const doubts: Doubt[] = [];
  for (const [wall, { numbers }] of signs) {
    const matched = facesOf(wall);
    // One wall may hold several houses, each with its number.
    const wrong = numbers.find((n) =>
      matched.every((face) => isElsewhere(ranges, face, n))
    );
    if (matched.length > 0 && wrong !== undefined)
      doubts.push({
        photo,
        wall,
        why: `number ${wrong} is read on it, and it is matched to ${matched.map(({ key }) => key).join(' ')}`,
      });
  }
  if (board === null || own.length === 0) return doubts;
  // The largest front that the board stands before is the photo's own, or
  // stands beside it.
  const [behind] = walls
    .filter(
      ({ kind, outline }) =>
        kind === 'front' &&
        outline.some(([x]) => x < board - CLEAR_OF_EDGE) &&
        outline.some(([x]) => x > board + CLEAR_OF_EDGE)
    )
    .toSorted((a, b) => areaOf(b.outline) - areaOf(a.outline));
  const matched = behind ? facesOf(behind.id) : [];
  if (matched.length > 0 && !matched.some((face) => own.includes(face)))
    doubts.push({
      photo,
      wall: behind!.id,
      why: `the lot board stands before it, and it is matched to ${matched.map(({ key }) => key).join(' ')}, not to the photo's lot`,
    });
  return doubts;
};
