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

const { values } = parseArgs({
  options: {
    rounds: { type: 'string', default: '1' },
    /** The most one round may cost, in dollars. */
    money: { type: 'string', default: '6' },
  },
});

const HERE = import.meta.dirname;
const ROOT = path.dirname(HERE);
const FACTORY = path.join(STORE_DIR, 'factory');
const VIEWS = path.join(FACTORY, 'views');
const ROUNDS = path.join(HERE, 'rounds');
const LIBRARY = path.join(HERE, 'library.json');
const CHANGE = path.join(HERE, 'challenger', 'change.json');
const FACE = 4;
const FEWEST = 3;
/** For the inspector, the teacher and the librarian; the rest is for building. */
const FOR_LEARNING = 1;
const MOST_GROWTH = 1.15;
const VERSIONS = ['champion', 'challenger'] as const;
type Version = (typeof VERSIONS)[number];

const Hand = z.object({
  model: z.enum(['haiku', 'sonnet', 'opus']),
  effort: z.enum(['low', 'medium', 'high']),
});
type Hand = z.infer<typeof Hand>;
const Plan = z.strictObject({
  together: z.number().int().min(1).max(6),
  foreman: Hand,
  surveyor: Hand,
  builder: Hand,
  scratch: Hand,
});
const Change = z.object({
  why: z.string(),
  expect: z.string(),
  by: z.string(),
});
type Change = z.infer<typeof Change>;
const Fault = z.object({ step: z.string(), fault: z.string() });
const Judged = z.object({
  models: z.array(
    z.object({
      model: z.number(),
      form: z.number().min(0).max(25),
      parts: z.number().min(0).max(25),
      photo: z.number().min(0).max(25),
      surface: z.number().min(0).max(25),
      faults: z.array(Fault),
    })
  ),
});
type Result = {
  /** 0 to 100; null if there was nothing to build. */
  quality: number | null;
  marks?: number[];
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
  winner?: Version;
  tools?: string[];
};
type Order = {
  name: string;
  building: boolean;
  example: string | null;
  width: number;
  floors: number;
  what: string;
};

const goal = await readJson<{
  pointsPerDollar: number;
  margin: number;
  libraryFrom: number;
}>(path.join(HERE, 'goal.json'));

/** The money, or the plan's hours, are gone: stop, and go on another time. */
class Stop extends Error {}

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

/** Starts one agent and gives its answer. An answer once paid for is reused. */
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
  if (await answer()) return answer();
  const left = budget - (await paid(batch));
  if (left < 0.05) throw new Error('no money left for this');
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
  return answer();
};
const jsonIn = (answer: string): unknown =>
  JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));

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

/** A few neighbours on one side of a street, on a block never seen. */
const drawFace = async (before: Round[]) => {
  const seen = new Set([
    ...before.map(({ block }) => block),
    ...(await readdir(path.join(ROOT, 'data'))).map((folder) =>
      Number(folder.replace('block-', ''))
    ),
  ]);
  const db = new DatabaseSync(process.env.STREET_VIEW_DB!, { readOnly: true });
  const starts = db
    .prepare(
      `SELECT block, street_name AS street, bldg_number_start AS number
        FROM photos WHERE borough = 'Manhattan' AND collection = '1940'
        AND NOT is_outtake AND CAST(bldg_number_start AS INTEGER) > 0
        AND street_name IS NOT NULL ORDER BY random() LIMIT 200`
    )
    .all() as { block: number; street: string; number: string }[];
  const alongside = db.prepare(
    `SELECT identifier, lot, address, CAST(bldg_number_start AS INTEGER) AS number
      FROM photos WHERE borough = 'Manhattan' AND collection = '1940'
      AND NOT is_outtake AND block = ? AND street_name = ?
      AND CAST(bldg_number_start AS INTEGER) % 2 = ?
      ORDER BY number, lot, identifier`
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
      if (lot.photos.length < 2) lot.photos.push(photo.identifier);
    }
    if (lots.size < FEWEST) continue;
    const from = Math.floor(
      Math.random() * (Math.max(0, lots.size - FACE) + 1)
    );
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

/** One version of the factory builds the street face. */
const buildFace = async (round: Round, version: Version, budget: number) => {
  const roles = version;
  const plan = Plan.parse(
    await readJson(path.join(HERE, version, 'plan.json'))
  );
  const batch = `${round.round}-${version}`;
  const results = round.results[version];
  const nameFor = ({ lot }: Building) => nameOf(round, version, lot);
  const fail = (lot: number, step: string, error: unknown) => {
    if (error instanceof Stop) throw error;
    results[lot] = {
      quality: 0,
      faults: [
        { step, fault: error instanceof Error ? error.message : String(error) },
      ],
    };
  };
  const todo = round.buildings.filter(({ lot }) => !results[lot]);
  if (todo.length === 0) return;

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
    const answer = await hire('foreman', batch, {
      batch,
      budget,
      cap: 0.3,
      hand: plan.foreman,
      roles,
    });
    orders = (jsonIn(answer) as { houses: Order[] }).houses;
  } catch (error) {
    for (const { lot } of todo) fail(lot, 'foreman', error);
    return;
  }
  const orderOf = (one: Building) =>
    orders.find(({ name }) => name === nameFor(one));
  const wanted: { building: Building; order: Order }[] = [];
  for (const building of round.buildings) {
    const order = orderOf(building);
    if (!order) fail(building.lot, 'foreman', 'gave no order for this lot');
    else if (!order.building)
      results[building.lot] = { quality: null, faults: [] };
    else wanted.push({ building, order });
  }

  const surveyed: typeof wanted = [];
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
      const { houses } = jsonIn(
        await hire('surveyor', job, {
          batch,
          budget,
          cap: 0.2 + 0.15 * group.length,
          hand: plan.surveyor,
          roles,
        })
      ) as { houses: { name: string; usable: boolean; remark: string }[] };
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
          JSON.stringify(
            group.map(({ order: { name, example, what } }) => ({
              name,
              example,
              what,
            }))
          ),
        ]);
      const each = hand.model === 'opus' ? 0.8 : 0.4;
      await hire('builder', job, {
        batch,
        budget,
        cap: 0.2 + each * group.length,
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
          throw trouble;
        // The last edit may have come after the last look.
        await must('sh', ['factory/look.sh', name]);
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

const pictures = (name: string) => [
  path.join(FACTORY, 'flat', `${name}.jpg`),
  path.join(VIEWS, `${name}.jpg`),
];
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
          const result = round.results[version][lot]!;
          return (
            !result.marks && result.quality === 0 && result.faults.length === 0
          );
        });
        if (shown.length === 0) return;
        const job = `${round.round}-check-${lot}`;
        await writeJson(jobFile(job), {
          task: `${address}. ${shown.map((_, n) => `Model ${n + 1}: pictures ${2 * n + 1} and ${2 * n + 2}.`).join(' ')}`,
          images: shown.flatMap((version) =>
            pictures(nameOf(round, version, lot))
          ),
        });
        const { models } = Judged.parse(
          jsonIn(
            await hire('inspector', job, {
              batch,
              budget: FOR_LEARNING,
              cap: 0.15,
              hand: SONNET,
              roles: 'roles',
            })
          )
        );
        for (const [n, version] of shown.entries()) {
          const { form, parts, photo, surface, faults } = models.find(
            ({ model }) => model === n + 1
          )!;
          const result = round.results[version][lot]!;
          result.marks = [form, parts, photo, surface];
          result.quality = form + parts + photo + surface;
          result.faults = faults;
        }
      })
    );
};

const scoreOf = async (round: Round, version: Version): Promise<Score> => {
  const other = version === 'champion' ? 'challenger' : 'champion';
  const marks = round.buildings.flatMap(({ lot }) => {
    const { quality } = round.results[version][lot]!;
    if (quality !== null) return [quality];
    // Nothing to build counts only if the other version agrees.
    return round.results[other][lot]!.quality === null ? [] : [0];
  });
  const count = Math.max(1, marks.length);
  const quality = marks.reduce((sum, mark) => sum + mark, 0) / count;
  const dollars = (await paid(`${round.round}-${version}`)) / count;
  const tidy = (value: number, digits: number) => Number(value.toFixed(digits));
  return {
    quality: tidy(quality, 1),
    dollars: tidy(dollars, 3),
    score: tidy(quality - goal.pointsPerDollar * dollars, 1),
  };
};

/** Each building in a line: the photo, the champion's model, the challenger's. */
const showRound = async (round: Round) => {
  const [WIDE, TALL] = [427, 640];
  const parts = await Promise.all(
    round.buildings.flatMap(({ lot }, line) =>
      VERSIONS.map(async (version, n) => {
        const file = pictures(nameOf(round, version, lot))[1]!;
        if (!existsSync(file)) return [];
        const sheet = sharp(await readFile(file));
        const cut = (left: number) =>
          sheet
            .clone()
            .extract({ left, top: 0, width: 426, height: TALL })
            .toBuffer();
        return [
          { input: await cut(0), left: n * 2 * WIDE, top: line * TALL },
          { input: await cut(427), left: (n * 2 + 1) * WIDE, top: line * TALL },
        ];
      })
    )
  );
  await mkdir(path.join(FACTORY, 'rounds'), { recursive: true });
  await sharp({
    create: {
      width: 4 * WIDE,
      height: TALL * round.buildings.length,
      channels: 3,
      background: '#000',
    },
  })
    .composite(parts.flat())
    .jpeg({ quality: 85 })
    .toFile(path.join(FACTORY, 'rounds', `${round.round}.jpg`));
};

const history = (rounds: Round[]) =>
  rounds.map(({ round, street, change, scores, winner }) => ({
    round,
    street,
    change,
    scores,
    winner,
  }));

/** Writes challenger/: a copy of the champion with one thing changed. */
const teach = async (round: Round, rounds: Round[]) => {
  if (existsSync(CHANGE)) return;
  const winner = round.winner!;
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
      `Points per dollar: ${goal.pointsPerDollar}. A challenger wins if it is ahead by at least ${goal.margin}.`,
      `All contests: ${JSON.stringify(history(rounds))}`,
      `The champion's buildings in this round, worst first (marks: form, parts, photo, surface): ${JSON.stringify(worstFirst)}`,
      'The pictures are of these buildings in the same order, two each where there is a model: photo and straightened front, then the sheet.',
    ].join('\n\n'),
    images: worstFirst
      .flatMap(({ lot }) => pictures(nameOf(round, winner, lot)))
      .filter((file) => existsSync(file)),
  });
  const lesson = z
    .object({
      why: z.string(),
      expect: z.string(),
      files: z.record(z.string(), z.union([z.string(), z.unknown()])),
      tools: z.array(z.string()),
    })
    .parse(
      jsonIn(
        await hire('teacher', job, {
          batch: `${round.round}-learning`,
          budget: FOR_LEARNING,
          cap: 0.5,
          hand: { model: 'opus', effort: 'low' },
          roles: 'roles',
        })
      )
    );
  round.tools = lesson.tools;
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
        ...good.map(({ name }) => pictures(name)[1]!),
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
      if (kept.has(name) || !existsSync(from)) continue;
      await cp(from, path.join(FACTORY, 'models', name), { recursive: true });
      await rm(from, { recursive: true });
    }
};

const writeScores = async (rounds: Round[]) => {
  const cell = (score?: Score) =>
    score
      ? `**${score.score}** (${score.quality}, $${score.dollars.toFixed(2)})`
      : '';
  const lines = rounds.map(
    ({ round, street, buildings, change, scores, winner }) =>
      `| ${round} | ${street}, ${buildings.length} | ${cell(scores?.champion)} | ${cell(scores?.challenger)} | ${winner === 'challenger' ? 'yes' : winner ? 'no' : ''} | ${change.why.replaceAll('\n', ' ').replaceAll('|', '/')} |`
  );
  await writeFile(
    path.join(HERE, 'SCORES.md'),
    `# The climb\n\nScore = quality (0 to 100) - ${goal.pointsPerDollar} x dollars per building. In brackets: quality and dollars. Written by \`climb.ts\`.\n\n| Round | Street face, buildings | Champion | Challenger | Taken over | What the challenger changed |\n| --- | --- | --- | --- | --- | --- |\n${lines.join('\n')}\n`
  );
  await run('npx', [
    'prettier',
    '--write',
    'factory/SCORES.md',
    'factory/champion',
    'factory/challenger',
  ]);
};

const climbOnce = async () => {
  const before = await roundsSoFar();
  const last = before.at(-1);
  const isOpen = last && !last.tools;
  if (!isOpen && !existsSync(CHANGE))
    throw new Error('challenger/ is missing: it must hold one change to try');
  const round: Round = isOpen
    ? last
    : {
        round: `r${before.length + 1}`,
        ...(await drawFace(before)),
        change: Change.parse(await readJson(CHANGE)),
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

  if (!round.winner) {
    const each = (Number(values.money) - FOR_LEARNING) / 2;
    const ends = await Promise.allSettled(
      VERSIONS.map((version) => buildFace(round, version, each))
    );
    await save();
    for (const end of ends) if (end.status === 'rejected') throw end.reason;
    await inspect(round);
    round.scores = {
      champion: await scoreOf(round, 'champion'),
      challenger: await scoreOf(round, 'challenger'),
    };
    const { champion, challenger } = round.scores;
    await showRound(round);
    round.winner =
      challenger.score >= champion.score + goal.margin
        ? 'challenger'
        : 'champion';
    if (round.winner === 'challenger') {
      await rm(path.join(HERE, 'champion'), { recursive: true });
      await cp(path.join(HERE, 'challenger'), path.join(HERE, 'champion'), {
        recursive: true,
      });
      await rm(path.join(HERE, 'champion/change.json'));
    }
    await rm(path.join(HERE, 'challenger'), { recursive: true });
    await save();
  }
  await stock(round);
  await teach(round, rounds);
  await save();
  await writeScores(rounds);
  console.log(JSON.stringify(round.scores), 'winner:', round.winner);
};

await mkdir(ROUNDS, { recursive: true });
await mkdir(path.join(FACTORY, 'jobs'), { recursive: true });
await mkdir(VIEWS, { recursive: true });
for (let n = 0; n < Number(values.rounds); n += 1) await climbOnce();
