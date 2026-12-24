import {
  readObjectTypes,
  readPlacements,
  writePlacements,
} from './objectRecords.ts';
import type { ItemType } from './photoThings.ts';
import { blockFromArgs } from './block.ts';

/**
 * Writes down where an object goes, so that no later build changes it:
 *   place-object.ts 621 add tree 40.7343 -74.0065 "bare, iron guard" "why"
 *   place-object.ts 621 move tree-nynyma_..._0042-03 40.7343 -74.0065 "why"
 *   place-object.ts 621 leave-out tree-nynyma_..._0042-03 "why"
 */
const block = blockFromArgs();
const [, action, ...rest] = process.argv.slice(2);
const decidedBy = process.env.DECIDED_BY === 'owner' ? 'owner' : 'agent';
const records = await readPlacements(block);

const asPlace = (lat?: string, lng?: string) => {
  const place = { lat: Number(lat), lng: Number(lng) };
  if (Math.abs(place.lat - 40.75) > 0.25 || Math.abs(place.lng + 73.95) > 0.35)
    throw new Error('Give the latitude, then the longitude, in New York');
  return place;
};
const find = (id?: string) => {
  const record = records.find((other) => other.id === id);
  if (!record) throw new Error(`Block ${block} has no placement ${id}`);
  return record;
};

if (action === 'add') {
  const [type, lat, lng, what = type, why = null] = rest;
  if (!(await readObjectTypes()).some((known) => known.type === type))
    throw new Error(`${type} is not in data/object-types.json`);
  const place = asPlace(lat, lng);
  records.push({
    id: `${type}-${block}-${place.lat}-${place.lng}`,
    type: type as ItemType,
    what: what!,
    ...place,
    street: null,
    side: null,
    basis: 'assumed',
    decidedBy,
    decision: 'place',
    why,
  });
} else if (action === 'move') {
  const [id, lat, lng, why = null] = rest;
  Object.assign(find(id), {
    ...asPlace(lat, lng),
    decidedBy,
    decision: 'place',
    why,
  });
} else if (action === 'leave-out') {
  const [id, why = null] = rest;
  Object.assign(find(id), { decidedBy, decision: 'leave-out', why });
} else throw new Error('Pass add, move or leave-out after the block number');

await writePlacements(block, records);
