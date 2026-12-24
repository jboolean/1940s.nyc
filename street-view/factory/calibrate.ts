/**
 * Lets the inspector grade the buildings that the owner graded, without
 * telling it the owner's grades, and shows how far apart they are.
 * Usage: node factory/calibrate.ts <name of this try>
 * Run it after any change of roles/inspector.md, which only the owner allows.
 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { readJson, writeJson } from '../src/block.ts';
import { STORE_DIR } from '../src/paths.ts';
import { inspectorPictures, readGrades } from './inspector.ts';

const attempt = process.argv[2];
if (!attempt) throw new Error('Pass a name for this try');
const HERE = import.meta.dirname;
const FACTORY = path.join(STORE_DIR, 'factory');
const graded = await readJson<
  { name: string; address: string; grade: number; remark: string }[]
>(path.join(HERE, 'owner-grades.json'));

const AT_ONCE = 2;
const rows: { name: string; owner: number; inspector: number }[] = [];
const grade = async ({
  name,
  address,
  grade: owner,
}: (typeof graded)[number]) => {
  const job = `calibrate-${attempt}-${name}`;
  const answer = path.join(FACTORY, 'done', `inspector-${job}.txt`);
  if (!existsSync(answer)) {
    const images = await inspectorPictures(name);
    await writeJson(path.join(FACTORY, 'jobs', `${job}.json`), {
      task: `${address}. Model 1: pictures 1 to ${images.length}.`,
      images,
    });
    await promisify(execFile)(
      'node',
      ['factory/hire.ts', 'inspector', job, '--cap', '0.15'],
      {
        cwd: path.dirname(HERE),
        env: {
          ...process.env,
          FACTORY_BATCH: `calibrate-${attempt}`,
          FACTORY_BUDGET: '1.6',
        },
      }
    );
  }
  const [found] = readGrades(await readFile(answer, 'utf8'));
  rows.push({ name, owner, inspector: found!.grade });
  console.log(
    `${name}: owner ${owner}, inspector ${found!.grade}: ${found!.first}`
  );
};
const waiting = [...graded];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let one = waiting.shift(); one; one = waiting.shift())
      await grade(one);
  })
);
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
/** 1 if both put the buildings in the same order, 0 if there is no relation. */
const agreement = (() => {
  const [a, b] = [
    mean(rows.map((r) => r.owner)),
    mean(rows.map((r) => r.inspector)),
  ];
  const sum = (f: (r: (typeof rows)[number]) => number) =>
    rows.reduce((s, r) => s + f(r), 0);
  return (
    sum((r) => (r.owner - a) * (r.inspector - b)) /
    Math.sqrt(
      sum((r) => (r.owner - a) ** 2) * sum((r) => (r.inspector - b) ** 2)
    )
  );
})();
console.log(
  `Apart by ${mean(rows.map((r) => Math.abs(r.owner - r.inspector))).toFixed(1)} on average; inspector higher by ${mean(rows.map((r) => r.inspector - r.owner)).toFixed(1)}; agreement ${agreement.toFixed(2)}`
);
