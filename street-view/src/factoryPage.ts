// The page of the factory timeline. It goes into the HTML file as text, so
// everything it uses is inside this one function.
import type { Worker } from './factoryStats.ts';
import type { Summary } from './factorySummary.ts';

export type PageData = {
  workers: Worker[];
  labels: string[];
  /**
   * worker, start, end, is a model call, size, label, then for model calls
   * tokens in, tokens reread, tokens out and cost
   */
  spans: number[][];
  summary: Summary;
};

export const page = (data: PageData) => {
  const { workers, labels, spans, summary } = data;
  const SIZE = ['Large (Opus)', 'Medium (Sonnet)', 'Small (Haiku)', 'Unknown'];
  const ROW = 20;
  const STRIP = 70;
  const AXIS = 34;
  const IDLE = 600;

  const style = document.createElement('style');
  style.textContent = `
:root { color-scheme: light; --page:#f9f9f9; --surface:#ffffff; --ink:#191919;
  --ink2:#666666; --grid:#e7e7e7; --axis:#c2c2c2; --ring:rgba(11,11,11,.10);
  --s0:#257de0; --s1:#f47230; --s2:#00b894; --s3:#999999; --wait:#b4b4b4; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) {
  color-scheme: dark; --page:#0b0b0b; --surface:#191919; --ink:#efefef;
  --ink2:#9c9c9c; --grid:#303030; --axis:#474747; --ring:rgba(255,255,255,.10);
  --s0:#338ced; --s1:#e76624; --s2:#00a888; --s3:#777777; --wait:#5a5a5a; } }
:root[data-theme="dark"] { color-scheme: dark; --page:#0b0b0b;
  --surface:#191919; --ink:#efefef; --ink2:#9c9c9c; --grid:#303030;
  --axis:#474747; --ring:rgba(255,255,255,.10); --s0:#338ced; --s1:#e76624;
  --s2:#00a888; --s3:#777777; --wait:#5a5a5a; }
body { margin:0; background:var(--page); color:var(--ink);
  font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif; }
main { max-width:1280px; margin:0 auto; padding:20px; }
h1 { font-size:22px; margin:0 0 4px; } h2 { font-size:16px; margin:26px 0 8px; }
p { margin:4px 0; } .dim { color:var(--ink2); }
.card { background:var(--surface); border:1px solid var(--ring);
  border-radius:8px; padding:12px 14px; }
.tiles { display:grid; gap:10px; margin-top:14px;
  grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); }
.tiles b { display:block; font-size:28px; font-weight:600; }
.legend { display:flex; flex-wrap:wrap; gap:6px 18px; align-items:center;
  margin-bottom:8px; }
.key { display:inline-block; width:12px; height:12px; border-radius:3px;
  margin-right:6px; vertical-align:-1px; }
button { font:inherit; color:var(--ink); background:var(--surface);
  border:1px solid var(--axis); border-radius:6px; padding:2px 12px;
  cursor:pointer; }
canvas { display:block; width:100%; cursor:grab; touch-action:none; }
.scroll { overflow-x:auto; }
table { border-collapse:collapse; width:100%; }
th,td { text-align:right; padding:4px 8px; border-bottom:1px solid var(--grid);
  font-variant-numeric:tabular-nums; white-space:nowrap; }
th { color:var(--ink2); font-weight:500; white-space:normal; }
th.text,td.text { text-align:left; }
.bar { display:inline-block; height:10px; border-radius:0 4px 4px 0;
  background:var(--s0); vertical-align:0; }
#tip { position:fixed; pointer-events:none; display:none; max-width:320px;
  background:var(--surface); border:1px solid var(--axis); border-radius:6px;
  padding:6px 10px; font-size:13px; white-space:pre-line; z-index:2; }
ul { margin:0; padding-left:20px; } li { margin:4px 0; }`;
  document.head.append(style);

  const element = (
    tag: string,
    parent: Element,
    text = '',
    className = ''
  ): HTMLElement => {
    const made = document.createElement(tag);
    made.textContent = text;
    if (className) made.className = className;
    parent.append(made);
    return made;
  };
  const main = element('main', document.body);
  const money = (value: number) =>
    `$${value.toFixed(value < 0.1 ? 3 : value < 100 ? 2 : 0)}`;
  const count = (value: number) =>
    value >= 1e6
      ? `${(value / 1e6).toFixed(1)} M`
      : value >= 1e4
        ? `${Math.round(value / 1000)} k`
        : Math.round(value).toLocaleString('en');
  const time = (seconds: number) =>
    seconds >= 3600
      ? `${(seconds / 3600).toFixed(1)} h`
      : seconds >= 60
        ? `${(seconds / 60).toFixed(seconds < 600 ? 1 : 0)} min`
        : `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`;
  const clock = (at: number) =>
    new Date(at * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  const day = (at: number) =>
    new Date(at * 1000).toLocaleDateString('en', {
      month: 'short',
      day: 'numeric',
    });
  const percent = (share: number) => `${Math.round(share * 100)}%`;

  element('h1', main, 'The factory at work');
  element(
    'p',
    main,
    `${day(summary.from)} ${clock(summary.from)} to ${day(summary.to)} ${clock(summary.to)}. One lead agent, ${summary.helpers} helper agents, and the scripts that read the photos.`,
    'dim'
  );
  element(
    'p',
    main,
    'Costs are list prices for the tokens used, not your bill: the work runs on a subscription.',
    'dim'
  );

  const tiles = element('div', main, '', 'tiles');
  const tile = (title: string, value: string, note: string) => {
    const card = element('div', tiles, '', 'card');
    element('div', card, title, 'dim');
    element('b', card, value);
    element('div', card, note, 'dim');
  };
  tile(
    'Workers at the same time',
    `${summary.average.toFixed(1)} on average`,
    `At most ${summary.most}. A worker is an agent or one script call. Agents alone: ${summary.agentAverage.toFixed(1)} on average, at most ${summary.agentMost}.`
  );
  tile(
    'Time with anything running',
    time(summary.running),
    `Out of ${time(summary.to - summary.from)} from start to end.`
  );
  tile(
    'Lead agent working alone',
    percent(summary.leadAloneShare),
    `${time(summary.leadAlone)} of the working time.${summary.leadAloneSinceHelpers === null ? '' : ` Since the first helper started on a job: ${percent(summary.leadAloneSinceHelpers)}.`}`
  );
  tile(
    'List-price cost',
    money(summary.total.cost),
    `${count(summary.total.calls)} model calls, ${count(summary.total.output)} tokens written, ${count(summary.total.read + summary.total.input)} read.`
  );

  element('h2', main, 'What stands out');
  const list = element('ul', element('div', main, '', 'card'));
  for (const fact of summary.facts) element('li', list, fact);

  element('h2', main, 'Who worked when');
  const chart = element('div', main, '', 'card');
  const legend = element('div', chart, '', 'legend');
  const used = new Set(spans.map((s) => s[4]));
  const key = (colour: string, name: string) => {
    const item = element('span', legend);
    element('span', item, '', 'key').style.background = colour;
    item.append(name);
  };
  for (const size of [0, 1, 2, 3])
    if (used.has(size)) key(`var(--s${size})`, `${SIZE[size]} model working`);
  key('var(--wait)', 'Waiting for a program or tool');
  const zoomButtons = element('span', legend);
  zoomButtons.style.marginLeft = 'auto';
  element(
    'p',
    chart,
    'Drag to move. Pinch, or hold Ctrl and scroll, or double-click to zoom. Point at a bar for details. Stretches of more than 10 minutes with nothing running are folded away.',
    'dim'
  );
  const canvas = element('canvas', chart) as HTMLCanvasElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    'Timeline of work. Plus and minus zoom, arrows move. The tables below hold the same numbers.'
  );
  const tip = element('div', document.body);
  tip.id = 'tip';

  // Fold the idle stretches: real time to chart time and back.
  const runs: [number, number][] = [];
  for (const span of spans) {
    const last = runs.at(-1);
    if (last && span[1]! - last[1] <= IDLE)
      last[1] = Math.max(last[1], span[2]!);
    else runs.push([span[1]!, span[2]!]);
  }
  const active = runs.reduce((t, [a, b]) => t + b - a, 0);
  const FOLD = active * 0.008;
  const starts: number[] = [];
  let length = 0;
  for (const [a, b] of runs) {
    starts.push(length);
    length += b - a + FOLD;
  }
  length -= FOLD;
  const fold = (at: number) => {
    let i = runs.length - 1;
    while (i > 0 && runs[i]![0] > at) i -= 1;
    return starts[i]! + Math.min(at, runs[i]![1]) - runs[i]![0];
  };
  const folded = spans.map((s) => [fold(s[1]!), fold(s[2]!)]);

  // How many workers ran at each moment, for the strip on top.
  const changes: [number, number][] = [];
  for (const worker of workers) {
    let end = -1;
    let start = -1;
    const close = () => {
      if (end > start) changes.push([start, 1], [end, -1]);
    };
    spans.forEach((s, i) => {
      if (s[0] !== worker.id) return;
      const [a, b] = folded[i]! as [number, number];
      if (a > end) {
        close();
        start = a;
        end = b;
      } else end = Math.max(end, b);
    });
    close();
  }
  changes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const steps: [number, number, number][] = [];
  let level = 0;
  changes.forEach(([at, change], i) => {
    level += change;
    const next = changes[i + 1]?.[0];
    if (level > 0 && next !== undefined && next > at)
      steps.push([at, next, level]);
  });

  // Lead first, then helpers in the order they started, then the scripts.
  const first = new Map<number, number>();
  for (const s of spans) if (!first.has(s[0]!)) first.set(s[0]!, s[1]!);
  const rank = { lead: 0, helper: 1, script: 2 };
  const order = workers
    .filter((w) => first.has(w.id))
    .sort(
      (a, b) =>
        rank[a.kind] - rank[b.kind] ||
        (a.kind === 'script'
          ? a.id - b.id
          : first.get(a.id)! - first.get(b.id)!)
    );
  const row = new Map(order.map((w, i) => [w.id, i]));
  const height = AXIS + STRIP + 8 + order.length * ROW;

  let from = 0;
  let to = length;
  let width = 0;
  let gutter = 260;
  const x = (at: number) =>
    gutter + ((at - from) / (to - from)) * (width - gutter);
  const at = (px: number) =>
    from + ((px - gutter) / (width - gutter)) * (to - from);

  const draw = () => {
    const css = getComputedStyle(document.documentElement);
    const colour = (name: string) => css.getPropertyValue(name).trim();
    width = canvas.clientWidth;
    gutter = Math.min(260, width * 0.3);
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.height = `${height}px`;
    const g = canvas.getContext('2d')!;
    g.scale(ratio, ratio);
    g.font = '12px system-ui, sans-serif';
    g.textBaseline = 'middle';
    const top = AXIS + STRIP + 8;

    // Names, with the model as a dot before them.
    order.forEach((worker, i) => {
      const y = top + i * ROW;
      g.fillStyle = colour('--grid');
      g.fillRect(0, y + ROW - 1, width, 1);
      g.fillStyle = colour(
        `--s${['large', 'medium', 'small', 'other'].indexOf(worker.size)}`
      );
      g.beginPath();
      g.arc(6, y + ROW / 2, 4, 0, 7);
      g.fill();
      g.fillStyle = colour(worker.kind === 'script' ? '--ink2' : '--ink');
      let name = worker.name;
      while (name && g.measureText(name).width > gutter - 26)
        name = name.slice(0, -2);
      g.fillText(name === worker.name ? name : `${name}…`, 16, y + ROW / 2);
    });

    const most = Math.max(1, ...steps.map((s) => s[2]));
    const stripY = (n: number) => AXIS + STRIP - (n / most) * (STRIP - 8);
    g.fillStyle = colour('--ink');
    g.fillText('Workers at once', 2, AXIS + STRIP / 2);
    g.textAlign = 'right';
    g.fillStyle = colour('--ink2');
    for (const n of [most, Math.round(most / 2)]) {
      g.fillText(String(n), gutter - 6, stripY(n));
      g.fillStyle = colour('--grid');
      g.fillRect(gutter, stripY(n), width - gutter, 1);
      g.fillStyle = colour('--ink2');
    }
    g.textAlign = 'left';

    g.save();
    g.beginPath();
    g.rect(gutter, 0, width - gutter, height);
    g.clip();
    g.fillStyle = colour('--ink2');
    for (const [a, b, n] of steps) {
      if (b < from || a > to) continue;
      g.fillRect(
        x(a),
        stripY(n),
        Math.max(x(b) - x(a), 0.6),
        AXIS + STRIP - stripY(n)
      );
    }
    g.fillStyle = colour('--axis');
    g.fillRect(gutter, AXIS + STRIP, width - gutter, 1);

    // Waits first, so that model calls stay on top of them.
    for (const model of [0, 1]) {
      spans.forEach((s, i) => {
        const [a, b] = folded[i]! as [number, number];
        if (s[3] !== model || b < from || a > to) return;
        const y = top + row.get(s[0]!)! * ROW;
        g.fillStyle = colour(model ? `--s${s[4]}` : '--wait');
        const wide = x(b) - x(a);
        g.fillRect(
          x(a),
          y + (model ? 3 : 6),
          Math.max(wide > 4 ? wide - 1 : wide, 0.8),
          model ? ROW - 7 : ROW - 13
        );
      });
    }

    // Time labels, inside each stretch of work.
    const perPixel = (to - from) / (width - gutter);
    const tick =
      [1, 5, 15, 30, 60, 300, 600, 900, 1800, 3600, 7200, 14400].find(
        (s) => s / perPixel >= 60
      ) ?? 28800;
    let free = gutter;
    g.fillStyle = colour('--ink2');
    runs.forEach(([a, b], i) => {
      const zone = new Date(a * 1000).getTimezoneOffset() * 60;
      for (
        let t = Math.ceil((a - zone) / tick) * tick + zone;
        t <= b;
        t += tick
      ) {
        const px = x(starts[i]! + t - a);
        const label =
          tick < 60
            ? new Date(t * 1000).toLocaleTimeString([], { hour12: false })
            : clock(t);
        if (px < free || px + g.measureText(label).width > width) continue;
        g.fillText(label, px + 2, AXIS - 10);
        g.fillRect(px, AXIS - 6, 1, 6);
        free = px + g.measureText(label).width + 14;
      }
      const next = runs[i + 1];
      if (!next) return;
      const left = x(starts[i]! + b - a);
      const wide = x(starts[i + 1]!) - left;
      if (left > width || left + wide < gutter) return;
      g.fillStyle = colour('--grid');
      g.fillRect(left, AXIS, wide, height - AXIS);
      g.fillStyle = colour('--ink2');
      const idle = `${time(next[0] - b)} idle`;
      if (wide > 14) {
        g.save();
        g.translate(left + wide / 2, top + 60);
        g.rotate(-Math.PI / 2);
        g.textAlign = 'center';
        g.fillText(idle, 0, 0);
        g.restore();
      }
    });
    g.restore();
    g.fillStyle = colour('--ink2');
    // The date at the left edge of what is shown.
    let left = runs.length - 1;
    while (left > 0 && starts[left]! > from) left -= 1;
    g.fillText(day(runs[left]![0] + from - starts[left]!), 2, AXIS - 10);
  };

  const view = (a: number, b: number) => {
    const span = Math.min(length, Math.max(20, b - a));
    from = Math.max(0, Math.min(length - span, a));
    to = from + span;
    tip.style.display = 'none';
    draw();
  };
  const zoom = (factor: number, px = (width + gutter) / 2) => {
    const centre = at(px);
    view(centre - (centre - from) * factor, centre + (to - centre) * factor);
  };
  const move = (share: number) => {
    const by = (to - from) * share;
    view(from + by, to + by);
  };
  for (const [name, act] of [
    ['Zoom in', () => zoom(0.5)],
    ['Zoom out', () => zoom(2)],
    ['Show all', () => view(0, length)],
  ] as const) {
    element('button', zoomButtons, name).addEventListener('click', act);
    zoomButtons.append(' ');
  }

  const describe = (px: number, py: number) => {
    const i = Math.floor((py - AXIS - STRIP - 8) / ROW);
    const worker = order[i];
    if (!worker || px < 0) return '';
    if (px < gutter)
      return worker.kind === 'script'
        ? `${worker.name}\nCalls made by the scripts`
        : `${worker.name}\n${SIZE[['large', 'medium', 'small', 'other'].indexOf(worker.size)]}`;
    const slack = ((to - from) / (width - gutter)) * 2;
    const point = at(px);
    let found = -1;
    spans.forEach((s, j) => {
      const [a, b] = folded[j]! as [number, number];
      if (s[0] !== worker.id || point < a - slack || point > b + slack) return;
      if (found < 0 || s[3]! >= spans[found]![3]!) found = j;
    });
    if (found < 0) return '';
    const s = spans[found]!;
    const lines = [
      worker.name,
      s[3] ? `${SIZE[s[4]!]}: ${labels[s[5]!]}` : `waiting: ${labels[s[5]!]}`,
      `${day(s[1]!)} ${clock(s[1]!)}, took ${time(s[2]! - s[1]!)}`,
    ];
    if (s[3])
      lines.push(
        `tokens: ${count(s[6]!)} new, ${count(s[7]!)} reread, ${count(s[8]!)} written`,
        `list price: ${money(s[9]!)}`
      );
    return lines.join('\n');
  };
  let drag: number | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    drag = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => (drag = undefined));
  canvas.addEventListener('pointercancel', () => (drag = undefined));
  canvas.addEventListener('pointerleave', () => (tip.style.display = 'none'));
  canvas.addEventListener('pointermove', (event) => {
    if (drag !== undefined) {
      move((drag - event.clientX) / (width - gutter));
      drag = event.clientX;
      return;
    }
    const text = describe(event.offsetX, event.offsetY);
    tip.textContent = text;
    tip.style.display = text ? 'block' : 'none';
    tip.style.left = `${Math.min(event.clientX + 14, window.innerWidth - tip.offsetWidth - 8)}px`;
    tip.style.top = `${Math.min(event.clientY + 14, window.innerHeight - tip.offsetHeight - 8)}px`;
  });
  canvas.addEventListener('dblclick', (event) => zoom(0.35, event.offsetX));
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || event.metaKey)
        zoom(Math.exp(event.deltaY * 0.005), event.offsetX);
      else if (Math.abs(event.deltaX) > Math.abs(event.deltaY))
        move(event.deltaX / (width - gutter));
      else return; // the page scrolls as usual
      event.preventDefault();
    },
    { passive: false }
  );
  canvas.addEventListener('keydown', (event) => {
    if (event.key === '+' || event.key === '=') zoom(0.5);
    else if (event.key === '-') zoom(2);
    else if (event.key === 'ArrowLeft') move(-0.2);
    else if (event.key === 'ArrowRight') move(0.2);
    else return;
    event.preventDefault();
  });

  const table = (
    title: string,
    heads: string[],
    rows: (string | HTMLElement)[][],
    texts: number
  ) => {
    element('h2', main, title);
    const made = element('table', element('div', main, '', 'card scroll'));
    const headRow = element('tr', made);
    heads.forEach((head, i) =>
      element('th', headRow, head, i < texts ? 'text' : '')
    );
    for (const cells of rows) {
      const line = element('tr', made);
      cells.forEach((cell, i) => {
        const td = element('td', line, '', i < texts ? 'text' : '');
        td.append(cell);
      });
    }
  };
  table(
    'Kinds of task',
    [
      'Task',
      'Model',
      'Model calls',
      'Minutes working',
      'Tokens written',
      'Cost',
      'Cost per item',
      'First answers that failed',
    ],
    summary.tasks.map((t) => [
      t.task,
      t.model,
      count(t.calls),
      t.minutes < 1 ? 'under 1' : count(t.minutes),
      count(t.output),
      money(t.cost),
      t.costPerItem === null
        ? '–'
        : `${money(t.costPerItem)} a ${t.item} (${t.items})`,
      t.failed === null ? '–' : percent(t.failed),
    ]),
    2
  );
  table(
    'Cost by model',
    [
      'Model',
      'Calls',
      'Tokens read new',
      'Tokens reread',
      'Tokens written',
      'Cost',
    ],
    summary.models.map((m) => [
      m.model,
      count(m.calls),
      count(m.input),
      count(m.read),
      count(m.output),
      money(m.cost),
    ]),
    1
  );
  if (summary.activities.length > 0) {
    const longest = summary.activities[0]!.hours;
    table(
      'Where the agents’ time went (added over all agents)',
      ['What', '', 'Hours'],
      summary.activities.slice(0, 12).map((a) => {
        const bar = document.createElement('span');
        bar.className = 'bar';
        bar.style.width = `${Math.max(1, (360 * a.hours) / longest)}px`;
        return [a.name, bar, a.hours.toFixed(2)];
      }),
      2
    );
    table(
      'Each agent',
      [
        'Job',
        'Model',
        'Started',
        'Minutes working',
        'Model calls',
        'Tokens written',
        'Cost',
      ],
      summary.jobs.map((j) => [
        j.name,
        j.model,
        `${day(j.start)} ${clock(j.start)}`,
        j.minutes < 1 ? 'under 1' : count(j.minutes),
        count(j.calls),
        count(j.output),
        money(j.cost),
      ]),
      2
    );
  }
  element(
    'p',
    main,
    'Not seen here: what tools do inside themselves (web search and page reading use a small model), the summaries made when a conversation grows too long, programs left running in the background, and time spent by people. How long a model call took is worked out from the log’s time stamps.',
    'dim'
  );

  new ResizeObserver(draw).observe(chart);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
  if (spans.length > 0) draw();
};
