import { existsSync } from 'node:fs';
import { readJson } from './block.ts';
import { streetSignsFile } from './paths.ts';
import { dot, type PlanPoint } from './planMath.ts';
import type { SceneItem, SceneStreet, StreetSign } from './scene.ts';
import { facesRiver, roadAt, streetAxes } from './streetPlan.ts';

/**
 * What the photos of a block show of its street signs, written down by whoever
 * read them: data/block-N/street-signs.json.
 */
export type SignRecord = {
  /** What carries the names at a corner without a lamp close by. */
  stand: 'lamp' | 'post';
  why: string;
  /** Corners where a photo shows the sign, as "street | crossing street". */
  seen?: string[];
  oneWay: { street: string; toward: keyof typeof COMPASS; why: string }[];
};

/** A block nobody looked at yet gets the city's usual sign, on a lamp. */
export const readSignRecord = async (block: number): Promise<SignRecord> => {
  if (existsSync(streetSignsFile(block)))
    return readJson<SignRecord>(streetSignsFile(block));
  console.warn(`CHECK block ${block} has no street-signs.json`);
  return { stand: 'lamp', why: 'not looked at yet', oneWay: [] };
};

/** On the plan x runs east and z south. */
const COMPASS = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
} satisfies Record<string, PlanPoint>;

/** A lamp or post stands this far inside both curbs. */
export const CORNER_IN = 0.9;
/** A lamp this near a corner carries the street names itself. */
const SIGNS_ON_LAMP = 7;
/** A post keeps this far from a hydrant or another thing. */
const ROOM = 0.8;
/** Corners of the block this close belong to one crossing. */
const CROSSING = 32;

const apart = (a: PlanPoint, b: PlanPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

export type BlockCorner = {
  street: SceneStreet;
  other: SceneStreet;
  /** Inside both curbs, on the block's own corner. */
  spot: PlanPoint;
  /** The corner across both streets. */
  across: PlanPoint;
};

/** The corners of the block. `street` starts where `other` ends. */
export const blockCorners = (streets: SceneStreet[]): BlockCorner[] =>
  streets.flatMap((street) => {
    const other = streets.find((next) => apart(next.right, street.left) < 2.5);
    if (!other) return [];
    const { at } = streetAxes(street);
    return [
      {
        street,
        other,
        spot: at(CORNER_IN - other.sidewalk, street.sidewalk - CORNER_IN),
        across: at(
          other.sidewalk - other.width - CORNER_IN,
          street.width - street.sidewalk + CORNER_IN
        ),
      },
    ];
  });

/** The sides of a street do not quite line up, so a spot may be in a road. */
export const ontoSidewalk = (
  { spot, across }: BlockCorner,
  streets: SceneStreet[]
): PlanPoint => {
  const far = apart(spot, across);
  const steps = Array.from({ length: 13 }, (_, step) => step * 0.5);
  return (
    steps
      .map((more): PlanPoint => {
        const share = (far + more) / far;
        return [
          spot[0] + (across[0] - spot[0]) * share,
          spot[1] + (across[1] - spot[1]) * share,
        ];
      })
      .find((at) => !roadAt(at, streets)) ?? across
  );
};

/** The names at a corner, and the way traffic went where a photo shows it. */
const signsOf = (
  { street, other }: BlockCorner,
  { oneWay }: SignRecord,
  side: 'near' | 'far'
): StreetSign[] => {
  const turned = (way: PlanPoint, by: number): PlanPoint => [
    way[0] * by,
    way[1] * by,
  ];
  return [street, other].map((one, index) => {
    const { along } = streetAxes(one);
    const known = oneWay.find(({ street: name }) => name === one.name);
    return {
      name: one.name,
      crossing: (index === 0 ? other : street).name,
      // `street` starts at this corner and `other` ends here.
      out: turned(along, (index === 0 ? 1 : -1) * (side === 'near' ? 1 : -1)),
      toward: known
        ? turned(along, Math.sign(dot(along, COMPASS[known.toward])))
        : null,
    };
  });
};

/**
 * Puts the names up as the city did: at two corners of each crossing, which
 * lie diagonally across from each other. One is a corner of the block, by
 * preference where a photo shows a sign or a lamp stands.
 */
export const addStreetSigns = (
  items: SceneItem[],
  streets: SceneStreet[],
  record: SignRecord
) => {
  const lampBy = (spot: PlanPoint) =>
    items
      .filter(({ type, signs }) => type === 'lamp' && !signs)
      .map((item) => ({ item, far: apart(item.at, spot) }))
      .filter(({ far }) => far < SIGNS_ON_LAMP)
      .toSorted((a, b) => a.far - b.far)[0];
  const worth = ({ street, other, spot }: BlockCorner) =>
    record.seen?.includes(`${street.name} | ${other.name}`)
      ? 2
      : lampBy(spot)
        ? 1
        : 0;
  const done: BlockCorner[] = [];
  const best = blockCorners(streets).toSorted((a, b) => worth(b) - worth(a));
  for (const corner of best) {
    const names = [corner.street.name, corner.other.name].toSorted().join();
    const isDone = done.some(
      (one) =>
        [one.street.name, one.other.name].toSorted().join() === names &&
        apart(one.spot, corner.spot) < CROSSING
    );
    if (isDone) continue;
    done.push(corner);
    const what = `corner: ${corner.street.name} | ${corner.other.name}`;
    // Across from the piers there is no second corner.
    const isAtRiver = facesRiver(corner.street) || facesRiver(corner.other);
    for (const [at, side] of [
      [corner.spot, 'near'],
      [ontoSidewalk(corner, streets), 'far'],
    ] as const) {
      if (side === 'far' && isAtRiver) continue;
      const signs = signsOf(corner, record, side);
      const lamp = lampBy(at)?.item;
      if (lamp) Object.assign(lamp, { what, signs });
      else {
        const { along } = streetAxes(corner.street);
        const way = side === 'near' ? 1 : -1;
        const beside = [0, 1, 1.5, 2]
          .map((far): PlanPoint => [
            at[0] + along[0] * far * way,
            at[1] + along[1] * far * way,
          ])
          .find((spot) => items.every((item) => apart(item.at, spot) > ROOM));
        items.push({
          type: record.stand === 'lamp' ? 'lamp' : 'street-sign',
          what,
          at: beside ?? at,
          along,
          side,
          lots: [],
          signs,
        });
      }
    }
  }
};
