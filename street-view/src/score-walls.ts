import path from 'node:path';
import { blockFromArgs, readJson } from './block.ts';
import type { WallsRecord } from './faceViews.ts';
import { wallsFile } from './paths.ts';
import type { Doubt } from './wallEvidence.ts';

/**
 * Scores the matches of step 8b against what is known: the walls that a person
 * checked in the photos, or the matches of a block that came out well. Pass a
 * block, and a walls.json if not the block's own.
 */
type Matched = Record<string, Record<string, string[]>>;
const truth = await readJson<{
  checked: Record<string, Matched>;
  leftOut: Record<string, string[]>;
  kept: Record<string, Matched>;
}>(path.join(import.meta.dirname, '..', 'data', 'matched-walls.json'));

const block = blockFromArgs();
const { faces, doubts = [] } = await readJson<
  WallsRecord & { doubts?: Doubt[] }
>(process.argv[3] ?? wallsFile(block));

const found: Matched = {};
for (const { key, views } of faces)
  for (const { identifier, wall } of views)
    ((found[identifier] ??= {})[wall] ??= []).push(
      key.replace(`${block}-`, '')
    );
const listed = new Set(
  doubts.map(({ photo, wall }) => `${photo} ${wall ?? '*'}`)
);
const isListed = (photo: string, wall: string) =>
  listed.has(`${photo} ${wall}`) || listed.has(`${photo} *`);

// What a person checked goes before what was kept.
const expected: Matched = structuredClone(truth.kept[block] ?? {});
for (const [photo, walls] of Object.entries(truth.checked[block] ?? {}))
  Object.assign((expected[photo] ??= {}), walls);
if (!Object.keys(expected).length)
  throw new Error(`Nothing is known about block ${block}`);
const counts = { right: 0, listed: 0, silent: 0, part: 0 };
const wrong: string[] = [];
for (const [photo, walls] of Object.entries(expected))
  for (const [wall, keys] of Object.entries(walls)) {
    const got = (found[photo]?.[wall] ?? []).toSorted();
    if (got.join() === keys.toSorted().join()) {
      counts.right += 1;
      continue;
    }
    // Of several houses in one wall, the far and narrow ones may be left out.
    if (got.length > 0 && got.every((key) => keys.includes(key))) {
      counts.right += 1;
      counts.part += 1;
      continue;
    }
    const isKnownBad = isListed(photo, wall);
    counts[isKnownBad ? 'listed' : 'silent'] += 1;
    wrong.push(
      `${photo.slice(-5)} wall ${wall}: ${got.join(' ') || 'none'}, not ${keys.join(' ') || 'none'}${isKnownBad ? ' (listed)' : ''}`
    );
  }
for (const line of wrong) console.log(line);
console.log(
  `${counts.right} of ${counts.right + counts.listed + counts.silent} walls right (${counts.part} of them with fewer houses), ${counts.listed} wrong and listed, ${counts.silent} wrong and silent`
);

const gone = (truth.leftOut[block] ?? []).map(
  (photo) =>
    `${photo.slice(-5)}: ${Object.keys(found[photo] ?? {}).length} walls used`
);
if (gone.length) console.log(`Should be left out: ${gone.join(', ')}`);
// Matches that nobody has judged, to look at by eye.
if (truth.kept[block]) {
  const added = Object.entries(found).flatMap(([photo, walls]) =>
    Object.keys(walls)
      .filter((wall) => !expected[photo]?.[wall])
      .map(
        (wall) => `${photo.slice(-5)} wall ${wall}: ${walls[wall]!.join(' ')}`
      )
  );
  console.log(`${added.length} new matches`);
  for (const line of added) console.log(line);
}
