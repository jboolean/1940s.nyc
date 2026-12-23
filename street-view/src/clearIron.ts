import { PIXELS_PER_METER } from './flattenFront.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import { seeded } from './seed.ts';
import type { StockWindow } from './stockWindows.ts';

/** What a window brings along: its sides, its lintel or hood, its sill. */
const SURROUND = { side: 0.16, top: 0.42, bottom: 0.24 };
/** Iron and its shadow reach this far beyond the box marked around it. */
const REACH = { side: 0.2, top: 0.4, bottom: 0.35 };
/** Bins across the front that are tested for iron and shadows on the wall. */
const BIN_METERS = 0.25;
/** A pixel this much off its course of the wall is something before it. */
const OFF_COURSE = 22;
/** More of them than this in a bin, and the bin is not bare wall. */
const MAX_OFF_COURSE = 0.45;
/** A column that the iron covers by less than this counts as free. */
const MAX_IRON_ON_WINDOW = 0.2;
/** A strip this narrow beside the iron is not worth a seam. */
const MIN_STRIP_METERS = 1.1;
/** Bare wall needed to tell what each course of the wall looks like. */
const MIN_BARE_METERS = 0.5;
/** Without it, platforms would leave bands, so courses are evened out. */
const EVEN_METERS = 1.4;
/** How softly the new wall runs into the photo. */
const SEAM_METERS = 0.3;
/** Light on a wall changes over about this height. */
const LIGHT_METERS = 1.2;
const PATCH_FEATHER = 7;
/** The strongest that bricks and wear stand out from their course. */
const GRAIN = 14;
/** A narrower strip of wall shows its repetition. */
const MIN_GRAIN_METERS = 0.55;
/** A window may be stretched this much to fill another opening. */
const MAX_STRETCH = 1.8;
const MIN_COVERED = 0.98;

const px = (meters: number) => Math.round(meters * PIXELS_PER_METER);
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const medianOf = (values: number[]) =>
  values.length === 0
    ? null
    : values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]!;

const averaged = (values: number[], reach: number) => {
  const sums = [0];
  values.forEach((value) => sums.push(sums.at(-1)! + value));
  return values.map((_, at) => {
    const from = Math.max(0, at - reach);
    const to = Math.min(values.length, at + reach + 1);
    return (sums[to]! - sums[from]!) / (to - from);
  });
};

/** Fills the gaps in a list from the nearest known values. */
const bridged = (values: (number | null)[]) => {
  const known = values.flatMap((value, at) =>
    value === null ? [] : [[at, value] as const]
  );
  if (known.length === 0) return null;
  let next = 0;
  return values.map((value, at) => {
    if (value !== null) return value;
    while (next < known.length && known[next]![0] < at) next += 1;
    const after = known[next];
    const before = known[next - 1];
    if (!after || !before) return (after ?? before)![1];
    const share = (at - before[0]) / (after[0] - before[0]);
    return before[1] + (after[1] - before[1]) * share;
  });
};

/** Where to look in a strip that is repeated back and forth. */
const backAndForth = (at: number, length: number) => {
  const step = ((at % (2 * length)) + 2 * length) % (2 * length);
  return step < length ? step : 2 * length - 1 - step;
};

/** The longest run of columns that pass. */
const longestRun = (length: number, passes: (at: number) => boolean) => {
  let best = { from: 0, length: 0 };
  let from = 0;
  for (let at = 0; at <= length; at += 1) {
    if (at < length && passes(at)) continue;
    if (at - from > best.length) best = { from, length: at - from };
    from = at + 1;
  }
  return best;
};

/**
 * Takes a flat fire escape and its shadow out of a front, so that one in 3D
 * can hang there. Each course of the wall goes on as it looks where it is
 * bare, which keeps string courses and light. The windows are copied from
 * bare columns, or taken from the stock of photographed windows. Works in
 * place; the parts that it made count as covered.
 */
export const clearIron = (
  grey: Uint8Array,
  covered: Uint8Array,
  layout: FrontLayout,
  stock: StockWindow[],
  key: string,
  width: number,
  height: number
) => {
  if (!layout.fireEscape || layout.rows.length === 0) return null;
  const { box } = layout.fireEscape;
  const { columns, rows } = layout;
  const reached = rows.filter(([, sill]) => sill > box[1]);
  const reachedHead = (reached[0] ?? rows[0]!)[0];
  const lastSill = rows.at(-1)![1];
  const cornice = layout.cornice?.[1] ?? 0;
  const upperSigns = layout.signs.filter(({ box: sign }) => sign[1] < lastSill);
  const street = Math.min(
    layout.wall[3],
    ...layout.groundFloor
      .filter(({ box: part }) => (part[1] + part[3]) / 2 > lastSill)
      .map(({ kind, box: part }) =>
        kind === 'show-window' ? part[1] - 0.25 : part[1] - SURROUND.top
      ),
    ...layout.signs
      .filter((sign) => !upperSigns.includes(sign))
      .map(({ box: sign }) => sign[1])
  );
  const top = clamp(
    px(Math.max(cornice, Math.min(box[1], reachedHead - 0.3) - REACH.top)),
    0,
    height
  );
  const bottom = clamp(
    px(Math.min(street, Math.max(box[3], lastSill) + REACH.bottom)),
    top,
    height
  );
  if (bottom - top < px(1)) return null;

  // What is not plain wall.
  const parts = new Uint8Array(width * height);
  const mark = ([a, b, c, d]: Box, value: number) => {
    const [left, right] = [clamp(px(a), 0, width), clamp(px(c), 0, width)];
    for (let y = clamp(px(b), 0, height); y < Math.min(height, px(d)); y += 1)
      if (right > left) parts.fill(value, y * width + left, y * width + right);
  };
  const windows = rows.flatMap(([a, b], row) =>
    columns.map(([left, right], column) => ({
      row,
      column,
      box: [left, a, right, b] satisfies Box,
    }))
  );
  const around = ([a, b, c, d]: Box): Box => [
    a - SURROUND.side,
    b - SURROUND.top,
    c + SURROUND.side,
    d + SURROUND.bottom,
  ];
  windows.forEach((window) => mark(around(window.box), 1));
  layout.groundFloor.forEach((part) => mark(part.box, 1));
  upperSigns.forEach((sign) => mark(sign.box, 2));

  const isWall = (at: number) => parts[at] === 0 && covered[at] === 1;
  const inBox = (x: number) =>
    x > px(box[0] - REACH.side) && x < px(box[2] + REACH.side);
  const courses = (
    isBare: (x: number) => boolean,
    /** For courses of which nothing is bare. */
    otherwise?: number[]
  ) => {
    const found = Array.from({ length: bottom - top }, (_, line) => {
      const values: number[] = [];
      for (let x = 0; x < width; x += 2) {
        const at = (top + line) * width + x;
        if (isBare(x) && isWall(at)) values.push(grey[at]!);
      }
      return values.length * 2 < px(MIN_BARE_METERS) ? null : medianOf(values);
    });
    const known = found.filter((value) => value !== null).length;
    if (known <= found.length * 0.5) return null;
    if (!otherwise) return bridged(found);
    const gaps = bridged(
      found.map((value, line) => value && value - otherwise[line]!)
    )!;
    return gaps.map((gap, line) => gap + otherwise[line]!);
  };
  const evened = (list: number[]) => {
    const reach = px(EVEN_METERS / 2);
    return averaged(
      list.map((_, at) =>
        medianOf(list.slice(Math.max(0, at - reach), at + reach))!
      ),
      Math.round(reach / 2)
    );
  };
  const everywhere = courses(() => true);
  if (!everywhere) return null;
  const outside = courses((x) => !inBox(x));
  const guess = outside ?? evened(everywhere);

  // Shadows and a neighbour's iron lie beyond the box.
  const bin = px(BIN_METERS);
  const isDirty = (from: number) => {
    const gaps: number[] = [];
    for (let y = top; y < bottom; y += 2) {
      for (let x = from; x < Math.min(width, from + bin); x += 2) {
        const at = y * width + x;
        if (isWall(at)) gaps.push(grey[at]! - guess[y - top]!);
      }
    }
    const usual = medianOf(gaps) ?? 0;
    const off = gaps.filter((gap) => Math.abs(gap - usual) > OFF_COURSE);
    return gaps.length > 0 && off.length / gaps.length > MAX_OFF_COURSE;
  };
  const inZone = new Uint8Array(width);
  const isBetween = (x: number) =>
    columns.every(([a, b]) => x + bin <= px(a - 0.1) || x >= px(b + 0.1));
  for (let x = 0; x < width; x += bin) {
    const dirty = isBetween(x) && isDirty(x);
    for (let at = x; at < Math.min(width, x + bin); at += 1)
      inZone[at] = dirty || inBox(at) ? 1 : 0;
  }
  for (const [a, b] of columns) {
    const span = inZone.subarray(
      clamp(px(a), 0, width),
      clamp(px(b), 0, width)
    );
    const hit = span.reduce((sum, value) => sum + value, 0) / span.length;
    inZone.fill(
      hit > MAX_IRON_ON_WINDOW ? 1 : 0,
      clamp(px(a - SURROUND.side), 0, width),
      clamp(px(b + SURROUND.side), 0, width)
    );
  }
  const isBare = inZone.map((value) => 1 - value);
  // Slivers between two such places, or at an edge, go along with them.
  for (let from = 0; from < width;) {
    let to = from;
    while (to < width && inZone[to] === 0) to += 1;
    const holdsWindow = columns.some(([a, b]) => px(a) >= from && px(b) <= to);
    if (to - from < px(MIN_STRIP_METERS) && !holdsWindow)
      inZone.fill(1, from, to);
    from = to + 1;
  }
  const cleared = inZone.reduce((sum, value) => sum + value, 0) / width;

  const own = courses((x) => isBare[x] === 1, evened(everywhere));
  const level = medianOf(everywhere)!;
  const course = own ? averaged(own, 1) : everywhere.map(() => level);

  // The light at both ends of each cleared run, smooth from top to bottom.
  const lightBeside = (from: number, to: number) => {
    const found = course.map((value, line) => {
      const gaps: number[] = [];
      for (let x = Math.max(0, from); x < Math.min(width, to); x += 3) {
        const at = (top + line) * width + x;
        if (inZone[x] === 0 && isWall(at)) gaps.push(grey[at]! - value);
      }
      return medianOf(gaps);
    });
    const known = bridged(found);
    return known && averaged(known, px(LIGHT_METERS));
  };
  const bare = longestRun(
    width,
    (x) =>
      isBare[x] === 1 &&
      !columns.some(
        ([a, b]) => x > px(a - SURROUND.side) && x < px(b + SURROUND.side)
      )
  );
  /** The bricks and the wear, from the widest bare pier. */
  const grain = (x: number, y: number) => {
    if (bare.length < px(MIN_GRAIN_METERS))
      return (seeded(key, x >> 1, y >> 1) - 0.5) * 9;
    const at = y * width + bare.from + backAndForth(x, bare.length);
    if (!isWall(at)) return 0;
    return clamp(grey[at]! - course[y - top]!, -GRAIN, GRAIN);
  };

  const photo = grey.slice();
  const wasCovered = covered.slice();
  const seam = px(SEAM_METERS);
  for (let from = 0; from < width;) {
    if (inZone[from] === 0) {
      from += 1;
      continue;
    }
    let to = from;
    while (to < width && inZone[to] === 1) to += 1;
    const reach = px(1);
    const before = lightBeside(from - reach, from);
    const after = lightBeside(to, to + reach);
    for (let y = top; y < bottom; y += 1) {
      const line = y - top;
      const [a, b] = [
        (before ?? after)?.[line] ?? 0,
        (after ?? before)?.[line] ?? 0,
      ];
      const hem = Math.min(1, (y - top) / 12, (bottom - y) / 12);
      const start = from === 0 ? from : from - seam;
      const end = to === width ? to : to + seam;
      for (let x = Math.max(0, start); x < Math.min(width, end); x += 1) {
        const at = y * width + x;
        if (parts[at] === 2) continue;
        const isInside = x >= from && x < to;
        if (!isInside && !isWall(at)) continue;
        const share = clamp((x - from) / Math.max(1, to - from), 0, 1);
        const value = course[line]! + a + (b - a) * share + grain(x, y);
        const beyond = Math.max(from - x, x - to + 1, 0) / seam;
        const own = wasCovered[at] === 1 ? photo[at]! : value;
        const mix = (1 - beyond) * hem;
        grey[at] = clamp(own + (value - own) * mix, 0, 255);
        covered[at] = 1;
      }
    }
    from = to;
  }

  // Windows, each with its surround.
  const touches = ([a, b, c, d]: Box) =>
    px(d) > top &&
    px(b) < bottom &&
    inZone[clamp(px((a + c) / 2), 0, width - 1)] === 1;
  const isWhole = ([a, b, c, d]: Box) => {
    let [seen, all] = [0, 0];
    for (let y = px(b); y < px(d); y += 4)
      for (let x = px(a); x < px(c); x += 4) {
        all += 1;
        if (wasCovered[y * width + x] === 1) seen += 1;
      }
    return all > 0 && seen / all > MIN_COVERED;
  };
  const good = windows.filter(
    ({ box: part }) => !touches(part) && isWhole(part)
  );
  const sizeOf = ([a, b, c, d]: Box) => [c - a, d - b] as const;
  const fits = (from: Box, to: Box) =>
    sizeOf(from).every((size, axis) => {
      const stretch = sizeOf(to)[axis]! / size;
      return stretch < MAX_STRETCH && stretch > 1 / MAX_STRETCH;
    });
  const like = (target: (typeof windows)[number]) => {
    const fitting = good.filter(({ box: part }) => fits(part, target.box));
    const beside = fitting.filter(({ row }) => row === target.row);
    const list = beside.length > 0 ? beside : fitting;
    return list[
      Math.floor(seeded(key, target.row, target.column) * list.length)
    ];
  };
  const wallAt = (y: number) =>
    course[clamp(Math.round(y) - top, 0, course.length - 1)]!;
  let copied = 0;
  let fromStock = 0;
  for (const target of windows) {
    if (!touches(target.box)) continue;
    const source = like(target);
    const [left, head, right, sill] = around(target.box).map(px);
    const [a, b, c, d] = target.box.map(px);
    const isUpper = px(target.box[1] - SURROUND.top) < top + PATCH_FEATHER;
    const turned =
      source && seeded(key, target.column, target.row, 'turn') < 0.4;
    const one =
      stock[
        Math.floor(
          seeded(key, target.row, target.column, 'stock') * stock.length
        )
      ]!;
    if (source) copied += 1;
    else fromStock += 1;
    for (let y = Math.max(top, head!); y < Math.min(height, sill!); y += 1) {
      for (let x = Math.max(0, left!); x < Math.min(width, right!); x += 1) {
        const at = y * width + x;
        if (parts[at] === 2) continue;
        const edge = Math.min(
          x - left!,
          right! - 1 - x,
          isUpper && y - top < PATCH_FEATHER ? PATCH_FEATHER : y - head!,
          sill! - 1 - y
        );
        const mix = Math.min(1, (edge + 1) / PATCH_FEATHER);
        const [u, v] = [(x - a!) / (c! - a!), (y - b!) / (d! - b!)];
        let value: number;
        if (source) {
          const [sa, sb, sc, sd] = source.box.map(
            (side) => side * PIXELS_PER_METER
          );
          // The surround keeps its size; only the opening is stretched.
          const pick = (
            share: number,
            before: number,
            after: number,
            from: number,
            to: number
          ) =>
            share < 0
              ? from + before
              : share > 1
                ? to + after
                : from + share * (to - from);
          const across = turned
            ? pick(1 - u, x > c! ? c! - x : 0, a! - x, sa!, sc!)
            : pick(u, x - a!, x - c!, sa!, sc!);
          const sx = clamp(Math.round(across), 0, width - 1);
          const sy = clamp(
            Math.round(pick(v, y - b!, y - d!, sb!, sd!)),
            0,
            height - 1
          );
          const isGlass = u >= 0 && u <= 1 && v >= 0 && v <= 1;
          value =
            photo[sy * width + sx]! +
            (isGlass ? 0 : grey[at]! - (sy >= top ? wallAt(sy) : grey[at]!)) *
              (1 - mix);
        } else if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
          value = one.at(u, v);
        } else {
          value = trimAround(grey[at]!, x, y, [a!, b!, c!, d!]);
        }
        grey[at] = clamp(
          grey[at]! + (value - grey[at]!) * (source ? mix : 1),
          0,
          255
        );
        covered[at] = 1;
      }
    }
  }
  return { cleared, copied, fromStock };
};

/** A plain stone lintel and sill, where no window of the front shows them. */
const trimAround = (wall: number, x: number, y: number, [a, b, c, d]: Box) => {
  const isBeside = x > a - px(0.1) && x < c + px(0.1);
  if (!isBeside) return wall;
  if (y < b && y > b - px(0.2)) return wall * 1.12 + 6;
  if (y > d && y < d + px(0.11)) return wall * 1.2 + 8;
  if (y > d && y < d + px(0.18)) return wall * 0.7;
  return wall;
};
