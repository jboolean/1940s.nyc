// Turns the logs of the factory into spans of work, and counts them.

export type Size = 'large' | 'medium' | 'small' | 'other';

export type Worker = {
  id: number;
  kind: 'lead' | 'helper' | 'script';
  name: string;
  /** The kind of task, for the table. */
  task: string;
  size: Size;
};

export type Span = {
  worker: number;
  /** Seconds since 1970. */
  start: number;
  end: number;
  /** A call of a model, or a wait for a program or a tool. */
  what: 'model' | 'tool';
  size: Size;
  label: string;
  /** Model calls only. */
  tokens?: Tokens;
  cost?: number;
};

export type Tokens = {
  input: number;
  write5m: number;
  write1h: number;
  read: number;
  output: number;
};

export type Interval = [start: number, end: number];

/** Dollars for a million tokens at list price. */
const PRICES: Record<Size, { input: number; output: number; read: number }> = {
  large: { input: 4, output: 20, read: 0.2 },
  medium: { input: 2, output: 10, read: 0.1 },
  small: { input: 0.1, output: 0.5, read: 0.01 },
  other: { input: 0, output: 0, read: 0 },
};

export const sizeOf = (model: string): Size =>
  model.includes('opus')
    ? 'large'
    : model.includes('sonnet')
      ? 'medium'
      : model.includes('haiku')
        ? 'small'
        : 'other';

export const costOf = (size: Size, tokens: Tokens) => {
  const price = PRICES[size];
  return (
    (tokens.input * price.input +
      tokens.write5m * price.input * 1.25 +
      tokens.write1h * price.input * 2 +
      tokens.read * price.read +
      tokens.output * price.output) /
    1e6
  );
};

/** The same time as intervals that do not overlap, in order. */
export const union = (intervals: Interval[]): Interval[] => {
  const merged: Interval[] = [];
  for (const [start, end] of intervals.toSorted((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
};

export const length = (intervals: Interval[]) =>
  intervals.reduce((total, [start, end]) => total + end - start, 0);

/** How many workers ran at each moment. A worker counts once. */
export const levels = (workers: Interval[][]) => {
  const changes = workers
    .flatMap(union)
    .filter(([start, end]) => end > start)
    .flatMap(([start, end]): [number, number][] => [
      [start, 1],
      [end, -1],
    ])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const steps: { start: number; end: number; count: number }[] = [];
  let count = 0;
  let since = 0;
  for (const [at, change] of changes) {
    if (count > 0 && at > since) steps.push({ start: since, end: at, count });
    count += change;
    since = at;
  }
  return steps;
};

/** Over the time in which anything ran. */
export const overlap = (workers: Interval[][]) => {
  const steps = levels(workers);
  const running = steps.reduce((total, s) => total + s.end - s.start, 0);
  const work = steps.reduce((t, s) => t + (s.end - s.start) * s.count, 0);
  return {
    running,
    average: running ? work / running : 0,
    most: steps.reduce((most, s) => Math.max(most, s.count), 0),
    /** Time with exactly one worker. */
    one: steps.reduce((t, s) => t + (s.count === 1 ? s.end - s.start : 0), 0),
  };
};

/** Time in which the first ran and none of the others did. */
export const alone = (first: Interval[], others: Interval[]) =>
  length(union([...first, ...others])) - length(union(others));

/** Spreads calls over as few lanes as were ever in use at once. */
export const lanes = <T extends { start: number; end: number }>(calls: T[]) => {
  const result: T[][] = [];
  for (const call of calls.toSorted((a, b) => a.start - b.start)) {
    const free = result.find((lane) => lane.at(-1)!.end <= call.start);
    if (free) free.push(call);
    else result.push([call]);
  }
  return result;
};

/** A coarse kind of shell command. The command itself is never kept. */
export const commandKind = (command: string) => {
  const runs = (names: string) =>
    new RegExp(`node\\s+(?:\\S+\\s+)*?\\S*(?:${names})[\\w-]*\\.ts`).test(
      command
    );
  if (runs('check-speed')) return 'speed check';
  if (runs('9-build-scene')) return 'build scene';
  if (runs('13-walk')) return 'walk test';
  if (runs('12-take-views|11-compare|shots')) return 'take views';
  if (runs('6-read-photos|8-measure-fronts')) return 'read photos';
  if (
    /npm (run )?(test|lint|typecheck)|\b(tsc|eslint|prettier)\b/.test(command)
  )
    return 'code checks';
  if (/(^|&&|;|\n)\s*git\s/.test(command)) return 'git';
  if (/\bsleep\s+\d/.test(command)) return 'waiting';
  return 'other';
};

export const helperTask = (title: string, agentType: string) =>
  agentType === 'web-fetch'
    ? 'Helper: read web pages'
    : /\btest(er)?\b/i.test(title)
      ? 'Helper: independent test'
      : /trial|proposal|timeline|research/i.test(title)
        ? 'Helper: trial, research or tool'
        : 'Helper: build and fix';
