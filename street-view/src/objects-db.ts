import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  readObjectTypes,
  readPlacements,
  readSightings,
} from './objectRecords.ts';
import { blockDir, objectsDbFile } from './paths.ts';

/**
 * Joins the records of all blocks in one database for searching, and prints
 * what is wanted most. Pass a query to run it instead.
 */
await rm(objectsDbFile, { force: true });
const db = new DatabaseSync(objectsDbFile);

const fill = (table: string, rows: Record<string, unknown>[]) => {
  const names = Object.keys(rows[0] ?? {});
  if (!names.length) return;
  db.exec(`CREATE TABLE ${table} (${names.map((name) => `"${name}"`).join()})`);
  const insert = db.prepare(
    `INSERT INTO ${table} VALUES (${names.map(() => '?').join()})`
  );
  db.exec('BEGIN');
  for (const row of rows)
    insert.run(
      ...names.map((name) => {
        const value = row[name] ?? null;
        return typeof value === 'number' || value === null
          ? value
          : typeof value === 'string'
            ? value
            : JSON.stringify(value);
      })
    );
  db.exec('COMMIT');
};

const blocks = (await readdir(path.dirname(blockDir(0))))
  .filter((name) => /^block-\d+$/.test(name))
  .map((name) => Number(name.slice(6)));
const ofAll = async <T>(read: (block: number) => Promise<T[]>) =>
  (await Promise.all(blocks.map(read))).flat();

fill('types', await readObjectTypes());
fill('sightings', await ofAll(readSightings));
fill(
  'placements',
  await ofAll(async (block) =>
    (await readPlacements(block)).map((record) => ({ block, ...record }))
  )
);

const WANTED = `
  SELECT t.type, t.state,
    (SELECT count(*) FROM sightings s WHERE s.type = t.type) AS seen,
    (SELECT count(DISTINCT identifier) FROM sightings s
      WHERE s.type = t.type) AS photos,
    (SELECT count(*) FROM placements p WHERE p.type = t.type
      AND p.basis = 'photo' AND p.decision = 'place') AS placed,
    (SELECT count(*) FROM sightings s WHERE s.type = t.type
      AND s.outcome = 'waiting') AS waiting
  FROM types t ORDER BY t."order" IS NULL, t."order"`;
console.table(db.prepare(process.argv[2] ?? WANTED).all());
