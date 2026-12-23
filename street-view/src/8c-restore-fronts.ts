import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { blockFromArgs, readJson } from './block.ts';
import { GRID_HEIGHT, GRID_WIDTH } from './camera.ts';
import { readCorrections } from './corrections.ts';
import { flattenFront, readGreyPhoto } from './flattenFront.ts';
import {
  askImageModel,
  type PictureAnswer,
  type PictureRequest,
} from './imageModel.ts';
import {
  promptFile,
  recordsDir,
  restoredImageFile,
  restoredLogFile,
  sceneFile,
  wallsFile,
} from './paths.ts';
import { checkPicture, countPhoto } from './restoreCheck.ts';
import { photoFile } from './photoStore.ts';
import {
  ATTEMPTS,
  DEFAULT_IMAGE_MODEL,
  flatWords,
  judge,
  layOut,
  refusal,
  wallRows,
  wordsOf,
  type Check,
  type Counted,
  type Counts,
  type Restored,
} from './restoreFront.ts';
import { Businesses, readRuns, readWalls, type Wall } from './wallReading.ts';
import type { WallView } from './wallViews.ts';

/*
 * Makes a straight-on picture of a hopeless front with an image model, within
 * a budget, and checks it. Making the request, asking and collecting the
 * answer are apart, so that a batch service can take the asking's place.
 *
 *   node src/8c-restore-fronts.ts 289 289-4-bowery ... --limit 4
 *     [--model <OpenRouter name>] [--max-cost 1] [--attempts 2] [--parallel 1]
 *     [--recheck] [--dry-run]
 */

const PHOTO_SIDE = 1500;

type Faces = {
  faces: {
    key: string;
    width: number;
    height: number;
    views: (WallView & { wall: number; pixels: number; share: number })[];
  }[];
};

type Scene = { buildings: { height: number; fronts: { id: string }[] }[] };

type Sure<T> = { value: T | null; confidence: string };
type LotRecord = {
  reading: {
    building: {
      floors: Sure<number>;
      bays: Sure<number>;
      groundFloor: Sure<string>;
      cornice: Sure<string>;
      windowHead: Sure<string>;
    };
  };
};

/** Everything about one front that the model and the check are told. */
const readFront = async (block: number, id: string) => {
  const { faces } = await readJson<Faces>(wallsFile(block));
  const face = faces.find(({ key }) => key === id);
  if (!face) throw new Error(`${id}: no such front in step 8b's walls`);
  // The view that shows the most of the wall with the most pixels.
  const view = face.views.toSorted(
    (a, b) => b.pixels * b.share - a.pixels * a.share
  )[0];
  if (!view) throw new Error(`${id}: no photo shows it`);
  const scene = await readJson<Scene>(sceneFile(block));
  const height =
    scene.buildings.find(({ fronts }) => fronts.some((one) => one.id === id))
      ?.height ?? face.height;
  const reading = await readWalls(view.identifier);
  const wall = reading?.walls.find((one) => one.id === view.wall);
  if (!reading || !wall) throw new Error(`${id}: the wall was not read`);

  const businesses = (await readRuns(view.identifier))
    .toReversed()
    .flatMap((run) => Businesses.safeParse(run.businesses).data ?? [])
    .at(0)?.businesses;
  const attached = reading.attached.filter((one) => one.wall === wall.id);
  const hanging = attached
    .filter((one) => one.type === 'hanging sign')
    .map((one) => one.text);
  const words = wordsOf([
    ...[
      wall.lettering,
      ...(businesses ?? [])
        .filter((one) => one.wall === wall.id)
        .map((one) => one.lettering),
    ].flatMap((lettering) => flatWords(lettering, hanging)),
    ...attached
      .filter((one) => one.type !== 'hanging sign')
      .map((one) => one.text),
  ]);

  // Front keys begin with the block and the lot.
  const lot = Number(id.split('-')[1]);
  const file = path.join(recordsDir(block), `${lot}.json`);
  const record = existsSync(file) ? await readJson<LotRecord>(file) : null;
  const floors = (await readCorrections(block)).floors?.find(
    (one) => one.lot === lot
  )?.floors;
  return { face, view, height, wall, words, record, floors };
};
type Front = Awaited<ReturnType<typeof readFront>>;

/**
 * The facts as sentences, and the counts to compare answers with. A count is
 * sure if a person corrected it or the reader was certain of it.
 */
const factsOf = ({ record, floors }: Front, counted: Counted) => {
  const building = record?.reading.building;
  const facts: string[] = [];
  const counts: Counts = { storeys: null, columns: null };
  const add = <T>(
    said: Sure<T> | undefined,
    say: (value: T) => string,
    name?: keyof Counts
  ) => {
    if (!said || said.value === null || said.confidence === 'not-visible') {
      return;
    }
    const sure = said.confidence === 'high';
    facts.push(
      sure
        ? `- ${say(said.value)}`
        : `- about ${say(said.value)} (not certain: the photograph goes first)`
    );
    if (name) counts[name] = { value: said.value as number, sure };
  };
  // What was counted in the photo wins over the record.
  const seen = (value: number | null) =>
    value === null ? undefined : { value, confidence: 'high' };
  const sayStoreys = (n: number) => `${n} storeys, the ground floor included`;
  const sayColumns = (n: number) => `${n} window columns`;
  const storeys = floors ? seen(floors) : building?.floors;
  if (counted.storeys === null) add(storeys, sayStoreys, 'storeys');
  else add(seen(counted.storeys), sayStoreys);
  if (counted.columns === null) add(building?.bays, sayColumns, 'columns');
  else add(seen(counted.columns), sayColumns);
  // The record's counts are still kept, to note where they differ.
  if (counted.storeys !== null && storeys?.value) {
    counts.storeys = {
      value: storeys.value,
      sure: storeys.confidence === 'high',
    };
  }
  add(building?.groundFloor, (kind) => `ground floor: ${kind}`);
  add(building?.cornice, (kind) => `cornice: ${kind}`);
  add(building?.windowHead, (kind) => `window heads: ${kind}`);
  return { facts: facts.join('\n') || '- none', counts };
};

/** The photo, cut around the wall's outline. */
const cutPhoto = async (identifier: string, wall: Wall) => {
  const file = photoFile(identifier);
  const { width, height } = await sharp(file).metadata();
  const range = (axis: 0 | 1, size: number, grid: number) => {
    const values = wall.outline.map((point) => (point[axis] / grid) * size);
    const [from, to] = [Math.min(...values), Math.max(...values)];
    const margin = (to - from) * 0.08;
    const start = Math.max(0, Math.floor(from - margin));
    return [start, Math.min(size, Math.ceil(to + margin)) - start] as const;
  };
  const [left, across] = range(0, width, GRID_WIDTH);
  const [top, down] = range(1, height, GRID_HEIGHT);
  const { data: photo, info } = await sharp(file)
    .extract({ left, top, width: across, height: down })
    .resize(PHOTO_SIDE, PHOTO_SIDE, { fit: 'inside' })
    .greyscale()
    .jpeg({ quality: 92 })
    .toBuffer({ resolveWithObject: true });
  // A copy with the wall outlined, so that the counting is of this building.
  const points = wall.outline
    .map(([x, y]) => {
      const u = (x / GRID_WIDTH) * width - left;
      const v = (y / GRID_HEIGHT) * height - top;
      return `${(u / across) * info.width},${(v / down) * info.height}`;
    })
    .join(' ');
  const line = `<svg width="${info.width}" height="${info.height}"><polygon points="${points}" fill="none" stroke="red" stroke-width="3"/></svg>`;
  const marked = await sharp(photo)
    .toColourspace('srgb')
    .composite([{ input: Buffer.from(line) }])
    .jpeg({ quality: 92 })
    .toBuffer();
  return { photo, marked };
};

/** The wall roughly straightened by the camera that step 8b found. */
const drawCanvas = async ({ face, view, height }: Front) => {
  const layout = layOut(face.width, height);
  const { canvas, box } = layout;
  const flat = flattenFront(
    await readGreyPhoto(view.identifier),
    { ...view.pose, height },
    [0, 0, face.width, height],
    box.width,
    box.height
  );
  const jpeg = await sharp({
    create: { ...canvas, channels: 3, background: '#ffffff' },
  })
    .composite([
      {
        input: Buffer.from(flat.data),
        raw: { width: flat.width, height: flat.height, channels: 1 },
        left: box.left,
        top: box.top,
      },
    ])
    .jpeg({ quality: 92 })
    .toBuffer();
  return { ...layout, jpeg };
};

/**
 * All that is needed to ask for a front and to judge what comes back. The
 * photo is counted first, unless that was done before or is not wanted.
 */
const prepare = async (block: number, id: string, known?: Counted) => {
  const front = await readFront(block, id);
  const { photo, marked } = await cutPhoto(front.view.identifier, front.wall);
  const counted = known ??
    (await countPhoto(marked, front.view.identifier)) ?? {
      columns: null,
      storeys: null,
    };
  const { facts, counts } = factsOf(front, counted);
  const layout = await drawCanvas(front);
  const prompt = (await readFile(promptFile('restore-front'), 'utf8'))
    .replace('{{width}}', front.face.width.toFixed(1))
    .replace('{{height}}', front.height.toFixed(1))
    .replace('{{facts}}', facts)
    .replace('{{words}}', front.words.join(', ') || 'none at all');
  const request: PictureRequest = {
    prompt,
    pictures: [photo, layout.jpeg],
    shape: layout.shape,
  };
  return { block, id, front, counted, counts, photo, layout, request };
};
type Job = Awaited<ReturnType<typeof prepare>>;

/**
 * Cuts the box out of the answer and says how much of the border was painted:
 * the model then widened or moved the wall.
 */
const cutBox = async (answer: Buffer, { layout }: Job) => {
  const { canvas, box } = layout;
  const full = await sharp(answer)
    .greyscale()
    .resize(canvas.width, canvas.height, { fit: 'fill' })
    .raw()
    .toBuffer();
  let [painted, border] = [0, 0];
  // A few pixels beside the box are left out, where edges blur.
  const slack = Math.round(canvas.width * 0.01);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (x >= box.left - slack && x < box.left + box.width + slack) continue;
      border += 1;
      if (full[y * canvas.width + x]! < 225) painted += 1;
    }
  }
  const jpeg = await sharp(full, {
    raw: { width: canvas.width, height: canvas.height, channels: 1 },
  })
    .extract(box)
    .jpeg({ quality: 92 })
    .toBuffer();
  return { jpeg, painted: border ? painted / border : 0 };
};

/**
 * The wall alone, filling exactly the front's rectangle: its foot at the lower
 * edge, the top of its cornice at the upper one.
 */
const trimWall = async (cut: Buffer, { front }: Job) => {
  const { data, info } = await sharp(cut)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const [top, bottom] = wallRows(data, info.width, info.height);
  return sharp(cut)
    .extract({ left: 0, top, width: info.width, height: bottom - top })
    .resize(
      Math.round(front.face.width * 100),
      Math.round(front.height * 100),
      { fit: 'fill' }
    )
    .jpeg({ quality: 90 })
    .toBuffer();
};

const WIDENED = 'the wall was widened or moved';

/** What the check says of a wall, and what follows from it. */
const verdict = async (job: Job, wall: Buffer) => {
  const { counts, counted, photo, front } = job;
  let checks: Check | null = null;
  try {
    checks = await checkPicture(photo, wall, front.view.identifier);
  } catch (error) {
    const problems = [`the check failed: ${(error as Error).message}`];
    return { checks, problems, notes: [] };
  }
  return checks
    ? { checks, ...judge(checks, counts, front.words, counted) }
    : { checks, problems: ['the check gave no answer'], notes: [] };
};

/** Keeps, checks and logs an answer, however it was fetched. */
const collect = async (
  job: Job,
  { cost, image }: PictureAnswer,
  model: string,
  attempt: number
): Promise<Restored> => {
  const { block, id, front } = job;
  let checks: Check | null = null;
  let problems = ['no picture came back'];
  let notes: string[] = [];
  let wall: Buffer | null = null;
  // The money is spent: whatever fails from here on, the line is written.
  try {
    if (image) {
      const cut = await cutBox(image, job);
      await mkdir(path.dirname(restoredImageFile(id)), { recursive: true });
      await sharp(cut.jpeg).toFile(restoredImageFile(id, attempt));
      wall = await trimWall(cut.jpeg, job);
      ({ checks, problems, notes } = await verdict(job, wall));
      if (cut.painted > 0.08) problems.push(WIDENED);
    }
  } catch (error) {
    problems = [`the answer could not be used: ${(error as Error).message}`];
  }
  const line: Restored = {
    at: new Date().toISOString(),
    block,
    front: id,
    photo: front.view.identifier,
    model,
    attempt,
    cost,
    counted: job.counted,
    checks,
    problems,
    notes,
    accepted: problems.length === 0,
    partlyInvented: true,
  };
  await appendFile(restoredLogFile, JSON.stringify(line) + '\n');
  if (line.accepted && wall) await writeFile(restoredImageFile(id), wall);
  return line;
};

const readLog = async (): Promise<Restored[]> =>
  existsSync(restoredLogFile)
    ? (await readFile(restoredLogFile, 'utf8'))
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as Restored)
    : [];

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    model: { type: 'string', default: DEFAULT_IMAGE_MODEL },
    /** How many fronts of the block may be made so, earlier runs counted. */
    limit: { type: 'string' },
    /** How often a front may be asked for, earlier runs counted. */
    attempts: { type: 'string', default: String(ATTEMPTS) },
    /** How many fronts are made at once. */
    parallel: { type: 'string', default: '1' },
    /** The most that this run may spend, in dollars. */
    'max-cost': { type: 'string', default: '1' },
    /** Saves the pictures that would be sent, and prints the prompt. Free. */
    'dry-run': { type: 'boolean', default: false },
    /** Checks the pictures already made again. No image model is asked. */
    recheck: { type: 'boolean', default: false },
    /** Takes this attempt after all, where a person overrules the check. */
    accept: { type: 'string' },
    why: { type: 'string' },
  },
});
const block = blockFromArgs(positionals);
const ids = positionals.slice(1);
const { model } = values;
const limit = Number(values.limit);
const maxCost = Number(values['max-cost']);
const attempts = Number(values.attempts);
const parallel = Math.max(1, Number(values.parallel) || 1);
if (
  !ids.length ||
  (!values.recheck &&
    !values.accept &&
    !values['dry-run'] &&
    !Number.isInteger(limit)) ||
  !(maxCost > 0)
) {
  throw new Error(
    'Pass a block, the hopeless fronts, and --limit <fronts in the block>'
  );
}

/**
 * Checks the pictures again that were already paid for, and keeps of each
 * front the one that passes with the fewest notes.
 */
const recheck = async () => {
  const log = await readLog();
  for (const id of ids) {
    const lines = log.filter(
      (line) => line.block === block && line.front === id
    );
    if (!lines.length) continue;
    const job = await prepare(
      block,
      id,
      lines.findLast((line) => line.counted)?.counted
    );
    let best: { notes: number; wall: Buffer; attempt: number } | null = null;
    for (const line of lines) {
      const file = restoredImageFile(id, line.attempt);
      if (!existsSync(file)) continue;
      const wall = await trimWall(await readFile(file), job);
      const { checks, problems, notes } = await verdict(job, wall);
      if (line.problems.includes(WIDENED)) problems.push(WIDENED);
      const accepted = problems.length === 0;
      const { counted } = job;
      Object.assign(line, { counted, checks, problems, notes, accepted });
      console.log(
        `${id}: attempt ${line.attempt}, ${accepted ? 'passes' : problems.join('; ')}`
      );
      if (accepted && (!best || notes.length < best.notes)) {
        best = { notes: notes.length, wall, attempt: line.attempt };
      }
    }
    await writeFile(
      restoredLogFile,
      log.map((line) => JSON.stringify(line) + '\n').join('')
    );
    await rm(restoredImageFile(id), { force: true });
    if (best) {
      await writeFile(restoredImageFile(id), best.wall);
      console.log(`${id}: kept attempt ${best.attempt}`);
    }
  }
};

if (values.accept) {
  const [id] = ids;
  if (ids.length !== 1 || !values.why)
    throw new Error('--accept takes one front, and --why the reason');
  const log = await readLog();
  const line = log.findLast(
    ({ front, attempt }) => front === id && attempt === Number(values.accept)
  );
  if (!line) throw new Error(`no attempt ${values.accept} for ${id}`);
  const job = await prepare(block, id!, line.counted);
  const picture = await readFile(restoredImageFile(id!, line.attempt));
  await writeFile(restoredImageFile(id!), await trimWall(picture, job));
  Object.assign(line, { accepted: true, overruled: values.why });
  await writeFile(
    restoredLogFile,
    log.map((entry) => JSON.stringify(entry) + '\n').join('')
  );
  process.exit(0);
}

if (values.recheck) {
  await recheck();
  process.exit(0);
}

if (values['dry-run']) {
  for (const id of ids) {
    const nothing = { columns: null, storeys: null };
    const { request } = await prepare(block, id, nothing);
    await mkdir(path.dirname(restoredImageFile(id)), { recursive: true });
    for (const [index, jpeg] of request.pictures.entries()) {
      await sharp(jpeg).toFile(
        restoredImageFile(id).replace(/jpg$/, `request-${index + 1}.jpg`)
      );
    }
    console.log(`${id}, ${request.shape}\n${request.prompt}`);
  }
  process.exit(0);
}

// The budgets are settled before anything runs beside anything else: which
// fronts may be asked for at all, and before each picture what may be spent.
const admitted: Restored[] = [];
const queue: string[] = [];
for (const id of ids) {
  const log = [...(await readLog()), ...admitted];
  const reason = refusal(log, block, id, model, limit, attempts);
  if (reason) console.log(`${id}: ${reason}`);
  else {
    queue.push(id);
    admitted.push({ block, front: id, model, accepted: false } as Restored);
  }
}

let spent = 0;
let asked = 0;
let dearest = 0.07;

const make = async (id: string) => {
  let job: Job | null = null;
  for (;;) {
    const log = await readLog();
    const reason = refusal(log, block, id, model, limit, attempts);
    if (reason) return console.log(`${id}: ${reason}`);
    job ??= await prepare(block, id);
    if (spent + (asked + 1) * dearest > maxCost) {
      return console.log(`${id}: the run's limit of $${maxCost} is reached`);
    }
    const attempt = log.filter((line) => line.front === id).length + 1;
    asked += 1;
    let answer: PictureAnswer;
    try {
      answer = await askImageModel(model, job.request);
    } finally {
      asked -= 1;
    }
    spent += answer.cost;
    dearest = Math.max(dearest, answer.cost);
    const line = await collect(job, answer, model, attempt);
    console.log(
      `${id}: attempt ${attempt}, $${line.cost.toFixed(3)}, ${line.accepted ? 'accepted' : line.problems.join('; ')}`
    );
    if (line.accepted) return;
  }
};

await Promise.all(
  Array.from({ length: parallel }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      // One front that fails, for want of credit say, leaves the others.
      await make(id).catch((error: Error) =>
        console.log(`${id}: ${error.message}`)
      );
    }
  })
);
console.log(`spent $${spent.toFixed(3)}`);
