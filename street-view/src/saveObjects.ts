import type { Position } from 'geojson';
import {
  readObjectTypes,
  readPlacements,
  readSightings,
  writePlacements,
  writeSightings,
  type PlacementRecord,
  type SightingRecord,
} from './objectRecords.ts';
import type { ItemType } from './photoThings.ts';
import { dot, type PlanPoint } from './planMath.ts';
import type { SceneItem, SceneStreet } from './scene.ts';
import { placementId, type Sighting } from './streetItems.ts';
import { streetAxes } from './streetPlan.ts';

/** The street line that a place belongs to: the one it lies closest to. */
const streetAt = ([x, z]: PlanPoint, streets: SceneStreet[]) =>
  streets
    .flatMap((street) => {
      const { along, length } = streetAxes(street);
      const from: PlanPoint = [x - street.left[0], z - street.left[1]];
      const [across, out] = [dot(from, along), dot(from, street.normal)];
      const isBeside =
        across > -8 &&
        across < length + 8 &&
        out > -3 &&
        out < street.width + 3;
      return isBeside ? [{ street, along, out }] : [];
    })
    .toSorted((a, b) => a.out - b.out)[0];

/** Places that a person or an agent chose. Building again never moves them. */
export const savedDecisions = async (
  block: number,
  project: (point: Position) => PlanPoint,
  streets: SceneStreet[]
) => {
  const records = (await readPlacements(block)).filter(
    ({ decidedBy }) => decidedBy !== 'code'
  );
  const at = ({ lng, lat }: PlacementRecord) => project([lng, lat]);
  return {
    records,
    placed: records
      .filter(({ decision }) => decision === 'place')
      .map((record): SceneItem => {
        const spot = at(record);
        return {
          id: record.id,
          type: record.type,
          what: record.what,
          at: spot,
          along: streetAt(spot, streets)?.along ?? [1, 0],
          side: record.side,
          lots: [],
        };
      }),
    leftOut: records
      .filter(({ decision }) => decision === 'leave-out')
      .map((record): { id: string; type: ItemType; at: PlanPoint } => ({
        id: record.id,
        type: record.type,
        at: at(record),
      })),
  };
};

const round = (value: number) => Math.round(value * 1e7) / 1e7;

/**
 * Writes down every sighting and every place, then gives the items that the
 * viewer can draw. The rest waits in the records for a model.
 */
export const saveObjects = async ({
  block,
  blocks,
  toMap,
  sightings,
  seen,
  items,
  kept,
  streets,
}: {
  block: number;
  /** Blocks whose photos were used: this one and those across a street. */
  blocks: number[];
  toMap: (at: PlanPoint) => { lng: number; lat: number };
  sightings: Sighting[];
  seen: Map<SceneItem, Sighting[]>;
  items: SceneItem[];
  kept: PlacementRecord[];
  streets: SceneStreet[];
}) => {
  const known = new Map(kept.map((record) => [record.id, record]));
  const placements = items.map((item): PlacementRecord => {
    const [first] = seen.get(item) ?? [];
    item.id ??= first
      ? placementId(item.type, first.id)
      : `${item.type}-${block}-${item.at.map((metres) => Math.round(metres * 10)).join('-')}`;
    return (
      known.get(item.id) ?? {
        id: item.id,
        type: item.type,
        what: item.what,
        ...(Object.fromEntries(
          Object.entries(toMap(item.at)).map(([key, value]) => [
            key,
            round(value),
          ])
        ) as { lng: number; lat: number }),
        street: streetAt(item.at, streets)?.street.name ?? null,
        side: item.side,
        basis: first ? 'photo' : 'assumed',
        decidedBy: 'code',
        decision: 'place',
        why: null,
      }
    );
  });
  for (const [item, group] of seen) {
    const isKept = items.includes(item);
    for (const sighting of group) {
      sighting.placement = isKept ? item.id! : null;
      if (!isKept) {
        sighting.outcome = 'waiting';
        sighting.reason = 'in a wall or a road, with no room beside it';
      }
    }
  }
  const leftOut = kept.filter(({ decision }) => decision === 'leave-out');
  const unused = kept.filter(
    ({ id, decision }) =>
      decision === 'place' && !placements.some((record) => record.id === id)
  );
  for (const { id } of unused)
    console.warn(
      `CHECK ${id} was decided by hand, but stands in a wall or road`
    );
  await writePlacements(block, [...placements, ...leftOut, ...unused]);
  for (const from of new Set(blocks)) {
    const now = sightings.filter((sighting) => sighting.block === from);
    // A block seen across the street is written by its own build, if it has one.
    if (from !== block && (await readPlacements(from)).length) continue;
    const before = await readSightings(from);
    const gone = before.filter(({ id }) => !now.some((next) => next.id === id));
    if (gone.length) console.warn(`${gone.length} sightings were read again`);
    await writeSightings(
      from,
      now.map((sighting) => {
        const record: Partial<Sighting> = { ...sighting };
        delete record.spot;
        return record as SightingRecord;
      })
    );
  }
  const states = new Map(
    (await readObjectTypes()).map(({ type, state }) => [type, state])
  );
  return items.filter(
    (item) =>
      (!seen.has(item) && !known.has(item.id!)) ||
      states.get(item.type) !== 'missing'
  );
};
