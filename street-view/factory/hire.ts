/**
 * Starts one agent of the factory, lets it do one job and ends it.
 * Only climb.ts calls this: node factory/hire.ts <role> <job> --cap <dollars> --roles <folder>
 * The job is $STREET_VIEW_STORE/factory/jobs/<job>.json: { task, images }.
 */
import { spawn } from 'node:child_process';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { parseArgs } from 'node:util';
import { jpegBlock } from '../src/askClaude.ts';
import { STORE_DIR } from '../src/paths.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    cap: { type: 'string' },
    model: { type: 'string', default: 'sonnet' },
    effort: { type: 'string', default: 'low' },
    roles: { type: 'string', default: 'roles' },
  },
});
const [role, job] = positionals;
const cap = Number(values.cap);
if (!role || !job || !(cap > 0)) throw new Error('Pass role, job and --cap');
const FACTORY = path.join(STORE_DIR, 'factory');
const LEDGER = path.join(FACTORY, 'ledger.jsonl');
const batch = process.env.FACTORY_BATCH ?? 'none';
const spent = (await readFile(LEDGER, 'utf8').catch(() => ''))
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line) as { batch: string; dollars: number })
  .filter((entry) => entry.batch === batch)
  .reduce((sum, { dollars }) => sum + dollars, 0);
const budget = Number(process.env.FACTORY_BUDGET ?? 0);
if (spent + cap > budget)
  throw new Error(`${spent.toFixed(2)} of ${budget} spent: no money for this`);

const { task, images = [] } = JSON.parse(
  await readFile(path.join(FACTORY, 'jobs', `${job}.json`), 'utf8')
) as { task: string; images?: string[] };
const prompt = await readFile(
  path.join(import.meta.dirname, values.roles, `${role}.md`),
  'utf8'
);
/** Only a builder touches files, a surveyor looks again; the others answer. */
const [tools, allowed] =
  role === 'builder'
    ? ['Read,Edit,Write,Bash', 'Read,Edit,Write,Bash(sh factory/look.sh *)']
    : role === 'surveyor'
      ? ['Read,Bash', 'Read,Bash(sh factory/flat.sh *)']
      : ['', ''];
const started = Date.now();
const child = spawn(
  'claude',
  [
    '--print',
    '--verbose',
    '--input-format=stream-json',
    '--output-format=stream-json',
    `--model=${values.model}`,
    `--effort=${values.effort}`,
    `--system-prompt=${prompt}`,
    `--tools=${tools}`,
    ...(allowed ? [`--allowedTools=${allowed}`] : []),
    `--max-budget-usd=${cap}`,
    '--permission-mode=acceptEdits',
    '--safe-mode',
    '--strict-mcp-config',
    '--disable-slash-commands',
    '--no-session-persistence',
  ],
  {
    stdio: ['pipe', 'pipe', 'inherit'],
    // The jobs last minutes: a cache kept for an hour costs 60% more to write.
    env: { ...process.env, FORCE_PROMPT_CACHING_5M: '1' },
  }
);
child.stdin.end(
  JSON.stringify({
    type: 'user',
    message: {
      role: 'user',
      content: [
        ...(await Promise.all(
          images.map(async (file) => jpegBlock(await readFile(file)))
        )),
        { type: 'text', text: task },
      ],
    },
  }) + '\n'
);
const output = await text(child.stdout);
await mkdir(path.join(FACTORY, 'done'), { recursive: true });
await writeFile(path.join(FACTORY, 'done', `${role}-${job}.jsonl`), output);
const result = output
  .split('\n')
  .filter(Boolean)
  .map(
    (line) =>
      JSON.parse(line) as {
        type: string;
        result?: string;
        subtype?: string;
        is_error?: boolean;
        total_cost_usd?: number;
        num_turns?: number;
      }
  )
  .findLast(({ type }) => type === 'result');
if (result?.is_error && /limit/i.test(result.result ?? ''))
  throw new Error(`usage limit: ${result.result}`);
const dollars = result?.total_cost_usd ?? cap;
await appendFile(
  LEDGER,
  JSON.stringify({
    batch,
    role,
    job,
    dollars,
    turns: result?.num_turns,
    seconds: Math.round((Date.now() - started) / 1000),
    end: result?.subtype ?? 'no answer',
  }) + '\n'
);
await writeFile(
  path.join(FACTORY, 'done', `${role}-${job}.txt`),
  result?.result ?? ''
);
console.log(`${role} ${job}: $${dollars.toFixed(3)} ${result?.subtype}`);
console.log(result?.result ?? '');
