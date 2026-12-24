/**
 * Lines a second photo of a wall up with the first. Corners marked by hand on
 * two photos differ by up to half a window, and the wall then shows both.
 * Patches of the first straightened wall are looked for in the second, and the
 * second's corners are moved until they agree.
 */
import path from 'node:path';
import sharp from 'sharp';
import { STORE_DIR } from '../src/paths.ts';
import { GRID } from '../trial/projector.ts';

type Point = [number, number];
type Wall = { id: string; corners: Point[] };
/** Eight numbers of a map between two planes; the ninth is 1. */
type Plane = number[];

const solve = (rows: number[][]) => {
  const n = rows.length;
  for (let i = 0; i < n; i += 1) {
    let top = i;
    for (let j = i + 1; j < n; j += 1)
      if (Math.abs(rows[j]![i]!) > Math.abs(rows[top]![i]!)) top = j;
    [rows[i], rows[top]] = [rows[top]!, rows[i]!];
    if (Math.abs(rows[i]![i]!) < 1e-12) return null;
    for (let j = 0; j < n; j += 1) {
      if (j === i) continue;
      const share = rows[j]![i]! / rows[i]![i]!;
      for (let k = i; k <= n; k += 1) rows[j]![k]! -= share * rows[i]![k]!;
    }
  }
  return rows.map((row, i) => row[n]! / row[i]!);
};
/** The map that takes the points `from` to `to`, at best over all of them. */
const planeOf = (pairs: { from: Point; to: Point }[]): Plane | null => {
  const sums = Array.from({ length: 8 }, () => new Array<number>(9).fill(0));
  for (const {
    from: [x, y],
    to: [u, v],
  } of pairs)
    for (const row of [
      [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
      [0, 0, 0, x, y, 1, -v * x, -v * y, v],
    ])
      for (let i = 0; i < 8; i += 1)
        for (let j = 0; j < 9; j += 1) sums[i]![j]! += row[i]! * row[j]!;
  return solve(sums);
};
const through = (p: Plane, [x, y]: Point): Point => {
  const w = p[6]! * x + p[7]! * y + 1;
  return [
    (p[0]! * x + p[1]! * y + p[2]!) / w,
    (p[3]! * x + p[4]! * y + p[5]!) / w,
  ];
};

const PER_METRE = 20;
const PATCH = 16;
const STEP = 10;
/** A patch counts if it is found this clearly, and moves with the others. */
const ALIKE = 0.55;
const TOGETHER = 0.1;

export const lineUp = async (
  first: Wall,
  second: Wall,
  width: number,
  height: number
) => {
  const square: Point[] = [
    [0, 0],
    [0, height],
    [width, height],
    [width, 0],
  ];
  const onPhoto = (corners: Point[]) =>
    planeOf(square.map((from, i) => ({ from, to: corners[i]! })))!;
  const read = async (id: string) => {
    const { data, info } = await sharp(
      path.join(STORE_DIR, 'photos/full', `${id}.jpg`)
    )
      .greyscale()
      .resize(GRID[0] * 1.5, GRID[1] * 1.5, { fit: 'fill' })
      .blur(1)
      .raw()
      .toBuffer({ resolveWithObject: true });
    return (corners: Point[]) => {
      const plane = onPhoto(corners);
      const [wide, tall] = [width, height].map((v) =>
        Math.round(v * PER_METRE)
      ) as Point;
      const wall = new Float32Array(wide * tall).fill(NaN);
      for (let row = 0; row < tall; row += 1)
        for (let column = 0; column < wide; column += 1) {
          const [u, v] = through(plane, [
            column / PER_METRE,
            row / PER_METRE,
          ]).map((at) => Math.round(at * 1.5)) as Point;
          if (u > 15 && v > 15 && u < info.width - 15 && v < info.height - 15)
            wall[row * wide + column] = data[v * info.width + u]!;
        }
      return { wall, wide, tall };
    };
  };
  const [see, look] = [await read(first.id), await read(second.id)];
  const base = see(first.corners);
  const { wide, tall } = base;
  /** The patches' moves in metres, from the first wall to the second. */
  const moves = (other: Float32Array, reach: number) => {
    const found: { from: Point; to: Point }[] = [];
    for (let y = 0; y + PATCH <= tall; y += STEP)
      for (let x = 0; x + PATCH <= wide; x += STEP) {
        const likeness = (dx: number, dy: number) => {
          if (x + dx < 0 || y + dy < 0) return -1;
          if (x + dx + PATCH > wide || y + dy + PATCH > tall) return -1;
          let [a, b, aa, bb, ab] = [0, 0, 0, 0, 0];
          for (let j = 0; j < PATCH; j += 1)
            for (let i = 0; i < PATCH; i += 1) {
              const p = base.wall[(y + j) * wide + x + i]!;
              const q = other[(y + j + dy) * wide + x + i + dx]!;
              a += p;
              b += q;
              aa += p * p;
              bb += q * q;
              ab += p * q;
            }
          const n = PATCH * PATCH;
          const [s, t] = [aa / n - (a / n) ** 2, bb / n - (b / n) ** 2];
          // A bare wall looks the same everywhere.
          if (!(s > 60 && t > 60)) return -1;
          return (ab / n - (a / n) * (b / n)) / Math.sqrt(s * t);
        };
        let best = { like: ALIKE, dx: NaN, dy: NaN };
        for (let dy = -reach; dy <= reach; dy += 1)
          for (let dx = -reach; dx <= reach; dx += 1) {
            const like = likeness(dx, dy);
            if (like > best.like) best = { like, dx, dy };
          }
        if (Number.isNaN(best.dx)) continue;
        const at: Point = [x + PATCH / 2, y + PATCH / 2];
        found.push({
          from: at.map((v) => v / PER_METRE) as Point,
          to: [(at[0] + best.dx) / PER_METRE, (at[1] + best.dy) / PER_METRE],
        });
      }
    return found;
  };
  type Moves = ReturnType<typeof moves>;
  const agreeing = (plane: Plane, all: Moves) =>
    all.filter(({ from, to }) => {
      const [x, y] = through(plane, from);
      return Math.hypot(x - to[0], y - to[1]) < TOGETHER;
    });
  /** The move most patches agree on; the same photos give the same answer. */
  const common = (all: Moves) => {
    let seed = 7;
    const pick = () => {
      seed = (seed * 16807) % 2147483647;
      return all[seed % all.length]!;
    };
    let best: Moves = [];
    for (let i = 0; i < 1500; i += 1) {
      const plane = planeOf([pick(), pick(), pick(), pick()]);
      if (!plane) continue;
      const some = agreeing(plane, all);
      if (some.length > best.length) best = some;
    }
    return best;
  };
  let corners = second.corners;
  for (const reach of [22, 12, 6]) {
    const all = moves(look(corners).wall, reach);
    if (all.length < 8) return null;
    const agreed = common(all);
    const plane = agreed.length >= 8 && planeOf(agreed);
    if (!plane) return null;
    const now = onPhoto(corners);
    corners = square.map((point) => through(now, through(plane, point)));
  }
  const left = moves(look(corners).wall, 12);
  const apart = left
    .map(({ from, to }) => Math.hypot(from[0] - to[0], from[1] - to[1]))
    .sort((a, b) => a - b);
  return {
    corners: corners.map((at) => at.map((v) => +v.toFixed(1)) as Point),
    /** Half of the patches found are nearer than this, in metres. */
    apart: +(apart[Math.floor(apart.length / 2)] ?? 9).toFixed(3),
    /** How many of them lie within a tenth of a metre. */
    share: +(
      apart.filter((v) => v <= TOGETHER).length / Math.max(1, apart.length)
    ).toFixed(2),
    patches: apart.length,
    moved: +Math.max(
      ...corners.map(([u, v], i) =>
        Math.hypot(u - second.corners[i]![0], v - second.corners[i]![1])
      )
    ).toFixed(0),
  };
};
