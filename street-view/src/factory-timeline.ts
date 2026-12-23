// Shows who worked when: node src/factory-timeline.ts --transcripts FOLDER
// See process/see-the-work.md.
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { page } from './factoryPage.ts';
import {
  commandKind,
  costOf,
  helperTask,
  lanes,
  sizeOf,
  type Span,
  type Tokens,
  type Worker,
} from './factoryStats.ts';
import { summarize } from './factorySummary.ts';
import { usageLogFile } from './paths.ts';

/** A call cannot have taken longer; a longer wait was for something else. */
const LONGEST_CALL = 600;

const { values } = parseArgs({
  options: {
    usage: { type: 'string', default: usageLogFile },
    transcripts: { type: 'string' },
    html: { type: 'string', default: 'timeline.html' },
    json: { type: 'string', default: 'timeline.json' },
  },
});

const workers: Worker[] = [];
const spans: Span[] = [];
/** Failed and all first attempts of the scripts, by task and model. */
const firstTries: Record<string, { all: number; failed: number }> = {};
const items: Record<string, Set<string>> = {};

const addWorker = (worker: Omit<Worker, 'id'>) =>
  workers.push({ id: workers.length, ...worker }) - 1;

type Block = {
  type: string;
  id?: string;
  name?: string;
  input?: { command?: string };
  tool_use_id?: string;
};

type Line = {
  type: string;
  timestamp?: string;
  message?: {
    id?: string;
    model?: string;
    content?: string | Block[];
    usage?: {
      input_tokens: number;
      output_tokens: number;
      cache_read_input_tokens?: number;
      cache_creation_input_tokens?: number;
      cache_creation?: {
        ephemeral_5m_input_tokens?: number;
        ephemeral_1h_input_tokens?: number;
      };
    };
  };
};

/** Only times, model, tokens and tool names leave this function. */
const readTranscript = async (file: string, worker: number) => {
  const calls = new Map<
    string,
    { start: number; end: number; model: string; tokens: Tokens }
  >();
  const open = new Map<string, { start: number; label: string }>();
  let before: number | undefined;
  let lastResult = 0;
  const lines = createInterface({ input: createReadStream(file) });
  for await (const text of lines) {
    let line: Line;
    try {
      line = JSON.parse(text) as Line;
    } catch {
      continue; // the last line of a running session may be half written
    }
    if (!line.timestamp) continue;
    const at = Date.parse(line.timestamp) / 1000;
    const { message } = line;
    const blocks = Array.isArray(message?.content) ? message.content : [];
    if (
      line.type === 'assistant' &&
      message?.id &&
      message.usage &&
      sizeOf(message.model ?? '') !== 'other'
    ) {
      const usage = message.usage;
      const write = usage.cache_creation_input_tokens ?? 0;
      const write1h = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
      // One message spans several lines: its tokens count once.
      calls.set(message.id, {
        start:
          calls.get(message.id)?.start ??
          Math.max(before ?? at, at - LONGEST_CALL),
        end: at,
        model: message.model!,
        tokens: {
          input: usage.input_tokens,
          write5m: write - write1h,
          write1h,
          read: usage.cache_read_input_tokens ?? 0,
          output: usage.output_tokens,
        },
      });
    }
    for (const block of blocks) {
      if (block.type === 'tool_use' && block.id && block.name) {
        // Waiting for a helper is not work of its own.
        if (block.name === 'Agent') continue;
        const name = block.name.split('__').at(-1)!;
        const label =
          name === 'Bash'
            ? `shell: ${commandKind(block.input?.command ?? '')}`
            : name;
        open.set(block.id, { start: at, label });
      }
      const call = block.tool_use_id && open.get(block.tool_use_id);
      if (block.type === 'tool_result' && call) {
        spans.push({
          worker,
          // Tools asked for together can wait for each other: a tool's time
          // starts when the one before it has answered.
          start: Math.max(call.start, Math.min(lastResult, at)),
          end: at,
          what: 'tool',
          size: workers[worker]!.size,
          label: call.label,
        });
        open.delete(block.tool_use_id!);
        lastResult = at;
      }
    }
    before = at;
  }
  const sizes = new Map<string, number>();
  for (const { start, end, model, tokens } of calls.values()) {
    const size = sizeOf(model);
    sizes.set(size, (sizes.get(size) ?? 0) + 1);
    spans.push({
      worker,
      start,
      end,
      what: 'model',
      size,
      label: 'model call',
      tokens,
      cost: costOf(size, tokens),
    });
  }
  // The model that made most of the calls names the worker.
  const size = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0];
  const own = spans.filter((span) => span.worker === worker);
  workers[worker]!.size = (size ?? 'other') as Worker['size'];
  for (const span of own)
    if (span.what === 'tool') span.size = workers[worker]!.size;
};

const readTranscripts = async (folder: string) => {
  const all = await readdir(folder, { recursive: true });
  const logs = all.filter((name) => name.endsWith('.jsonl'));
  const leads = logs.filter((name) => !name.includes(path.sep)).sort();
  for (const [index, name] of leads.entries()) {
    const worker = addWorker({
      kind: 'lead',
      name: leads.length > 1 ? `Lead agent ${index + 1}` : 'Lead agent',
      task: 'Lead: plan, hand out, check',
      size: 'other',
    });
    await readTranscript(path.join(folder, name), worker);
  }
  for (const name of logs.filter(
    (n) => n.split(path.sep).at(-2) === 'subagents'
  )) {
    const file = path.join(folder, name);
    const metaFile = file.replace(/\.jsonl$/, '.meta.json');
    const meta = existsSync(metaFile)
      ? (JSON.parse(await readFile(metaFile, 'utf8')) as {
          description?: string;
          agentType?: string;
        })
      : {};
    const title = meta.description ?? 'Helper without a title';
    const worker = addWorker({
      kind: 'helper',
      name: title,
      task: helperTask(title, meta.agentType ?? ''),
      size: 'other',
    });
    await readTranscript(file, worker);
  }
};

type UsageLine = {
  purpose: string;
  identifier: string;
  models: string[];
  attempt: number;
  valid: boolean;
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
  seconds: number;
  /** When the call ended: askClaude.ts writes it once the answer is in. */
  at: string;
};

const readUsage = async (file: string) => {
  const calls = (await readFile(file, 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((text) => {
      const call = JSON.parse(text) as UsageLine;
      const end = Date.parse(call.at) / 1000;
      const size = sizeOf(call.models[0] ?? '');
      // The log does not say how long the cache holds; 5 minutes is assumed.
      const tokens = {
        input: call.input,
        write5m: call.cacheWrite,
        write1h: 0,
        read: call.cacheRead,
        output: call.output,
      };
      return { ...call, start: end - call.seconds, end, size, tokens };
    });
  for (const [index, lane] of lanes(calls).entries()) {
    const worker = addWorker({
      kind: 'script',
      name: `Script calls ${index + 1}`,
      task: 'Scripts',
      size: 'other',
    });
    for (const call of lane) {
      const task = `Script: ${call.purpose}`;
      const key = `${task}|${call.size}`;
      (items[key] ??= new Set()).add(call.identifier);
      if (call.attempt === 1) {
        const tries = (firstTries[key] ??= { all: 0, failed: 0 });
        tries.all += 1;
        if (!call.valid) tries.failed += 1;
      }
      spans.push({
        worker,
        start: call.start,
        end: call.end,
        what: 'model',
        size: call.size,
        label: task,
        tokens: call.tokens,
        cost: costOf(call.size, call.tokens),
      });
    }
  }
};

if (values.transcripts) await readTranscripts(values.transcripts);
await readUsage(values.usage);

const summary = summarize(
  workers,
  spans,
  firstTries,
  Object.fromEntries(Object.entries(items).map(([key, set]) => [key, set.size]))
);
const data = {
  workers,
  labels: [...new Set(spans.map((span) => span.label))],
  spans: [] as number[][],
  summary,
};
data.spans = spans
  .toSorted((a, b) => a.start - b.start)
  .map((span) => [
    span.worker,
    Math.round(span.start * 10) / 10,
    Math.round(span.end * 10) / 10,
    span.what === 'model' ? 1 : 0,
    ['large', 'medium', 'small', 'other'].indexOf(span.size),
    data.labels.indexOf(span.label),
    ...(span.tokens
      ? [
          span.tokens.input + span.tokens.write5m + span.tokens.write1h,
          span.tokens.read,
          span.tokens.output,
          Math.round(span.cost! * 1e5) / 1e5,
        ]
      : []),
  ]);

const json = JSON.stringify(data);
// Type stripping leaves plain JavaScript, so the function can go in as text.
const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Factory timeline</title>
<meta name="claude:search" content="A timeline, or flame graph, of the agents and scripts that build the 1940 street view: who worked when, on which size of model, waiting times and list-price cost. Zoom and drag to look closer.">
<body>
<script>
(${page.toString()})(${json.replaceAll('<', '\\u003c')});
</script>
</body>
</html>
`;
for (const [file, content] of [
  [values.json, json],
  [values.html, html],
] as const) {
  await mkdir(path.dirname(path.resolve(file)), { recursive: true });
  await writeFile(file, content);
}
console.log(JSON.stringify(summary, null, 1));
