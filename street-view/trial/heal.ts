/** Heals the gaps of a grey picture, the way a retoucher does. */

export type Sheet = {
  grey: Float32Array;
  known: Uint8Array;
  width: number;
  height: number;
};

/** Everything within so many pixels of what is marked. */
export const spread = (
  marked: Uint8Array,
  width: number,
  height: number,
  by: number
) => {
  let now = marked;
  for (const step of [1, width]) {
    const wider = now.slice();
    for (let i = 0; i < now.length; i += 1) {
      if (!now[i]) continue;
      const line = step === 1 ? Math.floor(i / width) : 0;
      for (let k = -by; k <= by; k += 1) {
        const j = i + k * step;
        if (j < 0 || j >= now.length) continue;
        if (step === 1 && Math.floor(j / width) !== line) continue;
        wider[j] = 1;
      }
    }
    now = wider;
  }
  return now;
};

/** Spreads the values that have weight smoothly over those that have none. */
const smooth = (
  values: Float32Array,
  weights: Float32Array,
  width: number,
  height: number
): Float32Array => {
  if (width === 1 && height === 1) return values;
  const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
  const [sum, weight] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const own = weights[i]!;
      if (!own) continue;
      const j = (y >> 1) * w + (x >> 1);
      sum[j]! += values[i]! * own;
      weight[j]! += own;
    }
  for (let j = 0; j < sum.length; j += 1) {
    if (!weight[j]) continue;
    sum[j]! /= weight[j]!;
    weight[j] = Math.min(1, weight[j]!);
  }
  const over = smooth(sum, weight, w, h);
  const result = new Float32Array(values.length);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const own = weights[i]!;
      if (own >= 1) {
        result[i] = values[i]!;
        continue;
      }
      const u = Math.min(w - 1, Math.max(0, x / 2 - 0.25));
      const v = Math.min(h - 1, Math.max(0, y / 2 - 0.25));
      const [x0, y0] = [Math.floor(u), Math.floor(v)];
      const [x1, y1] = [Math.min(w - 1, x0 + 1), Math.min(h - 1, y0 + 1)];
      const [fx, fy] = [u - x0, v - y0];
      const from =
        (over[y0 * w + x0]! * (1 - fx) + over[y0 * w + x1]! * fx) * (1 - fy) +
        (over[y1 * w + x0]! * (1 - fx) + over[y1 * w + x1]! * fx) * fy;
      result[i] = values[i]! * own + from * (1 - own);
    }
  return result;
};

/**
 * Lays `found` where the sheet has a gap. Where both are known they tell how
 * the tones differ, and that difference, spread smoothly, bends what is laid.
 */
export const heal = (
  { grey, known, width, height }: Sheet,
  found: Float32Array,
  has: Uint8Array
) => {
  const size = width * height;
  const [differs, weights] = [new Float32Array(size), new Float32Array(size)];
  let isMet = false;
  for (let i = 0; i < size; i += 1)
    if (known[i] && has[i]) {
      differs[i] = grey[i]! - found[i]!;
      // Right beside a gap an edge may still darken the photo.
      const isEdge =
        (i % width > 1 && !known[i - 2]) ||
        (i % width < width - 2 && !known[i + 2]) ||
        known[i - 2 * width] === 0 ||
        known[i + 2 * width] === 0;
      weights[i] = isEdge ? 0.1 : 1;
      isMet = true;
    }
  /** Laid on nothing, the tone alone is spread. */
  const isBare = !found.some(Boolean);
  const bend = isMet ? smooth(differs, weights, width, height) : differs;
  for (let i = 0; i < size; i += 1)
    if (!known[i] && has[i]) {
      // Bent too far it would turn black or white.
      const [least, most] =
        isMet && !isBare ? [found[i]! * 0.55, found[i]! * 1.7 + 8] : [0, 255];
      const bent = Math.max(least, Math.min(most, found[i]! + bend[i]!));
      grey[i] = Math.min(255, bent);
      known[i] = 1;
    }
};

type Cloth = Sheet & { density: number };
type Face = Cloth & {
  cover: Uint8Array;
  area: number;
};

/** The grain of a wall: clean squares of it, without their tone. */
const swatchesOf = ({ grey, known, width, height, density }: Cloth) => {
  // Its tone, averaged over this far, is taken off.
  const reach = Math.max(2, Math.round(density * 0.16));
  const line = width + 1;
  const sums = [0, 1, 2].map(() => new Float64Array(line * (height + 1)));
  const total = (
    which: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ) =>
    sums[which]![y1 * line + x1]! -
    sums[which]![y0 * line + x1]! -
    sums[which]![y1 * line + x0]! +
    sums[which]![y0 * line + x0]!;
  const add = (which: number, value: (i: number) => number) => {
    const into = sums[which]!;
    for (let y = 0; y < height; y += 1)
      for (let x = 0, row = 0; x < width; x += 1) {
        row += value(y * width + x);
        into[(y + 1) * line + x + 1] = into[y * line + x + 1]! + row;
      }
  };
  add(0, (i) => known[i]!);
  add(1, (i) => (known[i] ? grey[i]! : 0));
  const grain = new Float32Array(grey.length);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      if (!known[i]) continue;
      const box = [
        Math.max(0, x - reach),
        Math.max(0, y - reach),
        Math.min(width, x + reach + 1),
        Math.min(height, y + reach + 1),
      ] as const;
      grain[i] = grey[i]! - total(1, ...box) / total(0, ...box);
    }
  add(2, (i) => grain[i]! ** 2);
  for (const metres of [0.55, 0.4, 0.25, 0.12]) {
    const side = Math.round(metres * density);
    const step = Math.max(1, Math.round(side / 5));
    const all: { x: number; y: number; rough: number }[] = [];
    for (let y = 0; y + side < height; y += step)
      for (let x = 0; x + side < width; x += step)
        if (total(0, x, y, x + side, y + side) > side * side * 0.995)
          all.push({ x, y, rough: total(2, x, y, x + side, y + side) });
    if (all.length < 24) continue;
    // Smooth squares are plain wall; rough ones hold a crack or a shadow.
    all.sort((a, b) => a.rough - b.rough);
    return {
      metres,
      grain,
      width,
      density,
      places: all.slice(0, Math.max(24, Math.round(all.length * 0.4))),
    };
  }
  return null;
};

/** Fills all gaps of a face; `tone` tells the grey where nothing is known. */
export const fillHoles = (wall: Cloth, large: number, random: () => number) => {
  const swatches = swatchesOf(wall);

  /** The wall's grain over the marked pixels, laid in fitting squares. */
  const woven = (
    { width, height, density }: Face,
    marked: Uint8Array
  ): Float32Array => {
    const result = new Float32Array(width * height);
    if (!swatches) return result;
    const weight = new Float32Array(width * height);
    const { places, grain, metres } = swatches;
    const side = Math.max(4, Math.round(metres * density));
    const step = Math.max(3, Math.round(side * 0.74));
    const lap = side - step;
    const ratio = swatches.density / density;
    const at = (place: { x: number; y: number }, u: number, v: number) =>
      grain[
        Math.min(
          grain.length - 1,
          (place.y + Math.floor(v * ratio)) * swatches.width +
            place.x +
            Math.floor(u * ratio)
        )
      ]!;
    for (let y0 = -(lap >> 1); y0 < height; y0 += step)
      for (let x0 = -(lap >> 1); x0 < width; x0 += step) {
        let isWanted = false;
        const test: number[] = [];
        for (let v = 0; v < side; v += 1)
          for (let u = 0; u < side; u += 1) {
            const [x, y] = [x0 + u, y0 + v];
            if (x < 0 || y < 0 || x >= width || y >= height) continue;
            const i = y * width + x;
            if (marked[i]) isWanted = true;
            if (weight[i]! > 0 && (u + v) % 3 === 0) test.push(u, v, i);
          }
        if (!isWanted) continue;
        let best = places[0]!;
        let least = Infinity;
        for (let tries = 0; tries < 14; tries += 1) {
          const place = places[Math.floor(random() * places.length)]!;
          let miss = 0;
          for (let k = 0; k < test.length && miss < least; k += 3)
            miss +=
              (result[test[k + 2]!]! / weight[test[k + 2]!]! -
                at(place, test[k]!, test[k + 1]!)) **
              2;
          if (miss < least) [best, least] = [place, miss];
        }
        const ease = (k: number) =>
          Math.min(1, (Math.min(k, side - 1 - k) + 0.5) / Math.max(1, lap));
        for (let v = 0; v < side; v += 1)
          for (let u = 0; u < side; u += 1) {
            const [x, y] = [x0 + u, y0 + v];
            if (x < 0 || y < 0 || x >= width || y >= height) continue;
            const w = ease(u) * ease(v);
            result[y * width + x]! += w * at(best, u, v);
            weight[y * width + x]! += w;
          }
      }
    result.forEach((value, i) => {
      result[i] = weight[i] ? value / weight[i]! : 0;
    });
    return result;
  };

  /** Film grain, for what has no texture of its own. */
  const film = () => (random() + random() - 1) * 7;

  /** Lays pieces seen near by over one gap of a face. */
  const patch = (face: Face, sound: Uint8Array, gap: number[]) => {
    const { width, height, density, known, grey } = face;
    let left = gap;
    for (let round = 0; round < 10 && left.length > 8; round += 1) {
      const pick = (list: number[], most: number) =>
        list.length <= most
          ? list
          : Array.from(
              { length: most },
              () => list[Math.floor(random() * list.length)]!
            );
      const [xs, ys] = [
        left.map((i) => i % width),
        left.map((i) => Math.floor(i / width)),
      ];
      const [x0, x1, y0, y1] = [
        xs.reduce((a, b) => Math.min(a, b)),
        xs.reduce((a, b) => Math.max(a, b)),
        ys.reduce((a, b) => Math.min(a, b)),
        ys.reduce((a, b) => Math.max(a, b)),
      ];
      const PAD = 4;
      const box = [
        Math.max(0, x0 - PAD),
        Math.max(0, y0 - PAD),
        Math.min(width, x1 + PAD + 1),
        Math.min(height, y1 + PAD + 1),
      ] as const;
      const isLeft = new Uint8Array((box[2] - box[0]) * (box[3] - box[1]));
      const wide = box[2] - box[0];
      for (const i of left)
        isLeft[(Math.floor(i / width) - box[1]) * wide + (i % width) - box[0]] =
          1;
      const rim: number[] = [];
      spread(isLeft, wide, box[3] - box[1], 3).forEach((isNear, j) => {
        const i = (Math.floor(j / wide) + box[1]) * width + (j % wide) + box[0];
        if (isNear && !isLeft[j] && known[i]) rim.push(i);
      });
      const [inner, outer] = [pick(left, 120), pick(rim, 90)];
      // A speck is mended from close by, with fewer tries.
      const isSpeck = left.length < 300;
      const near = isSpeck ? 0.4 : 1;
      const half = isSpeck ? [8, 7] : [24, 20];
      const far = [
        Math.round(Math.min(width, x1 - x0 + density * 1.2) * near),
        Math.round(Math.min(height, density * 1.6) * near),
      ] as const;
      const from = (i: number, dx: number, dy: number) => {
        const x = (i % width) + dx;
        const to = i + dy * width + dx;
        return x < 0 || x >= width || !sound[to] ? -1 : to;
      };
      const costOf = (dx: number, dy: number, limit: number) => {
        let bare = 0;
        for (const i of inner) if (from(i, dx, dy) < 0) bare += 1;
        const cost =
          (3 * bare) / inner.length +
          (0.3 * Math.hypot(dx, dy * 1.3)) / density;
        if (cost > limit || bare > inner.length * 0.85) return Infinity;
        let [n, sum, squares] = [0, 0, 0];
        for (const i of outer) {
          const j = from(i, dx, dy);
          if (j < 0) continue;
          const miss = grey[i]! - grey[j]!;
          n += 1;
          sum += miss;
          squares += miss * miss;
        }
        if (!n) return cost + 1;
        const off = Math.sqrt(Math.max(0, squares / n - (sum / n) ** 2));
        return cost + off / 22 + Math.abs(sum / n) / 60;
      };
      let [least, bx, by] = [Infinity, 0, 0];
      const step = [
        Math.max(1, far[0] / half[0]!),
        Math.max(1, far[1] / half[1]!),
      ];
      for (let v = -half[1]!; v <= half[1]!; v += 1)
        for (let u = -half[0]!; u <= half[0]!; u += 1) {
          const [dx, dy] = [Math.round(u * step[0]!), Math.round(v * step[1]!)];
          if (Math.abs(dx) + Math.abs(dy) < 3) continue;
          const cost = costOf(dx, dy, least);
          if (cost < least) [least, bx, by] = [cost, dx, dy];
        }
      for (let v = -3; v <= 3; v += 1)
        for (let u = -3; u <= 3; u += 1) {
          const cost = costOf(bx + u, by + v, least);
          if (cost < least) [least, bx, by] = [cost, bx + u, by + v];
        }
      if (least === Infinity) break;
      // The window that is healed, cut out so that it goes fast.
      const size = isLeft.length;
      const sheet = {
        grey: new Float32Array(size),
        known: new Uint8Array(size),
        width: wide,
        height: box[3] - box[1],
      };
      const [found, has] = [new Float32Array(size), new Uint8Array(size)];
      for (let j = 0; j < size; j += 1) {
        const i = (Math.floor(j / wide) + box[1]) * width + (j % wide) + box[0];
        sheet.grey[j] = grey[i]!;
        sheet.known[j] = known[i]!;
        const k = from(i, bx, by);
        if (k < 0 || !(isLeft[j] || known[i])) continue;
        found[j] = grey[k]!;
        has[j] = 1;
      }
      heal(sheet, found, has);
      const rest: number[] = [];
      for (let j = 0; j < size; j += 1) {
        if (!isLeft[j]) continue;
        const i = (Math.floor(j / wide) + box[1]) * width + (j % wide) + box[0];
        if (sheet.known[j]) [grey[i], known[i]] = [sheet.grey[j]!, 1];
        else rest.push(i);
      }
      left = rest;
    }
  };

  return (
    face: Face,
    tone: (at: number) => number,
    isWall: boolean,
    /** The named material's own, in metres, in place of the wall's. */
    own?: (x: number, y: number) => number
  ) => {
    const { width, height, density, cover, known, grey } = face;
    const size = width * height;
    if (!known.some(Boolean)) {
      // Old walls are never of one tone: lighter and darker places, metres wide.
      const waves = Array.from({ length: 7 }, (_, k) => {
        const turn = random() * Math.PI;
        const long = (0.7 + k * 0.55) * density;
        return [
          Math.cos(turn) / long,
          Math.sin(turn) / long,
          random(),
        ] as const;
      });
      const weather = (x: number, y: number) =>
        waves.reduce(
          (sum, [u, v, phase]) =>
            sum + 1.1 * Math.sin(2 * Math.PI * (x * u + y * v + phase)),
          0
        );
      // Asking the tone is slow: a few places are enough, the rest is between.
      const step = size > 3000 ? Math.max(2, Math.round(density * 0.12)) : 1;
      const sheet = {
        grey: new Float32Array(size),
        known: new Uint8Array(size),
        width,
        height,
      };
      cover.forEach((isIn, i) => {
        if (!isIn) return;
        if ((i % width) % step || Math.floor(i / width) % step) return;
        [sheet.grey[i], sheet.known[i]] = [tone(i), 1];
        if (isWall && !own)
          sheet.grey[i]! += weather(i % width, Math.floor(i / width));
      });
      if (!sheet.known.some(Boolean)) {
        const first = cover.findIndex(Boolean);
        [sheet.grey[first], sheet.known[first]] = [tone(first), 1];
      }
      heal(sheet, new Float32Array(size), cover);
      const grain = isWall && !own ? woven(face, cover) : null;
      cover.forEach((isIn, i) => {
        if (!isIn) return;
        grey[i] = own
          ? sheet.grey[i]! *
            own((i % width) / density, Math.floor(i / width) / density)
          : sheet.grey[i]! + (grain ? grain[i]! : film());
        known[i] = 1;
      });
      return;
    }
    const sound = known.slice();
    const isMet = new Uint8Array(size);
    const wide = new Uint8Array(size);
    for (let start = 0; start < size; start += 1) {
      if (!cover[start] || known[start] || isMet[start]) continue;
      const gap = [start];
      isMet[start] = 1;
      for (const i of gap)
        for (const j of [
          i % width ? i - 1 : -1,
          (i + 1) % width ? i + 1 : -1,
          i - width,
          i + width,
        ])
          if (j >= 0 && j < size && cover[j] && !known[j] && !isMet[j]) {
            isMet[j] = 1;
            gap.push(j);
          }
      const area = gap.length / density ** 2;
      if (area > large && isWall) for (const i of gap) wide[i] = 1;
      else if (area > 0.004 && face.area > 0.03) patch(face, sound, gap);
    }
    if (wide.some(Boolean)) {
      // Its tone meets the wall round it; the grain of the wall lies on that.
      heal(
        face,
        new Float32Array(size),
        wide.map((isGap, i) => Number(isGap || known[i]))
      );
      const grain = woven(face, wide);
      wide.forEach((isGap, i) => {
        if (isGap) grey[i]! += grain[i]!;
      });
    }
    const rest = cover.map((isIn, i) => Number(isIn && !known[i]));
    if (!rest.some(Boolean)) return;
    heal(face, new Float32Array(size), cover);
    rest.forEach((isGap, i) => {
      if (isGap) grey[i]! += film();
    });
  };
};
