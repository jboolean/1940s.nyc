import { mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { blockFromArgs, writeJson } from './block.ts';
import { blockDir, photosFile } from './paths.ts';

/**
 * Step 1 from a SQLite copy of the production database, where the real one
 * is out of reach. src/1-export-photos.sh runs this if STREET_VIEW_DB is set.
 */
const block = blockFromArgs();
const lots = (process.argv[3] ?? '').split(',').filter(Boolean).map(Number);
const db = new DatabaseSync(process.env.STREET_VIEW_DB!, { readOnly: true });

const photos = db
  .prepare(
    `SELECT
      p.identifier, p.block, p.lot, p.address,
      p.bldg_number_start AS buildingNumberStart,
      p.bldg_number_end AS buildingNumberEnd,
      -- The Bowery has no "Street" in its name.
      CASE p.street_name WHEN 'Bowery Street' THEN 'Bowery' ELSE p.street_name END AS street,
      g.lng, g.lat, g.method AS locationMethod
    FROM photos p LEFT JOIN effective_geocodes g USING (identifier)
    WHERE p.borough = 'Manhattan' AND p.collection = '1940'
      AND p.block = ? AND NOT p.is_outtake
    ORDER BY p.lot, p.identifier`
  )
  .all(block)
  .filter(
    ({ lot, identifier }) =>
      lots.length === 0 ||
      (lots.includes(Number(lot)) && !/[a-z]$/.test(String(identifier)))
  );
if (photos.length === 0) throw new Error(`No photos for block ${block}`);
await mkdir(blockDir(block), { recursive: true });
await writeJson(photosFile(block), photos);
console.log(`${photos.length} photos`);
