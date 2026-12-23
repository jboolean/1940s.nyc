import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { z } from 'zod';
import {
  CallRefusedError,
  claudeArgs,
  jpegBlock,
  keepAnswer,
  parseAnswer,
  type ClaudeResult,
} from './askClaude.ts';

type Question<T> = {
  purpose: string;
  text: string;
  jpegs?: Buffer[];
  answer: z.ZodType<T>;
  /** For the log: the prompt that this question comes from. */
  prompt?: string;
};

/**
 * One conversation about one photo. The photo is sent once, and each question
 * builds on the answers before it. A broken answer is asked for once more, in
 * the same conversation.
 */
export const converse = (
  reader: { model: string; effort: string },
  systemPrompt: string,
  identifier: string,
  size: number
) => {
  const child = spawn(
    'claude',
    claudeArgs(reader.model, reader.effort, systemPrompt),
    { stdio: ['pipe', 'pipe', 'inherit'] }
  );
  const lines = createInterface({ input: child.stdout })[
    Symbol.asyncIterator
  ]();
  const say = async (text: string, jpegs: Buffer[]) => {
    child.stdin.write(
      JSON.stringify({
        type: 'user',
        message: {
          role: 'user',
          content: [...jpegs.map(jpegBlock), { type: 'text', text }],
        },
      }) + '\n'
    );
    for (;;) {
      const { value, done } = await lines.next();
      if (done) throw new CallRefusedError('claude ended without an answer');
      if (!value) continue;
      const message = JSON.parse(value) as ClaudeResult | { type: 'other' };
      if (message.type !== 'result') continue;
      if (message.is_error) throw new CallRefusedError(message.result);
      return message;
    }
  };
  return {
    ask: async <T>({
      purpose,
      text,
      jpegs = [],
      answer,
      prompt = text,
    }: Question<T>): Promise<T | null> => {
      let next = text;
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const result = await say(next, attempt === 1 ? jpegs : []);
        const parsed = parseAnswer(answer, result.result);
        await keepAnswer(
          { ...reader, log: { purpose, identifier, size } },
          { prompt, context: next === prompt ? '' : next, attempt },
          result,
          parsed?.success ?? false
        );
        if (parsed?.success) return parsed.data;
        const why = parsed?.error
          ? z.prettifyError(parsed.error).slice(0, 600)
          : 'it is not one JSON object';
        console.error(`${identifier}, ${purpose}: ${why}`);
        next = `That answer cannot be used: ${why}\nGive the whole answer again, as one JSON object and nothing else.`;
      }
      return null;
    },
    end: () => child.stdin.end(),
  };
};
