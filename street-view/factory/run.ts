/**
 * Runs one round of the factory from start to end, without help: draws lots
 * at random from all of Manhattan, builds them, inspects them, scores the
 * round, lets the teacher rewrite the roles and the librarian add to the library.
 * Usage: node factory/run.ts <round> --lots 6 --budget 5
 * Run it again with the same name to go on where it stopped.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { readJson, writeJson } from '../src/block.ts';
import { STORE_DIR } from '../src/paths.ts';
import { downloadPhoto } from '../src/photoStore.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    lots: { type: 'string', default: '6' },
    budget: { type: 'string', default: '5' },
  },
});
const round = positionals[0];
if (!round) throw new Error('Pass a name for the round');

const HERE = import.meta.dirname;
const ROOT = path.dirname(HERE);
const FACTORY = path.join(STORE_DIR, 'factory');
const VIEWS = process.env.STREET_VIEW_VIEWS ?? path.join(FACTORY, 'views');
const ROUNDS = path.join(HERE, 'rounds');
const LESSONS = path.join(HERE, 'lessons.json');
const LIBRARY = path.join(HERE, 'library.json');
/** Kept back from the houses, so that no round ends without its lesson. */
const FOR_LEARNING = 0.6;
const AT_ONCE = 2;
/** The inspector sets the standard, so the teacher may not touch it. */
const TAUGHT = ['foreman', 'surveyor', 'builder'];
const MOST_GROWTH = 1.15;

type Step = 'foreman' | 'surveyor' | 'builder' | 'tool';
type House = {
  name: string;
  block: number;
  lot: number;
  address: string;
  photos: string[];
  record: string;
  /** Missing until the house is done. */
  end?: 'passed' | 'failed' | 'nothing to build';
  scratch?: boolean;
  faults?: { step: Step; fault: string }[];
};
type Round = {
  round: string;
  budget: number;
  houses: House[];
  score?: Record<string, unknown>;
};
type Lesson = { round: string; role: string; why: string };

class NoMoney extends Error {}

const roundFile = path.join(ROUNDS, `${round}.json`);
await mkdir(ROUNDS, { recursive: true });
await mkdir(path.join(FACTORY, 'jobs'), { recursive: true });
await mkdir(VIEWS, { recursive: true });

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
  return out;
};

/** The caps of the agents at work, which the ledger does not know yet. */
let promised = 0;
let budget = Number(values.budget) - FOR_LEARNING;

const hire = async (
  role: string,
  job: string,
  cap: number,
  model = 'sonnet'
) => {
  const file = path.join(FACTORY, 'done', `${role}-${job}.txt`);
  const answer = () => readFile(file, 'utf8').catch(() => '');
  // An answer that was paid for is used again when a round goes on.
  if (await answer()) return answer();
  const left = budget - promised;
  promised += cap;
  const { code, out } = await run(
    'node',
    ['factory/hire.ts', role, job, '--cap', String(cap), '--model', model],
    { FACTORY_BATCH: round, FACTORY_BUDGET: String(left) }
  );
  promised -= cap;
  if (/no money for this|usage limit/i.test(out)) throw new NoMoney(out);
  console.log(out.split('\n')[0]);
  if (code !== 0) throw new Error(out.trim().slice(-300));
  return answer();
};

const jsonIn = <T>(answer: string): T =>
  JSON.parse(
    answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)
  ) as T;

/** What the city records about a lot today, or nothing if it is gone. */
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
  if (
    !found ||
    !(Number(found.yearbuilt) > 0 && Number(found.yearbuilt) <= 1940)
  )
    return 'no record of the building of 1940';
  const metres = (feet?: string) => (Number(feet) * 0.3048).toFixed(1);
  return `today's record: built ${found.yearbuilt}, front ${metres(found.bldgfront)} m, lot ${metres(found.lotfront)} m, ${Number(found.numfloors)} floors`;
};

const draw = async (count: number): Promise<House[]> => {
  const seen = new Set<number>(
    (await readdir(path.join(ROOT, 'data')))
      .map((folder) => Number(folder.replace('block-', '')))
      .filter(Boolean)
  );
  for (const file of await readdir(ROUNDS))
    for (const { block } of (await readJson<Round>(path.join(ROUNDS, file)))
      .houses)
      seen.add(block);
  const db = new DatabaseSync(process.env.STREET_VIEW_DB!, { readOnly: true });
  const blocks = db
    .prepare(
      `SELECT DISTINCT block FROM photos WHERE borough = 'Manhattan'
        AND collection = '1940' AND block > 0 AND NOT is_outtake
        ORDER BY random()`
    )
    .all()
    .map(({ block }) => Number(block))
    .filter((block) => !seen.has(block))
    .slice(0, count);
  const onBlock = db.prepare(
    `SELECT identifier, lot, address, street_name AS street FROM photos
      WHERE borough = 'Manhattan' AND collection = '1940' AND block = ?
      AND NOT is_outtake ORDER BY lot, identifier`
  );
  return Promise.all(
    blocks.map(async (block): Promise<House> => {
      const all = onBlock.all(block) as {
        identifier: string;
        lot: number;
        address: string | null;
        street: string | null;
      }[];
      const own = all[Math.floor(Math.random() * all.length)]!;
      const near = all
        .filter(({ lot, street }) => lot !== own.lot && street === own.street)
        .sort((a, b) => Math.abs(a.lot - own.lot) - Math.abs(b.lot - own.lot))
        .slice(0, 2);
      return {
        name: `m${block}-${own.lot}`,
        block,
        lot: own.lot,
        address: own.address ?? own.street ?? 'no address',
        photos: [own, ...near].map(({ identifier }) => identifier),
        record: await cityRecord(block, own.lot),
      };
    })
  );
};

const state: Round = existsSync(roundFile)
  ? await readJson<Round>(roundFile)
  : {
      round,
      budget: Number(values.budget),
      houses: await draw(Number(values.lots)),
    };
const save = () => writeJson(roundFile, state);
await save();
for (const id of state.houses.flatMap(({ photos }) => photos))
  await downloadPhoto(id);

type Order = {
  name: string;
  building: boolean;
  example: string | null;
  width: number;
  floors: number;
  what: string;
};

const giveOrders = async () => {
  if (!existsSync(path.join(FACTORY, 'jobs', `${round}.json`)))
    await must('python3', [
      'factory/survey.py',
      '--foreman',
      round,
      `Buildings from all over Manhattan, one photo each, in this order:\n${state.houses.map(({ name, address, record }) => `${name}: ${address}; ${record}`).join('\n')}`,
      ...state.houses.map(({ photos }) => photos[0]!),
    ]);
  return jsonIn<{ houses: Order[] }>(await hire('foreman', round, 0.3)).houses;
};

const build = async (house: House, order: Order | undefined) => {
  const { name, address, photos } = house;
  const fail = (step: Step, fault: string) => {
    house.end = 'failed';
    (house.faults ??= []).push({ step, fault });
  };
  if (!order) return fail('foreman', 'gave no order for this lot');
  if (!order.building) {
    house.end = 'nothing to build';
    return;
  }
  house.scratch = !order.example;
  let step: Step = 'surveyor';
  try {
    await must('python3', [
      'factory/survey.py',
      name,
      address,
      String(order.width),
      `${order.floors} floors; ${order.what}`,
      ...photos,
    ]);
    const survey = jsonIn<{ usable: boolean; remark: string }>(
      await hire('surveyor', `${name}-survey`, 0.35)
    );
    if (!survey.usable)
      return fail('surveyor', `no usable front: ${survey.remark}`);
    if (!existsSync(path.join(FACTORY, 'flat', `${name}.json`)))
      return fail('surveyor', 'did not straighten the front');
    step = 'builder';
    await must('python3', [
      'factory/job.py',
      name,
      order.example ?? 'b621-56',
      order.example ? 'adjust' : 'scratch',
      order.what,
    ]);
    await mkdir(path.join(ROOT, 'trial', name), { recursive: true });
    await hire(
      'builder',
      name,
      order.example ? 0.5 : 1,
      order.example ? 'sonnet' : 'opus'
    );
    if (!existsSync(path.join(ROOT, 'trial', name, 'model.ts')))
      return fail('builder', 'handed over no model');
    step = 'tool';
    if (!existsSync(path.join(VIEWS, `${name}.jpg`)))
      await must('sh', ['factory/look.sh', name]);
    await must('python3', [
      'factory/survey.py',
      '--inspect',
      `${name}-check`,
      '',
      name,
    ]);
    const { houses } = jsonIn<{
      houses: { pass: boolean; faults: { step: Step; fault: string }[] }[];
    }>(await hire('inspector', `${name}-check`, 0.15));
    house.end = houses[0]!.pass ? 'passed' : 'failed';
    house.faults = houses[0]!.faults;
  } catch (error) {
    if (error instanceof NoMoney) throw error;
    fail(step, (error as Error).message);
  }
};

let stopped = false;
try {
  const orders = await giveOrders();
  const waiting = state.houses.filter(({ end }) => !end);
  // The other worker finishes its house when one runs out of money.
  const ends = await Promise.allSettled(
    Array.from({ length: AT_ONCE }, async () => {
      for (let house = waiting.shift(); house; house = waiting.shift()) {
        const { name } = house;
        await build(
          house,
          orders.find((order) => order.name === name)
        );
        await save();
        console.log(`${name}: ${house.end}`);
      }
    })
  );
  for (const one of ends) if (one.status === 'rejected') throw one.reason;
} catch (error) {
  if (!(error instanceof NoMoney)) throw error;
  stopped = true;
  console.log(`Stopped: ${error.message.trim().split('\n').at(-1)}`);
}

const built = state.houses.filter(
  ({ end }) => end === 'passed' || end === 'failed'
);
const passed = built.filter(({ end }) => end === 'passed');
type Paid = { batch: string; role: string; dollars: number };
const paid = async () =>
  (await readFile(path.join(FACTORY, 'ledger.jsonl'), 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Paid)
    .filter(({ batch }) => batch === round);
const sum = (entries: Paid[]) =>
  Number(entries.reduce((total, { dollars }) => total + dollars, 0).toFixed(2));
const setScore = async () => {
  const entries = await paid();
  const making = sum(
    entries.filter(({ role }) => role !== 'teacher' && role !== 'librarian')
  );
  const steps = built.flatMap(({ faults }) => faults ?? []);
  state.score = {
    built: built.length,
    passedFirstTime: passed.length,
    share: built.length ? passed.length / built.length : 0,
    notReached: state.houses.filter(({ end }) => !end).length,
    dollarsPerBuilding: built.length
      ? Number((making / built.length).toFixed(2))
      : null,
    dollarsInAll: sum(entries),
    faultsByStep: Object.fromEntries(
      ['foreman', 'surveyor', 'builder', 'tool'].map((step) => [
        step,
        steps.filter((fault) => fault.step === step).length,
      ])
    ),
  };
  await save();
};
await setScore();

const picturesOf = (houses: House[]) =>
  houses
    .flatMap(({ name }) => [
      path.join(FACTORY, 'flat', `${name}.jpg`),
      path.join(VIEWS, `${name}.jpg`),
    ])
    .filter((file) => existsSync(file));

/** The teacher changes the roles; the next round shows if that helped. */
const teach = async () => {
  const lessons = existsSync(LESSONS) ? await readJson<Lesson[]>(LESSONS) : [];
  if (built.length === 0 || lessons.some((one) => one.round === round)) return;
  const roles = await Promise.all(
    TAUGHT.map(
      async (role) =>
        `=== ${role} ===\n${await readFile(path.join(HERE, 'roles', `${role}.md`), 'utf8')}`
    )
  );
  const before = await Promise.all(
    (await readdir(ROUNDS))
      .filter((file) => file !== `${round}.json`)
      .map(async (file) => readJson<Round>(path.join(ROUNDS, file)))
  );
  const task = [
    ...roles,
    `Earlier rounds, by score: ${JSON.stringify(before.map(({ round: name, score }) => ({ name, score })))}`,
    `Earlier lessons: ${JSON.stringify(lessons)}`,
    `This round, by score: ${JSON.stringify(state.score)}`,
    `Its houses: ${JSON.stringify(built.map(({ name, end, scratch, faults }) => ({ name, end, scratch, faults })))}`,
    'The pictures show houses that failed, two each: the photo with its straightened front, then the sheet with the model.',
  ].join('\n\n');
  await writeJson(path.join(FACTORY, 'jobs', `${round}-lesson.json`), {
    task,
    images: picturesOf(built.filter(({ end }) => end === 'failed')).slice(0, 8),
  });
  const { changes, tools } = jsonIn<{
    changes: { role: string; why: string; text: string }[];
    tools: string[];
  }>(await hire('teacher', `${round}-lesson`, 0.45));
  for (const { role, why, text } of changes) {
    const file = path.join(HERE, 'roles', `${role}.md`);
    const old = TAUGHT.includes(role) ? await readFile(file, 'utf8') : '';
    const isFit =
      text.length > old.length / 2 && text.length < old.length * MOST_GROWTH;
    if (isFit) await writeFile(file, `${text.trim()}\n`);
    lessons.push({ round, role, why: isFit ? why : `NOT TAKEN: ${why}` });
  }
  for (const why of tools) lessons.push({ round, role: 'tool', why });
  await writeJson(LESSONS, lessons);
};

type Example = { name: string; street: string; is: string; file: string };
const stock = async () => {
  if (passed.length === 0) return;
  const library = await readJson<Example[]>(LIBRARY);
  await writeJson(path.join(FACTORY, 'jobs', `${round}-library.json`), {
    task: `The first ${passed.length} pictures are the houses that passed: ${passed.map(({ name }) => name).join(', ')}. The last picture is the library:\n${library.map(({ name, is }) => `${name}: ${is}`).join('\n')}`,
    images: [
      ...passed.map(({ name }) => path.join(VIEWS, `${name}.jpg`)),
      path.join(FACTORY, 'img/library.jpg'),
    ],
  });
  const { add } = jsonIn<{ add: { name: string; is: string }[] }>(
    await hire('librarian', `${round}-library`, 0.15)
  );
  for (const { name, is } of add) {
    const house = passed.find((one) => one.name === name);
    if (house && !library.some((one) => one.name === name))
      library.push({
        name,
        street: house.address,
        is,
        file: `trial/${name}/model.ts`,
      });
  }
  await writeJson(LIBRARY, library);
};

/** Every house of the round beside its photo, for the owner to judge. */
const showAll = async () => {
  const rows = built
    .map(({ name }) => path.join(VIEWS, `${name}.jpg`))
    .filter((file) => existsSync(file));
  await mkdir(path.join(FACTORY, 'rounds'), { recursive: true });
  for (const file of rows)
    await copyFile(
      file,
      path.join(FACTORY, 'rounds', `${round}-${path.basename(file)}`)
    );
  if (rows.length === 0) return;
  const small = await Promise.all(
    rows.map((file) =>
      sharp(file)
        .extract({ left: 0, top: 0, width: 1280, height: 640 })
        .toBuffer()
    )
  );
  await sharp({
    create: {
      width: 1280,
      height: 640 * small.length,
      channels: 3,
      background: '#000',
    },
  })
    .composite(small.map((input, i) => ({ input, left: 0, top: 640 * i })))
    .jpeg({ quality: 85 })
    .toFile(path.join(FACTORY, 'rounds', `${round}.jpg`));
};

await showAll();
budget += FOR_LEARNING;
if (!stopped || built.length > 0) {
  await teach();
  await stock();
  await setScore();
}
console.log(JSON.stringify(state.score, null, 1));
