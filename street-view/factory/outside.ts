/**
 * Asks somebody from outside whether the design is right: node factory/outside.ts
 * First it gets only the wish and raw photos, and designs its own way. Only then
 * does it see ours. The answer goes to factory/outside/<last round>.json.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { STORE_DIR } from '../src/paths.ts';
import { resizePhoto } from '../src/photoStore.ts';
import { jsonIn } from './inspector.ts';

const HERE = import.meta.dirname;
const FACTORY = path.join(STORE_DIR, 'factory');
const OUT = path.join(HERE, 'outside');
const read = (file: string) => readFile(path.join(HERE, file), 'utf8');

const WISH = `The owner runs a website with the tax photos New York took of every building around 1940: black and white, about one per lot, taken from across the street, often at an angle, with cars, people and a sign board in front. The owner wants to walk through New York as it was in January 1940, first all of Manhattan (about 70,000 lots with a photo), later the city.

What the owner has said:
- "More Google Street View than Mario Kart": it should feel like the real place. Plausible is enough where nothing is known.
- Each building should be recognizably the one in its photo. One photo can show two sides of a building or several buildings, and a building can be in several photos.
- It must be made by a process that repeats without a person, that scores itself and gets better, and that one person can pay for.
- It runs in a web browser.

Known for every lot: the photo's id and address, today's city records (outline of buildings, floors, year built, lot lines), scanned maps of the time, elevations. No street photos of today may be taken in bulk from Google. Nothing may be bought without asking. AI models can be hired by the token, and image models and rented graphics cards exist too, at a price.`;

const Designs = z.object({
  designs: z.array(
    z.object({
      name: z.string(),
      how: z.string(),
      visitorSees: z.string(),
      dollarsForManhattan: z.string(),
      weakPoint: z.string(),
    })
  ),
  first: z.string(),
});
const Verdict = z.object({
  rightAsItIs: z.array(z.string()),
  assumptions: z.array(
    z.object({
      assumption: z.string(),
      kind: z.enum(['fact', 'owner', 'habit']),
      evidence: z.string(),
      ifWrong: z.string(),
    })
  ),
  proposals: z.array(
    z.object({
      name: z.string(),
      instead: z.string(),
      why: z.string(),
      test: z.string(),
      wrongIf: z.string(),
      testDollars: z.number(),
    })
  ),
  questionsForOwner: z.array(z.string()),
});

const rounds = (await readdir(path.join(HERE, 'rounds')))
  .map((file) => Number(file.match(/^r(\d+)\.json$/)?.[1]))
  .filter(Boolean)
  .sort((a, b) => b - a);
const done = rounds.filter((n) =>
  existsSync(path.join(FACTORY, `rounds/r${n}.jpg`))
);
const name = `r${done[0]}`;

const ask = async (job: string, task: string, images: string[]) => {
  await writeFile(
    path.join(FACTORY, 'jobs', `${job}.json`),
    JSON.stringify({ task, images })
  );
  const { status } = spawnSync(
    'node',
    [
      path.join(HERE, 'hire.ts'),
      ...['outsider', job, '--cap', '1.5'],
      ...['--model', 'opus', '--effort', 'high'],
    ],
    {
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, FACTORY_BATCH: job, FACTORY_BUDGET: '1.6' },
    }
  );
  if (status !== 0) throw new Error(`${job} failed`);
  return jsonIn(
    await readFile(path.join(FACTORY, 'done', `outsider-${job}.txt`), 'utf8')
  );
};

type Round = { buildings: { photos: string[] }[] };
const photos: string[] = [];
for (const n of done.slice(0, 2)) {
  const round = JSON.parse(await read(`rounds/r${n}.json`)) as Round;
  for (const building of round.buildings)
    photos.push(await resizePhoto(building.photos[0]!, 1000));
}

const cold = Designs.parse(
  await ask(
    `${name}-outside-cold`,
    `${WISH}\n\nThe pictures are ${photos.length} of the photos. Nothing has been built, as far as you are concerned. Give three designs that differ in kind, not in detail, and say which you would try first and why. JSON: {"designs":[{"name":"","how":"the steps","visitorSees":"","dollarsForManhattan":"with the sum","weakPoint":""}],"first":""}`,
    photos
  )
);
const files = [
  'README.md',
  'SCORES.md',
  'goal.json',
  'champion/plan.json',
  'champion/foreman.md',
  'champion/surveyor.md',
  'champion/builder.md',
  'roles/inspector.md',
  '../process/decisions.md',
  '../process/lessons.md',
];
const inside = await Promise.all(
  files.map(async (file) => `=== ${file} ===\n${await read(file)}`)
);
const verdict = Verdict.parse(
  await ask(
    `${name}-outside`,
    `${WISH}\n\nBefore you saw what exists, you designed this: ${JSON.stringify(cold)}\n\nNow this is what exists, and what it achieved:\n\n${inside.join('\n\n')}\n\nThe pictures are the last rounds: photo and model of each building, twice.\n\nList the assumptions the design rests on, those nobody wrote down first of all, with the evidence for each, or that there is none. Then at most three proposals to do it differently, the one that could gain most first, each with a test. Do not hold on to your own design if theirs is better. JSON: {"rightAsItIs":[""],"assumptions":[{"assumption":"","kind":"fact|owner|habit","evidence":"","ifWrong":""}],"proposals":[{"name":"","instead":"what is done instead of what","why":"","test":"","wrongIf":"the result that would prove it wrong","testDollars":0}],"questionsForOwner":[""]}`,
    done.slice(0, 3).map((n) => path.join(FACTORY, `rounds/r${n}.jpg`))
  )
);
await mkdir(OUT, { recursive: true });
await writeFile(
  path.join(OUT, `${name}.json`),
  `${JSON.stringify({ cold, ...verdict }, null, 2)}\n`
);
console.log(path.join(OUT, `${name}.json`));
