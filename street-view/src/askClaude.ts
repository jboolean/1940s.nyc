import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { z } from 'zod';
import { answersFile, usageLogFile } from './paths.ts';

const ATTEMPTS = 2;

export type ClaudeResult = {
  type: 'result';
  is_error: boolean;
  result: string;
  duration_ms: number;
  modelUsage: Record<string, unknown>;
  usage: {
    input_tokens: number;
    cache_creation_input_tokens: number;
    cache_read_input_tokens: number;
    output_tokens: number;
  };
};

/** The call itself was refused, for example at a usage limit. */
export class CallRefusedError extends Error {}

type Job<T> = {
  model: string;
  effort: string;
  systemPrompt: string;
  jpeg: Buffer;
  context: string;
  answer: z.ZodType<T>;
  /** Written to the usage log with the tokens. */
  log: { purpose: string; identifier: string; size: string | number };
};

export const claudeArgs = (
  model: string,
  effort: string,
  systemPrompt: string
) => [
  '--print',
  '--verbose',
  '--input-format=stream-json',
  '--output-format=stream-json',
  `--model=${model}`,
  `--effort=${effort}`,
  `--system-prompt=${systemPrompt}`,
  '--tools=',
  '--safe-mode',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--no-session-persistence',
];

export const jpegBlock = (jpeg: Buffer) => ({
  type: 'image',
  source: {
    type: 'base64',
    media_type: 'image/jpeg',
    data: jpeg.toString('base64'),
  },
});

/**
 * One headless call with the image in the message. The model gets no tools,
 * settings, project files or saved session, which keeps the overhead small.
 */
const call = async <T>({
  model,
  effort,
  systemPrompt,
  jpeg,
  context,
}: Job<T>): Promise<ClaudeResult> => {
  const child = spawn('claude', claudeArgs(model, effort, systemPrompt), {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  child.stdin.end(
    JSON.stringify({
      type: 'user',
      message: {
        role: 'user',
        content: [jpegBlock(jpeg), { type: 'text', text: context }],
      },
    }) + '\n'
  );
  const output = await text(child.stdout);
  const result = output
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as ClaudeResult | { type: 'other' })
    .find((message) => message.type === 'result');
  if (!result || result.is_error) {
    throw new CallRefusedError(result?.result ?? 'claude returned no result');
  }
  return result;
};

export const parseAnswer = <T>(answer: z.ZodType<T>, result: string) => {
  try {
    const json = result.slice(result.indexOf('{'), result.lastIndexOf('}') + 1);
    return answer.safeParse(JSON.parse(json));
  } catch {
    return null;
  }
};

/** Kept before anything is checked or left out: reading again costs money. */
export const keepAnswer = async (
  {
    model,
    effort,
    log,
  }: Pick<Job<unknown>, 'model' | 'effort'> & { log: Job<unknown>['log'] },
  asked: { prompt: string; context: string; attempt: number },
  {
    result,
    usage,
    duration_ms,
    modelUsage,
  }: Pick<ClaudeResult, 'result' | 'usage' | 'duration_ms' | 'modelUsage'>,
  valid: boolean
) => {
  const file = answersFile(log.identifier);
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(
    file,
    JSON.stringify({
      at: new Date().toISOString(),
      purpose: log.purpose,
      reader: `${model}-${effort}`,
      prompt: createHash('sha256')
        .update(asked.prompt)
        .digest('hex')
        .slice(0, 12),
      context: asked.context,
      valid,
      result,
    }) + '\n'
  );
  await appendFile(
    usageLogFile,
    JSON.stringify({
      ...log,
      model,
      effort,
      models: Object.keys(modelUsage),
      attempt: asked.attempt,
      valid,
      input: usage.input_tokens,
      cacheWrite: usage.cache_creation_input_tokens,
      cacheRead: usage.cache_read_input_tokens,
      output: usage.output_tokens,
      seconds: Math.round(duration_ms / 1000),
      at: new Date().toISOString(),
    }) + '\n'
  );
};

/** Asks once more if the answer breaks the schema; null if both do. */
export const askClaude = async <T>(job: Job<T>): Promise<T | null> => {
  const { model, effort, answer, log } = job;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const { result, usage, duration_ms, modelUsage } = await call(job);
    const parsed = parseAnswer(answer, result);
    await keepAnswer(
      { model, effort, log },
      { prompt: job.systemPrompt, context: job.context, attempt },
      { result, usage, duration_ms, modelUsage },
      parsed?.success ?? false
    );
    if (parsed?.success) return parsed.data;
    console.error(
      `${log.identifier}: invalid answer. ${parsed?.error ? z.prettifyError(parsed.error) : result}`
    );
  }
  return null;
};
