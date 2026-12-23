// The few numbers, the tables and the facts at the top of the timeline.
import {
  alone,
  length,
  overlap,
  union,
  type Interval,
  type Size,
  type Span,
  type Worker,
} from './factoryStats.ts';

export const SIZE_NAMES: Record<Size, string> = {
  large: 'Large (Opus)',
  medium: 'Medium (Sonnet)',
  small: 'Small (Haiku)',
  other: 'Unknown',
};

const sumOf = <T>(list: T[], value: (item: T) => number) =>
  list.reduce((total, item) => total + value(item), 0);

const busy = (spans: Span[]) =>
  union(spans.map((s): Interval => [s.start, s.end]));

const totals = (spans: Span[]) => {
  const calls = spans.filter((s) => s.what === 'model');
  return {
    calls: calls.length,
    input: sumOf(
      calls,
      (s) => s.tokens!.input + s.tokens!.write5m + s.tokens!.write1h
    ),
    read: sumOf(calls, (s) => s.tokens!.read),
    output: sumOf(calls, (s) => s.tokens!.output),
    cost: sumOf(calls, (s) => s.cost!),
    readCost: sumOf(
      calls,
      (s) =>
        (s.tokens!.read *
          { large: 0.2, medium: 0.1, small: 0.01, other: 0 }[s.size]) /
        1e6
    ),
  };
};

export const summarize = (
  workers: Worker[],
  spans: Span[],
  firstTries: Record<string, { all: number; failed: number }>,
  items: Record<string, number>
) => {
  const byWorker = Map.groupBy(spans, (s) => s.worker);
  const of = (kinds: Worker['kind'][]) =>
    workers
      .filter((w) => kinds.includes(w.kind))
      .map((w) => busy(byWorker.get(w.id) ?? []));
  const all = overlap(of(['lead', 'helper', 'script']));
  const agents = overlap(of(['lead', 'helper']));
  const lead = union(of(['lead']).flat());
  const others = union(of(['helper', 'script']).flat());
  // Helpers that only read a web page are part of a tool, not handed-out jobs.
  const firstHelper = Math.min(
    ...workers
      .filter((w) => w.kind === 'helper' && !w.task.endsWith('web pages'))
      .flatMap((w) => (byWorker.get(w.id) ?? []).map((span) => span.start))
  );
  const leadAlone = lead.length ? alone(lead, others) : 0;
  const since = (list: Interval[]) =>
    list
      .filter(([, end]) => end > firstHelper)
      .map(([start, end]): Interval => [Math.max(start, firstHelper), end]);
  const total = totals(spans);

  const models = [...Map.groupBy(spans, (s) => s.size)]
    .map(([size, list]) => ({ model: SIZE_NAMES[size], ...totals(list) }))
    .filter((row) => row.calls > 0)
    .sort((a, b) => b.cost - a.cost);

  // Scripts by the call's purpose, agents by the kind of job they had.
  const groups = Map.groupBy(spans, (s) => {
    const worker = workers[s.worker]!;
    return `${worker.kind === 'script' ? s.label : worker.task}|${worker.kind === 'script' ? s.size : worker.size}`;
  });
  const tasks = [...groups]
    .map(([key, list]) => {
      const [task, size] = key.split('|') as [string, Size];
      const jobs = new Set(list.map((s) => s.worker)).size;
      const count = items[key] ?? (task.startsWith('Helper') ? jobs : 0);
      const t = totals(list);
      const seconds = sumOf(
        [...Map.groupBy(list, (s) => s.worker).values()],
        (own) => length(busy(own))
      );
      const tries = firstTries[key];
      return {
        task,
        model: SIZE_NAMES[size],
        calls: t.calls,
        minutes: seconds / 60,
        output: t.output,
        cost: t.cost,
        items: count,
        item: items[key] ? 'photo' : 'job',
        costPerItem: count ? t.cost / count : null,
        failed: tries ? tries.failed / tries.all : null,
      };
    })
    .sort((a, b) => b.cost - a.cost);

  const jobs = workers
    .filter((w) => w.kind !== 'script')
    .map((w) => {
      const list = byWorker.get(w.id) ?? [];
      const times = busy(list);
      const t = totals(list);
      return {
        worker: w.id,
        name: w.name,
        model: SIZE_NAMES[w.size],
        start: times[0]?.[0] ?? 0,
        minutes: length(times) / 60,
        calls: t.calls,
        output: t.output,
        cost: t.cost,
      };
    })
    .sort((a, b) => a.start - b.start);

  const plain = (label: string) =>
    label === 'shell: waiting'
      ? 'Waiting with a timer'
      : label === 'shell: other'
        ? 'Other commands'
        : label.startsWith('shell: ')
          ? `Command: ${label.slice(7)}`
          : `Tool: ${label}`;
  const activities = [
    ...Map.groupBy(
      spans.filter((s) => workers[s.worker]!.kind !== 'script'),
      (s) =>
        s.what === 'model' ? 'Model thinking and writing' : plain(s.label)
    ),
  ]
    .map(([name, list]) => ({
      name,
      hours: sumOf(list, (s) => s.end - s.start) / 3600,
    }))
    .sort((a, b) => b.hours - a.hours);

  const percent = (part: number, whole: number) =>
    `${Math.round((100 * part) / (whole || 1))}%`;
  const money = (value: number) => `$${value.toFixed(value < 10 ? 2 : 0)}`;
  const facts: string[] = [];
  const large = models.find((m) => m.model === SIZE_NAMES.large);
  if (large)
    facts.push(
      `The largest model made ${percent(large.calls, total.calls)} of the calls and ${percent(large.cost, total.cost)} of the list-price cost.`
    );
  for (const row of tasks)
    if (row.model === SIZE_NAMES.large && row.calls >= 100)
      facts.push(
        `"${row.task}" ran on the largest model: ${row.calls.toLocaleString('en')} calls, ${money(row.cost)}${row.costPerItem && row.items > 1 ? `, ${money(row.costPerItem)} a ${row.item}` : ''}. Worth asking whether a smaller model would do.`
      );
  facts.push(
    `${percent(total.readCost, total.cost)} of the cost is models reading their own earlier conversation again. Short jobs with fresh agents keep this low.`
  );
  facts.push(
    `For ${percent(all.one, all.running)} of the working time only one worker was running.`
  );
  const wait = activities.find((a) => a.name.startsWith('Command: '));
  const slept = activities.find((a) => a.name === 'Waiting with a timer');
  if (slept && slept.hours >= 0.5)
    facts.push(
      `Agents spent ${slept.hours.toFixed(1)} hours, added together, only waiting with a timer for something to finish.`
    );
  if (wait)
    facts.push(
      `The longest wait for a program was "${wait.name.slice(9)}": ${wait.hours.toFixed(1)} hours, added over all agents, including waits for a turn on the shared machine.`
    );
  // Trials and comparisons of models are meant to show failures.
  const reading = tasks.filter(
    (t) => t.task.startsWith('Script:') && !/trial|evaluation/.test(t.task)
  );
  const onLarge = sumOf(
    reading.filter((t) => t.model === SIZE_NAMES.large),
    (t) => t.calls
  );
  if (reading.length)
    facts.push(
      `The scripts that read the photos made ${sumOf(reading, (t) => t.calls).toLocaleString('en')} calls for ${money(sumOf(reading, (t) => t.cost))}, ${onLarge ? `${onLarge} of them` : 'none'} on the largest model.`
    );
  for (const row of reading)
    if (row.failed !== null && row.failed >= 0.03)
      facts.push(
        `"${row.task}" on ${row.model}: ${percent(row.failed, 1)} of first answers could not be used.`
      );

  return {
    from: Math.min(...spans.map((s) => s.start)),
    to: Math.max(...spans.map((s) => s.end)),
    running: all.running,
    average: all.average,
    most: all.most,
    agentAverage: agents.average,
    agentMost: agents.most,
    leadAlone,
    leadAloneShare: all.running ? leadAlone / all.running : 0,
    leadAloneSinceHelpers: Number.isFinite(firstHelper)
      ? alone(since(lead), since(others)) /
        (length(since(union([...lead, ...others]))) || 1)
      : null,
    helpers: workers.filter((w) => w.kind === 'helper').length,
    scriptLanes: workers.filter((w) => w.kind === 'script').length,
    total,
    models,
    tasks,
    jobs,
    activities,
    facts,
  };
};

export type Summary = ReturnType<typeof summarize>;
