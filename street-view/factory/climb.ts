/**
 * The factory improves itself, round by round. In each round two versions of
 * its way of working build the same street face, drawn at random from the
 * blocks it has never seen: champion/ and challenger/, which differ in one
 * thing. An inspector who does not know which is which scores both. The better
 * one becomes the champion, and the teacher designs the next challenger.
 *
 * Usage: node factory/climb.ts [--rounds 1] [--money 6]
 * It takes no block, street or house: those are test pieces. A round that was
 * stopped goes on where it was.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  appendFile,
  cp,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { z } from 'zod';
import { readJson, writeJson } from '../src/block.ts';
import { STORE_DIR } from '../src/paths.ts';
import { downloadPhoto } from '../src/photoStore.ts';
import { checkerJob, readCheck } from './checker.ts';
import {
  Fault,
  inspectorPictures,
  jsonIn,
  picturesOf,
  readGrades,
  VIEWS,
} from './inspector.ts';

const { values } = parseArgs({
  options: {
    rounds: { type: 'string', default: '1' },
    /** The most one round may cost, in dollars. */
    money: { type: 'string', default: '8' },
  },
});

const HERE = import.meta.dirname;
const ROOT = path.dirname(HERE);
const FACTORY = path.join(STORE_DIR, 'factory');
const ROUNDS = path.join(HERE, 'rounds');
const LIBRARY = path.join(HERE, 'library.json');
const CHANGE = path.join(HERE, 'challenger', 'change.json');
/** Changes waiting for their contest, by name: only the files they change. */
const QUEUE = path.join(HERE, 'queue');
const FACE = 4;
const FEWEST = 3;
/** For the inspector, the teacher and the librarian; the rest is for building. */
const FOR_LEARNING = 2;
/** The teacher is told a tenth. */
const MOST_GROWTH = 1.25;
const VERSIONS = ['champion', 'challenger'] as const;
type Version = (typeof VERSIONS)[number];

const Hand = z.object({
  model: z.enum(['haiku', 'sonnet', 'opus']),
  effort: z.enum(['low', 'medium', 'high']),
});
type Hand = z.infer<typeof Hand>;
const Plan = z.strictObject({
  together: z.number().int().min(1).max(6),
  /** Stretch the photo's greys to what the front itself uses. */
  levels: z.boolean(),
  /** Build a side wall too, where the photo shows one. */
  sides: z.boolean().default(false),
  foreman: Hand,
  surveyor: Hand,
  builder: Hand,
  scratch: Hand,
});
const Change = z.object({
  why: z.string(),
  expect: z.string(),
  by: z.string(),
  /** What the test needs: the end of a row, where its corner stands. */
  draw: z.enum(['corner']).optional(),
});
type Change = z.infer<typeof Change>;
type Result = {
  /** The inspector's 0 to 100; null if there was nothing to build. */
  quality: number | null;
  /** What a passer-by notices first; missing until it is inspected. */
  first?: string;
  scratch?: boolean;
  faults: z.infer<typeof Fault>[];
};
type Building = {
  lot: number;
  address: string;
  record: string;
  photos: string[];
};
type Score = { quality: number; dollars: number; score: number };
type Round = {
  round: string;
  block: number;
  street: string;
  change: Change;
  buildings: Building[];
  results: Record<Version, Record<string, Result>>;
  scores?: Record<Version, Score>;
  /** 'again': too close, so the same two meet on another street face. 'void': a program failed, so it says nothing. */
  outcome?: Version | 'again' | 'void';
  /** Why a round is void, if not for a program. */
  note?: string;
  /** The teacher's verdict on each hand the buildings went through. */
  causes?: Record<string, string>;
  /** What the teacher would do if nothing were fixed; the lead builds the good ones. */
  beyond?: string[];
  isDone?: boolean;
};
type Order = {
  name: string;
  building: boolean;
  example: string | null;
  width: number;
  floors: number;
  what: string;
  /** Which side wall the photo shows, for plans that build it. */
  side?: 'left' | 'right' | null;
};

const goal = await readJson<{
  pointsPerDollar: number;
  /** By how much a house differs from its twin, built twice in the same way. */
  luckPerHouse: number;
  /** After so many street faces the higher score wins, however close. */
  streets: number;
  libraryFrom: number;
}>(path.join(HERE, 'goal.json'));

/** The money, or the plan's hours, are gone: stop, and go on another time. */
class Stop extends Error {}
/** An agent's own fault: it costs its version points. All else stops the round. */
class Poor extends Error {}

const run = (
  command: string,
  args: string[],
  env: Record<string, string> = {}
) =>
  new Promise<{ code: number; out: string }>((resolve) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env: {
        ...process.env,
        STREET_VIEW_VIEWS: VIEWS,
        NODE_NO_WARNINGS: '1',
        ...env,
      },
    });
    let out = '';
    child.stdout.on('data', (part) => (out += part));
    child.stderr.on('data', (part) => (out += part));
    child.on('close', (code) => resolve({ code: code ?? 1, out }));
  });
const must = async (command: string, args: string[]) => {
  const { code, out } = await run(command, args);
  if (code !== 0) throw new Error(out.trim().slice(-300));
};

type Paid = { batch: string; role: string; dollars: number };
const paid = async (batch: string) =>
  (await readFile(path.join(FACTORY, 'ledger.jsonl'), 'utf8').catch(() => ''))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Paid)
    .filter((entry) => entry.batch === batch)
    .reduce((sum, { dollars }) => sum + dollars, 0);

const jobFile = (job: string) => path.join(FACTORY, 'jobs', `${job}.json`);

/**
 * Starts one agent and gives its answer. An answer once paid for is reused, as
 * long as the job is still the same.
 */
const hire = async (
  role: string,
  job: string,
  {
    batch,
    budget,
    cap,
    hand,
    roles,
  }: {
    batch: string;
    budget: number;
    cap: number;
    hand: Hand;
    roles: string;
  }
) => {
  const file = path.join(FACTORY, 'done', `${role}-${job}.txt`);
  const answer = () => readFile(file, 'utf8').catch(() => '');
  const asked = file.replace(/txt$/, 'job.json');
  const text = await readFile(jobFile(job), 'utf8');
  const before = await readFile(asked, 'utf8').catch(() => '');
  if (before === text && (await answer())) return answer();
  const left = budget - (await paid(batch));
  if (left < 0.05) throw new Stop(`${batch} has used its ${budget} dollars`);
  const { code, out } = await run(
    'node',
    [
      'factory/hire.ts',
      role,
      job,
      '--cap',
      Math.min(cap, left).toFixed(2),
      '--model',
      hand.model,
      '--effort',
      hand.effort,
      '--roles',
      roles,
    ],
    { FACTORY_BATCH: batch, FACTORY_BUDGET: String(budget + 0.01) }
  );
  if (/usage limit/i.test(out)) throw new Stop(out.match(/usage limit.*/)![0]);
  if (code !== 0) throw new Error(out.trim().slice(-300));
  console.log(out.split('\n')[0]);
  await writeFile(asked, text);
  return answer();
};

/** Hires for an answer in JSON, and asks once more if it cannot be read. */
const ask = async <T>(
  read: (answer: string) => T,
  role: string,
  job: string,
  terms: Parameters<typeof hire>[2]
): Promise<T> => {
  const first = await hire(role, job, terms);
  try {
    return read(first);
  } catch {
    const again = `${job}-again`;
    await writeJson(jobFile(again), await readJson<object>(jobFile(job)));
    const second = await hire(role, again, terms);
    try {
      return read(second);
    } catch (error) {
      throw new Poor(`${role}: ${(error as Error).message}`);
    }
  }
};
/** What the city records about a lot today. */
const cityRecord = async (block: number, lot: number) => {
  const query = new URLSearchParams({
    $select: 'bldgfront,numfloors,yearbuilt,lotfront',
    borough: 'MN',
    block: String(block),
    lot: String(lot),
  });
  const answer = await fetch(
    `https://data.cityofnewyork.us/resource/64uk-42ks.json?${query}`
  );
  const [found] = (await answer.json()) as Record<string, string>[];
  const year = Number(found?.yearbuilt);
  if (!found || !(year > 0 && year <= 1940))
    return 'no record of the building of 1940';
  const metres = (feet?: string) => (Number(feet) * 0.3048).toFixed(1);
  return `today's record: built ${year}, front ${metres(found.bldgfront)} m, lot ${metres(found.lotfront)} m, ${Number(found.numfloors)} floors`;
};

const roundsSoFar = async () =>
  (
    await Promise.all(
      (await readdir(ROUNDS))
        .filter((file) => file.endsWith('.json'))
        .map((file) => readJson<Round>(path.join(ROUNDS, file)))
    )
  ).sort((a, b) => Number(a.round.slice(1)) - Number(b.round.slice(1)));

/**
 * A few neighbours on one side of a street, on a block never seen. The blocks
 * that the owner names as a challenge come first, each once, like any other.
 */
const drawFace = async (before: Round[], { draw }: Change) => {
  const seen = new Set([
    ...before.map(({ block }) => block),
    ...(await readdir(path.join(ROOT, 'data'))).map((folder) =>
      Number(folder.replace('block-', ''))
    ),
  ]);
  const db = new DatabaseSync(process.env.STREET_VIEW_DB!, { readOnly: true });
  const startsOn = (where: string, ...blocks: number[]) =>
    db
      .prepare(
        `SELECT block, street_name AS street, bldg_number_start AS number
          FROM photos WHERE borough = 'Manhattan' AND collection = '1940'
          AND NOT is_outtake AND CAST(bldg_number_start AS INTEGER) > 0
          AND street_name IS NOT NULL ${where} ORDER BY random() LIMIT 200`
      )
      .all(...blocks) as { block: number; street: string; number: string }[];
  const challenges = await readJson<number[]>(
    path.join(HERE, 'challenges.json')
  );
  const starts = [
    ...challenges.flatMap((block) => startsOn('AND block = ?', block)),
    ...startsOn(''),
  ];
  const alongside = db.prepare(
    `SELECT identifier, lot, address, CAST(bldg_number_start AS INTEGER) AS number
      FROM photos WHERE borough = 'Manhattan' AND collection = '1940'
      AND NOT is_outtake AND block = ? AND street_name = ?
      AND CAST(bldg_number_start AS INTEGER) % 2 = ?
      ORDER BY number, lot, identifier DESC`
  );
  for (const { block, street, number } of starts) {
    if (seen.has(block)) continue;
    const lots = new Map<number, { address: string; photos: string[] }>();
    for (const photo of alongside.all(block, street, Number(number) % 2) as {
      identifier: string;
      lot: number;
      address: string;
    }[]) {
      const lot = lots.get(photo.lot) ?? { address: photo.address, photos: [] };
      lots.set(photo.lot, lot);
      // The photo with the lot's own number on its board goes first: the
      // foreman sees only that one, and the database can list others too.
      const isOwn =
        Number(/_(\d+)[a-z]*$/.exec(photo.identifier)?.[1]) === photo.lot;
      if (isOwn) lot.photos.unshift(photo.identifier);
      else lot.photos.push(photo.identifier);
      lot.photos.length = Math.min(lot.photos.length, 2);
    }
    if (lots.size < FEWEST) continue;
    const last = Math.max(0, lots.size - FACE);
    const from =
      draw === 'corner'
        ? last * Math.round(Math.random())
        : Math.floor(Math.random() * (last + 1));
    const buildings = await Promise.all(
      [...lots].slice(from, from + FACE).map(async ([lot, rest]) => ({
        lot,
        ...rest,
        record: await cityRecord(block, lot),
      }))
    );
    return { block, street, buildings };
  }
  throw new Error('No street face found');
};

const inGroups = <T>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size)
  );

const nameOf = (round: Round, version: Version, lot: number) =>
  `${round.round}${version === 'champion' ? 'a' : 'b'}-${round.block}-${lot}`;

const planOf = async (version: Version) =>
  Plan.parse(await readJson(path.join(HERE, version, 'plan.json')));

/** Notes that a building got no model, and at which step. */
const failIn =
  (results: Record<string, Result>) =>
  (lot: number, step: string, error: unknown) => {
    if (error instanceof Error && !(error instanceof Poor)) throw error;
    results[lot] = {
      quality: 0,
      faults: [
        { step, fault: error instanceof Error ? error.message : String(error) },
      ],
    };
  };

type Wanted = { building: Building; order: Order };

/** One version's foreman and surveyor: which buildings can be built, and how. */
const surveyFace = async (
  round: Round,
  version: Version,
  budget: number,
  isShared = false
): Promise<Wanted[]> => {
  const roles = version;
  const plan = await planOf(version);
  const batch = `${round.round}-${version}`;
  const results = round.results[version];
  const nameFor = ({ lot }: Building) => nameOf(round, version, lot);
  const fail = failIn(results);
  const todo = round.buildings.filter(({ lot }) => !results[lot]);
  if (todo.length === 0 && !isShared) return [];

  let orders: Order[];
  try {
    if (!existsSync(jobFile(batch)))
      await must('python3', [
        'factory/survey.py',
        'foreman',
        batch,
        `${round.street}, one row:\n${round.buildings.map((one) => `${nameFor(one)}: ${one.address}; ${one.record}`).join('\n')}`,
        ...round.buildings.map(({ photos }) => photos[0]!),
      ]);
    orders = await ask(
      (answer) => {
        const { houses } = jsonIn(answer) as { houses: Order[] };
        // Some name a building by its photo.
        return round.buildings.map((one) => {
          const found = houses.find(
            ({ name }) =>
              name === nameFor(one) ||
              one.photos.includes(name) ||
              name.endsWith(`-${one.lot}`)
          );
          if (!found) throw new Error(`no order for lot ${one.lot}`);
          return { ...found, name: nameFor(one) };
        });
      },
      'foreman',
      batch,
      { batch, budget, cap: 0.3, hand: plan.foreman, roles }
    );
  } catch (error) {
    for (const { lot } of todo) fail(lot, 'foreman', error);
    return [];
  }
  const orderOf = (one: Building) =>
    orders.find(({ name }) => name === nameFor(one));
  const wanted: Wanted[] = [];
  for (const building of round.buildings) {
    const order = orderOf(building);
    if (!order) fail(building.lot, 'foreman', 'gave no order for this lot');
    else if (!order.building)
      results[building.lot] = { quality: null, faults: [] };
    else wanted.push({ building, order });
  }

  const surveyed: Wanted[] = [];
  for (const [n, group] of inGroups(wanted, plan.together).entries()) {
    const job = `${batch}-survey-${n}`;
    try {
      if (!existsSync(jobFile(job))) {
        // The neighbours' photos often show a front better than its own.
        const at = group.map(({ building }) =>
          round.buildings.indexOf(building)
        );
        const around = round.buildings.slice(
          Math.max(0, Math.min(...at) - 1),
          Math.max(...at) + 2
        );
        await must('python3', [
          'factory/survey.py',
          'surveyor',
          job,
          group
            .map(
              ({ building, order }) =>
                `Building ${order.name}: ${building.address}, its front ${order.width} m wide, ${order.floors} floors; ${order.what}`
            )
            .join('\n'),
          ...around.flatMap(({ photos }) =>
            photos.slice(0, group.length > 1 ? 1 : 2)
          ),
        ]);
      }
      const houses = await ask(
        (answer) =>
          (
            jsonIn(answer) as {
              houses: { name: string; usable: boolean; remark: string }[];
            }
          ).houses,
        'surveyor',
        job,
        {
          batch,
          budget,
          cap: 0.3 + 0.15 * group.length,
          hand: plan.surveyor,
          roles,
        }
      );
      for (const one of group) {
        const found = houses.find(({ name }) => name === one.order.name);
        if (
          found?.usable &&
          existsSync(path.join(FACTORY, 'flat', `${one.order.name}.json`))
        )
          surveyed.push(one);
        else
          fail(
            one.building.lot,
            'surveyor',
            `no usable front: ${found?.remark ?? 'no answer'}`
          );
      }
    } catch (error) {
      for (const { building } of group) fail(building.lot, 'surveyor', error);
    }
  }
  return surveyed;
};

/** Whether the two versions differ only in how they build. */
const surveyAlike = async () => {
  const [champion, challenger] = await Promise.all(
    VERSIONS.map(async (version) => {
      const { together, sides, foreman, surveyor } = await planOf(version);
      const texts = await Promise.all(
        ['foreman.md', 'surveyor.md'].map((file) =>
          readFile(path.join(HERE, version, file), 'utf8')
        )
      );
      return JSON.stringify([together, sides, foreman, surveyor, texts]);
    })
  );
  return champion === challenger;
};

/**
 * Hands the champion's survey to the challenger, at the same price. Else a
 * slip of one surveyor decides a contest about building.
 */
const shareSurvey = async (
  round: Round,
  surveyed: Wanted[]
): Promise<Wanted[]> => {
  const flat = path.join(FACTORY, 'flat');
  const files = await readdir(flat);
  const { champion, challenger } = round.results;
  for (const { lot } of round.buildings)
    if (
      !challenger[lot] &&
      !surveyed.some(({ building }) => building.lot === lot)
    )
      challenger[lot] = structuredClone(champion[lot]!);
  const theirs = await Promise.all(
    surveyed.map(async ({ building, order }) => {
      const name = nameOf(round, 'challenger', building.lot);
      for (const file of files) {
        const rest = file.slice(order.name.length);
        if (!file.startsWith(order.name) || !/^(\+2)?[-.]/.test(rest)) continue;
        await cp(path.join(flat, file), path.join(flat, name + rest));
      }
      return { building, order: { ...order, name } };
    })
  );
  const ledger = path.join(FACTORY, 'ledger.jsonl');
  const lines = (await readFile(ledger, 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Paid & { shared?: boolean });
  const batch = `${round.round}-challenger`;
  if (!lines.some((line) => line.batch === batch && line.shared)) {
    const dollars = lines
      .filter(
        (line) =>
          line.batch === `${round.round}-champion` &&
          ['foreman', 'surveyor'].includes(line.role)
      )
      .reduce((sum, line) => sum + line.dollars, 0);
    // Counted for the score, though it was paid once.
    await appendFile(
      ledger,
      `${JSON.stringify({ batch, role: 'survey', dollars, shared: true })}\n`
    );
  }
  return theirs;
};

/** One version's builder makes the models. */
const buildFace = async (
  round: Round,
  version: Version,
  budget: number,
  all: Wanted[]
) => {
  const roles = version;
  const plan = await planOf(version);
  const batch = `${round.round}-${version}`;
  const results = round.results[version];
  const fail = failIn(results);
  const surveyed = all.filter(({ building }) => !results[building.lot]);
  for (const [n, group] of inGroups(surveyed, plan.together).entries()) {
    const job = `${batch}-build-${n}`;
    const isScratch = group.some(({ order }) => !order.example);
    const hand = isScratch ? plan.scratch : plan.builder;
    let trouble: unknown = 'handed over no model';
    try {
      if (!existsSync(jobFile(job)))
        await must('python3', [
          'factory/job.py',
          job,
          path.join(HERE, version, 'parts.md'),
          plan.levels ? 'levels' : 'plain',
          JSON.stringify(
            group.map(({ order: { name, example, what, side } }) => ({
              name,
              example,
              what,
              side: plan.sides && side,
            }))
          ),
        ]);
      const each = hand.model === 'opus' ? 0.8 : 0.4;
      await hire('builder', job, {
        batch,
        budget,
        cap:
          0.2 +
          each * group.length +
          // A second front to build.
          0.2 * group.filter(({ order }) => plan.sides && order.side).length,
        hand,
        roles,
      });
    } catch (error) {
      if (error instanceof Stop) throw error;
      trouble = error;
    }
    for (const { building, order } of group) {
      const { name } = order;
      try {
        if (!existsSync(path.join(ROOT, 'trial', name, 'model.ts')))
          throw trouble instanceof Error ? trouble : new Poor(String(trouble));
        // The last edit may have come after the last look.
        await must('sh', ['factory/look.sh', name]).catch((error: Error) => {
          throw new Poor(`the model does not show: ${error.message}`);
        });
        results[building.lot] = {
          quality: 0,
          scratch: !order.example,
          faults: [],
        };
      } catch (error) {
        fail(building.lot, 'builder', error);
      }
    }
  }
};

const SONNET: Hand = { model: 'sonnet', effort: 'low' };

/** Scores both versions' models of each building side by side, unnamed. */
const inspect = async (round: Round) => {
  const batch = `${round.round}-learning`;
  for (const pair of inGroups([...round.buildings.entries()], 2))
    await Promise.all(
      pair.map(async ([i, { lot, address }]) => {
        // Which one comes first changes from building to building.
        const order =
          (i + Number(round.round.slice(1))) % 2
            ? VERSIONS
            : VERSIONS.toReversed();
        const shown = order.filter((version) => {
          const { quality, first, faults } = round.results[version][lot]!;
          return quality === 0 && first === undefined && faults.length === 0;
        });
        if (shown.length === 0) return;
        const job = `${round.round}-grade-${lot}`;
        const images = await Promise.all(
          shown.map(async (version) =>
            inspectorPictures(nameOf(round, version, lot))
          )
        );
        await writeJson(jobFile(job), {
          task: `${address}. ${shown.map((_, n) => `Model ${n + 1}: pictures ${4 * n + 1} to ${4 * n + 4}.`).join(' ')}`,
          images: images.flat(),
        });
        const names = shown.map((version) => nameOf(round, version, lot));
        const check = `${round.round}-check-${lot}`;
        await writeJson(
          jobFile(check),
          await checkerJob(round.buildings[i]!, names)
        );
        const { models: checked } = await ask(readCheck, 'checker', check, {
          batch,
          budget: FOR_LEARNING,
          cap: 0.15,
          hand: SONNET,
          roles: 'roles',
        });
        const models = readGrades(
          await hire('inspector', job, {
            batch,
            budget: FOR_LEARNING,
            cap: 0.15,
            hand: SONNET,
            roles: 'roles',
          })
        );
        for (const [n, version] of shown.entries()) {
          const { grade, first, faults } = models.find(
            ({ model }) => model === n + 1
          )!;
          Object.assign(round.results[version][lot]!, {
            quality: grade,
            first,
            faults,
          });
          // However good it looks, another house is worth nothing here.
          const house = checked.find(({ model }) => model === n + 1);
          if (house?.right === 'no')
            Object.assign(round.results[version][lot]!, {
              quality: 0,
              first: 'The wrong house',
              faults: [{ step: 'surveyor', fault: `Wrong house: ${house.is}` }],
            });
        }
      })
    );
};

/** One version's score over all rounds of a contest. */
const scoreOf = async (rounds: Round[], version: Version): Promise<Score> => {
  const other = version === 'champion' ? 'challenger' : 'champion';
  const grades = rounds.flatMap(({ buildings, results }) =>
    buildings.flatMap(({ lot }) => {
      const { quality } = results[version][lot]!;
      if (quality !== null) return [quality];
      // Nothing to build counts only if the other version agrees.
      return results[other][lot]!.quality === null ? [] : [0];
    })
  );
  const count = Math.max(1, grades.length);
  const quality = grades.reduce((sum, grade) => sum + grade, 0) / count;
  const costs = await Promise.all(
    rounds.map(({ round }) => paid(`${round}-${version}`))
  );
  const dollars = costs.reduce((sum, cost) => sum + cost, 0) / count;
  const tidy = (value: number, digits: number) => Number(value.toFixed(digits));
  return {
    quality: tidy(quality, 1),
    dollars: tidy(dollars, 3),
    score: tidy(quality - goal.pointsPerDollar * dollars, 1),
  };
};

/** Each building in a line: the photo, both models from there, both close by. */
const showRound = async (round: Round) => {
  const [WIDE, TALL] = [427, 640];
  const parts = await Promise.all(
    round.buildings.flatMap(({ lot }, line) =>
      VERSIONS.map(async (version, n) => {
        const name = nameOf(round, version, lot);
        if (round.results[version][lot]!.first === undefined) return [];
        const [, front, , close] = await inspectorPictures(name);
        const strip = sharp(
          await sharp(front)
            .resize({ width: 3 * WIDE, height: TALL, fit: 'fill' })
            .toBuffer()
        );
        const cut = (left: number) =>
          strip
            .clone()
            .extract({ left, top: 0, width: WIDE - 1, height: TALL })
            .toBuffer();
        const near = await sharp(close)
          .resize({ width: 2 * WIDE - 4, height: TALL, fit: 'inside' })
          .toBuffer();
        const top = line * TALL;
        return [
          { input: await cut(0), left: 0, top },
          { input: await cut(WIDE), left: (1 + n) * WIDE, top },
          { input: near, left: (3 + 2 * n) * WIDE, top },
        ];
      })
    )
  );
  await mkdir(path.join(FACTORY, 'rounds'), { recursive: true });
  await sharp({
    create: {
      width: 7 * WIDE,
      height: TALL * round.buildings.length,
      channels: 3,
      background: '#000',
    },
  })
    .composite(parts.flat())
    .jpeg({ quality: 82 })
    .toFile(path.join(FACTORY, 'rounds', `${round.round}.jpg`));
};

const history = (rounds: Round[]) =>
  rounds.map(({ round, street, change, scores, outcome }) => ({
    round,
    street,
    change,
    scores,
    outcome,
  }));

/** The next challenger: the first change in the queue, else the teacher's. */
const nextChallenger = async (round: Round, rounds: Round[]) => {
  if (existsSync(CHANGE)) return;
  const waiting = existsSync(QUEUE) ? (await readdir(QUEUE)).sort() : [];
  if (waiting.length === 0) return teach(round, rounds);
  const from = path.join(QUEUE, waiting[0]!);
  const draft = path.join(HERE, 'challenger.part');
  await rm(draft, { recursive: true, force: true });
  await cp(path.join(HERE, 'champion'), draft, { recursive: true });
  await cp(from, draft, { recursive: true });
  // A plan in the queue holds only the settings it changes.
  if (existsSync(path.join(from, 'plan.json')))
    await writeJson(path.join(draft, 'plan.json'), {
      ...(await readJson<object>(path.join(HERE, 'champion/plan.json'))),
      ...(await readJson<object>(path.join(from, 'plan.json'))),
    });
  // A text named so is added to the champion's, whatever that says by then.
  for (const file of await readdir(draft)) {
    if (!file.endsWith('.add.md')) continue;
    const extra = path.join(draft, file);
    await appendFile(
      extra.replace(/add\.md$/, 'md'),
      `\n${await readFile(extra, 'utf8')}`
    );
    await rm(extra);
  }
  Plan.parse(await readJson(path.join(draft, 'plan.json')));
  await rm(path.join(HERE, 'challenger'), { recursive: true, force: true });
  await rename(draft, path.join(HERE, 'challenger'));
  await rm(from, { recursive: true });
};

/** Writes challenger/: a copy of the champion with one thing changed. */
const teach = async (round: Round, rounds: Round[]) => {
  if (existsSync(CHANGE)) return;
  const winner = round.outcome === 'challenger' ? 'challenger' : 'champion';
  const owner = await readFile(path.join(HERE, 'owner-grades.json'), 'utf8');
  const ideas = await readFile(path.join(HERE, 'ideas.md'), 'utf8');
  const partOf = async (file: string, title: string) => {
    const text = await readFile(path.join(ROOT, 'process', file), 'utf8');
    const part = text.split(/^## /m).find((one) => one.startsWith(title));
    if (!part) throw new Error(`${file} has no part "${title}"`);
    return part;
  };
  const decided = await partOf('decisions.md', 'Photos');
  const learned = await partOf('lessons.md', 'For the factory');
  const files = [
    'plan.json',
    'foreman.md',
    'surveyor.md',
    'builder.md',
    'parts.md',
  ];
  const texts = await Promise.all(
    files.map(
      async (file) =>
        `=== ${file} ===\n${await readFile(path.join(HERE, 'champion', file), 'utf8')}`
    )
  );
  const worstFirst = round.buildings
    .map(({ lot, address }) => ({
      lot,
      address,
      ...round.results[winner][lot]!,
    }))
    .filter(({ quality }) => quality !== null)
    .sort((a, b) => a.quality! - b.quality!);
  const job = `${round.round}-lesson`;
  await writeJson(jobFile(job), {
    task: [
      ...texts,
      `Points per dollar: ${goal.pointsPerDollar}. The same two meet on new street faces until one is clearly ahead, by 10 points after one face, 6 after three, 4 after six; after ${goal.streets} faces the higher score wins. So a small gain costs many faces to prove: go for large ones.`,
      `What the owner said of earlier models: ${owner}`,
      `What the owner decided about photos. Where the champion's texts go against this, that comes first: ${decided}`,
      `What earlier work taught: ${learned}`,
      ideas,
      `The foreman's orders in this round: ${await readFile(path.join(FACTORY, 'done', `foreman-${round.round}-${winner}.txt`), 'utf8').catch(() => 'lost')}`,
      `The library: ${await readFile(LIBRARY, 'utf8')}`,
      `All contests: ${JSON.stringify(history(rounds))}`,
      `The champion's buildings in this round, worst first ("first" is what a passer-by notices): ${JSON.stringify(worstFirst)}`,
      'The pictures are of these buildings in the same order, two each where there is a model: photo and straightened front, then the sheet. The last picture is the library.',
    ].join('\n\n'),
    images: worstFirst
      .flatMap(({ lot }) => picturesOf(nameOf(round, winner, lot)))
      .concat(path.join(FACTORY, 'img/library.jpg'))
      .filter((file) => existsSync(file)),
  });
  const lesson = z
    .object({
      why: z.string(),
      expect: z.string(),
      files: z.record(z.string(), z.union([z.string(), z.unknown()])),
      causes: z.record(z.string(), z.string()),
      beyond: z.array(z.string()),
    })
    .parse(
      jsonIn(
        await hire('teacher', job, {
          batch: `${round.round}-learning`,
          budget: FOR_LEARNING,
          cap: 1,
          hand: { model: 'opus', effort: 'high' },
          roles: 'roles',
        })
      )
    );
  round.causes = lesson.causes;
  round.beyond = lesson.beyond;
  console.log('beyond:', lesson.beyond.join('\n  '));
  const draft = path.join(HERE, 'challenger.part');
  await rm(draft, { recursive: true, force: true });
  await cp(path.join(HERE, 'champion'), draft, { recursive: true });
  for (const [file, given] of Object.entries(lesson.files)) {
    if (!files.includes(file))
      throw new Error(`The teacher may not change ${file}`);
    const text =
      typeof given === 'string' ? given : JSON.stringify(given, null, 2);
    if (file === 'plan.json') Plan.parse(JSON.parse(text));
    else {
      const old = await readFile(path.join(draft, file), 'utf8');
      if (text.length > old.length * MOST_GROWTH)
        throw new Error(`${file} grew too much`);
    }
    await writeFile(path.join(draft, file), `${text.trim()}\n`);
  }
  await writeJson(path.join(draft, 'change.json'), {
    why: lesson.why,
    expect: lesson.expect,
    by: 'teacher',
  });
  await rm(path.join(HERE, 'challenger'), { recursive: true, force: true });
  await rename(draft, path.join(HERE, 'challenger'));
};

type Example = { name: string; street: string; is: string; file: string };
/** Good houses of a new form become examples; all others leave the project. */
const stock = async (round: Round) => {
  const library = await readJson<Example[]>(LIBRARY);
  const good = VERSIONS.flatMap((version) =>
    round.buildings
      .filter(
        ({ lot }) =>
          (round.results[version][lot]!.quality ?? 0) >= goal.libraryFrom
      )
      .map(({ lot, address }) => ({
        name: nameOf(round, version, lot),
        address,
      }))
  );
  if (good.length > 0) {
    const job = `${round.round}-library`;
    await writeJson(jobFile(job), {
      task: `The first ${good.length} pictures are the houses that scored well: ${good.map(({ name }) => name).join(', ')}. The last picture is the library:\n${library.map(({ name, is }) => `${name}: ${is}`).join('\n')}`,
      images: [
        ...good.map(({ name }) => picturesOf(name)[1]!),
        path.join(FACTORY, 'img/library.jpg'),
      ],
    });
    const { add } = jsonIn(
      await hire('librarian', job, {
        batch: `${round.round}-learning`,
        budget: FOR_LEARNING,
        cap: 0.15,
        hand: SONNET,
        roles: 'roles',
      })
    ) as { add: { name: string; is: string }[] };
    for (const { name, is } of add) {
      const house = good.find((one) => one.name === name);
      if (house && !library.some((one) => one.name === name))
        library.push({
          name,
          street: house.address,
          is,
          file: `trial/${name}/model.ts`,
        });
    }
    await writeJson(LIBRARY, library);
  }
  const kept = new Set(library.map(({ name }) => name));
  await mkdir(path.join(FACTORY, 'models'), { recursive: true });
  for (const { lot } of round.buildings)
    for (const version of VERSIONS) {
      const name = nameOf(round, version, lot);
      const from = path.join(ROOT, 'trial', name);
      const store = path.join(FACTORY, 'models', name);
      if (kept.has(name) && !existsSync(from) && existsSync(store))
        await cp(store, from, { recursive: true });
      if (kept.has(name) || !existsSync(from)) continue;
      await cp(from, store, { recursive: true });
      await rm(from, { recursive: true });
    }
};

const writeScores = async (rounds: Round[]) => {
  const cell = (score?: Score) =>
    score
      ? `**${score.score}** (${score.quality}, $${score.dollars.toFixed(2)})`
      : '';
  const lines = rounds.map(
    ({ round, street, buildings, change, scores, outcome, note }) =>
      `| ${round} | ${street}, ${buildings.length} | ${cell(scores?.champion)} | ${cell(scores?.challenger)} | ${outcome === 'challenger' ? 'yes' : outcome === 'champion' ? 'no' : outcome === 'again' ? 'too close: again' : outcome === 'void' ? (note ?? 'void: a program failed') : ''} | ${change.why.replaceAll('\n', ' ').replaceAll('|', '/')} |`
  );
  await writeFile(
    path.join(HERE, 'SCORES.md'),
    `# The climb\n\nScore = quality (0 to 100) - ${goal.pointsPerDollar} x dollars per building. In brackets: quality and dollars. Where the same two met again, the score is over all their meetings. Written by \`climb.ts\`.\n\n| Round | Street face, buildings | Champion | Challenger | Taken over | What the challenger changed |\n| --- | --- | --- | --- | --- | --- |\n${lines.join('\n')}\n`
  );
  await run('npx', [
    'prettier',
    '--write',
    'factory/SCORES.md',
    'factory/champion',
    'factory/challenger',
  ]);
};

/**
 * Small steps alone lead up the wrong hill. So the climb stands still until
 * somebody from outside has questioned the design, and until the first thing
 * they proposed has been tried ("result" in factory/outside/).
 */
const designQuestioned = async (done: number) => {
  const folder = path.join(HERE, 'outside');
  const papers = existsSync(folder) ? await readdir(folder) : [];
  const last = Math.max(0, ...papers.map((file) => parseInt(file.slice(1))));
  if (done - last >= 5)
    throw new Error(
      'Nobody has questioned the design: node factory/outside.ts'
    );
  if (done - last < 2) return;
  const { proposals } = await readJson<{ proposals: { result?: string }[] }>(
    path.join(folder, `r${last}.json`)
  );
  if (proposals[0] && !proposals[0].result)
    throw new Error(`Try the first proposal of factory/outside/r${last}.json`);
};

const climbOnce = async () => {
  const before = await roundsSoFar();
  const last = before.at(-1);
  const isOpen = last && !last.isDone;
  if (!isOpen) await designQuestioned(before.length);
  if (!isOpen && !existsSync(CHANGE))
    throw new Error('challenger/ is missing: it must hold one change to try');
  const change = isOpen ? last.change : Change.parse(await readJson(CHANGE));
  const round: Round = isOpen
    ? last
    : {
        round: `r${before.length + 1}`,
        ...(await drawFace(before, change)),
        change,
        results: { champion: {}, challenger: {} },
      };
  const save = () => writeJson(path.join(ROUNDS, `${round.round}.json`), round);
  await save();
  const rounds = isOpen ? before : [...before, round];
  console.log(
    `${round.round}: block ${round.block}, ${round.buildings.map(({ address }) => address).join('; ')}`
  );
  for (const id of round.buildings.flatMap(({ photos }) => photos))
    await downloadPhoto(id);

  if (!round.outcome) {
    const each = (Number(values.money) - FOR_LEARNING) / 2;
    const shared = (await surveyAlike())
      ? await surveyFace(round, 'champion', each, true)
      : null;
    const ends = await Promise.allSettled(
      VERSIONS.map(async (version) =>
        buildFace(
          round,
          version,
          each,
          !shared
            ? await surveyFace(round, version, each)
            : version === 'champion'
              ? shared
              : await shareSurvey(round, shared)
        )
      )
    );
    await save();
    for (const end of ends) if (end.status === 'rejected') throw end.reason;
    for (const version of VERSIONS) {
      const all = Object.values(round.results[version]);
      if (all.some(({ quality, faults }) => quality !== 0 || !faults.length))
        continue;
      round.results[version] = {};
      await save();
      throw new Error(
        `${version} built nothing at all: look for a fault in the programs`
      );
    }
    await inspect(round);
    // Rounds just before this one in which the same two versions met.
    const contest = [round];
    for (const one of rounds.slice(0, -1).toReversed()) {
      if (one.outcome !== 'again' || one.change.why !== change.why) break;
      contest.push(one);
    }
    round.scores = {
      champion: await scoreOf(contest, 'champion'),
      challenger: await scoreOf(contest, 'challenger'),
    };
    await showRound(round);
    const lead = round.scores.challenger.score - round.scores.champion.score;
    const houses = contest.reduce((sum, one) => sum + one.buildings.length, 0);
    // Twice what luck does to so many houses.
    const clear = (2 * goal.luckPerHouse) / Math.sqrt(houses);
    const isClose = Math.abs(lead) < clear && contest.length < goal.streets;
    round.outcome = isClose ? 'again' : lead > 0 ? 'challenger' : 'champion';
    if (round.outcome === 'challenger') {
      await rm(path.join(HERE, 'champion'), { recursive: true });
      await cp(path.join(HERE, 'challenger'), path.join(HERE, 'champion'), {
        recursive: true,
      });
      await rm(path.join(HERE, 'champion/change.json'));
    }
    if (!isClose) await rm(path.join(HERE, 'challenger'), { recursive: true });
    await save();
  }
  await stock(round);
  await nextChallenger(round, rounds);
  round.isDone = true;
  await save();
  await writeScores(rounds);
  console.log(JSON.stringify(round.scores), 'outcome:', round.outcome);
};

await mkdir(ROUNDS, { recursive: true });
await mkdir(path.join(FACTORY, 'jobs'), { recursive: true });
await mkdir(VIEWS, { recursive: true });
for (let n = 0; n < Number(values.rounds); n += 1) await climbOnce();
