/** A low brick building of the 1930s under the New York Central's bridge. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 30;
const TOP = 4.7;
type P2 = [number, number];
/** From metres on the front to the photo. */
const onto = (q: P2[]) => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const [a1, a2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [b1, b2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const den = a1 * b2 - a2 * b1;
  const g = (sx * b2 - a2 * sy) / den;
  const k = (a1 * sy - sx * b1) / den;
  return (x: number, y: number): P2 => {
    const [s, t] = [x / W, y / TOP];
    const d = g * s + k * t + 1;
    return [((x1 - x0 + g * x1) * s + (x3 - x0 + k * x3) * t + x0) / d, ((y1 - y0 + g * y1) * s + (y3 - y0 + k * y3) * t + y0) / d];
  };
};
const wallAt = onto([[285, 820], [985, 851], [985, 491], [287, 674]]);
const up = (p: number[][]) => p.map(([x, y]) => wallAt(x / 80 - 1, 6.2 - y / 80));
const low = (p: number[][]) => p.map(([x, y]) => wallAt(x / 80 - 1, 2.2 - y / 80));
/** A white fleck of the spoilt negative. */
const fleck = ([x, y]: number[]) => {
  const [a, b] = x < 1200 ? [32, 12] : x < 1700 ? [20, 9] : [12, 8];
  return [[x - a, y], [x - a * 0.7, y - b], [x + a * 0.7, y - b], [x + a, y], [x + a * 0.7, y + b], [x - a * 0.7, y + b]];
};
const HIGH = [
  [203, 139], [732, 184], [873, 203], [1035, 184], [1060, 213], [1300, 171], [1366, 217], [1265, 287], [1370, 316], [2067, 233],
  [2212, 220], [2233, 164], [2288, 228], [2290, 251], [1987, 255], [2313, 135], [2347, 162], [2383, 160], [2363, 199], [2387, 198],
  [2410, 130], [2413, 152], [2416, 189], [2438, 212], [2463, 130], [2468, 176], [2458, 233], [508, 253], [1965, 165],
];
const LOW = [
  [989, 38], [908, 70], [965, 66], [1045, 100], [1162, 84], [923, 140], [1352, 26], [1467, 11], [1385, 143], [1392, 151], [1522, 152],
  [1884, 58], [1865, 150], [1855, 168], [1947, 15], [1980, 119], [2048, 38], [2053, 69], [2063, 84], [2085, 107], [2104, 85], [2114, 73],
  [2132, 91], [2058, 125], [2079, 142], [2093, 143], [2041, 160], [2147, 25], [2150, 76], [2166, 53], [2197, 34], [2202, 67], [2211, 72],
  [2222, 96], [2276, 19], [2333, 43], [2381, 31], [2344, 105], [2178, 139], [2192, 141], [2203, 128], [2225, 145], [2215, 153], [2228, 157],
  [2276, 149], [2291, 151], [2332, 132], [2337, 145], [2369, 149], [2394, 164], [2333, 170], [2458, 25], [2449, 73], [2455, 100], [2465, 112],
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00728_0053',
    start: [43.6, 0.5, 13.7],
    pairs: [
      at(0, 0, 0, 285, 820),
      at(0, 4.7, 0, 287, 674),
      at(30, 4.7, 0, 985, 491),
      at(30, 0, 0, 985, 851),
    ],
    masks: [
      // The bridge and what stands behind.
      up([[-60, -60], [2150, -60], [2150, 180], [1400, 176], [1230, 162], [1110, 142], [80, 134], [-60, 134]]),
      up([[2150, -60], [2540, -60], [2540, 122], [2150, 122]]),
      // The van.
      low([[-60, 60], [40, 40], [110, 14], [300, 4], [560, 4], [880, 32], [912, 165], [955, 172], [950, 190], [830, 256], [-60, 256]]),
      // The scratch and the flecks.
      up([[1692, 200], [1808, 212], [1806, 225], [1692, 216]]),
      ...HIGH.map((p) => up(fleck(p))),
      ...LOW.map((p) => low(fleck(p))),
    ],
    levels: [50, 254],
  },
];

const h = maker();
const { openings, box, slab, reveal, face, sash } = h;
const frame = { hidden: true, tint: 170, of: 'iron' as const };

// The barred windows: three lights each.
for (const [a, b, foot, top, glass, blind] of [
  [9.45, 13.1, 2.46, 3.3, 120, 215],
  [18.8, 22.25, 2.42, 3.25, 60, 115],
  [27.85, 29.95, 2.36, 3.17, 70, 150],
]) {
  const hole = block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0], { tint: 120, of: 'brick' });
  const lights = b - a > 3 ? 3 : 2;
  const w = (b - a) / lights;
  for (let i = 0; i < lights; i++) {
    const x: Spot = [a + i * w, a + (i + 1) * w];
    sash(x, [foot, top], -0.22, { clear: true, glass: glass + i * 6, blind: blind - i * 9, shade: 0.5 - i * 0.05, wood: 130 } as never);
    if (i) box([x[0] - 0.05, x[0] + 0.05], [foot, top], [-0.21, -0.12], { ...frame, tint: 120 });
  }
  const iron = { hidden: true, tint: 70, of: 'iron' as const };
  for (let x = a + 0.13; x < b - 0.05; x += 0.16) box([x, x + 0.018], [foot, top], [-0.09, -0.072], iron);
  box([a, b], [(foot + top) / 2 - 0.015, (foot + top) / 2 + 0.015], [-0.095, -0.067], iron);
  box([a - 0.04, b + 0.04], [foot - 0.11, foot], [0, 0.05], { tint: 150, of: 'brick' });
}

// The garage door: glass above, panels below, where the van hides it.
const gate = block([0.05, 5.15], [0.02, 3.18]);
openings.push(gate);
reveal(gate, [-0.3, 0], { hidden: true, tint: 120, of: 'brick' });
face(gate, -0.3, { hidden: true, tint: 112, of: 'glass' });
box([0.05, 5.15], [0.02, 1.3], [-0.3, -0.27], { hidden: true, tint: 135, of: 'wood' });
for (const y of [0.02, 0.62, 1.25, 1.95, 2.62, 3.08]) box([0.05, 5.15], [y, y + 0.09], [-0.3, -0.24], frame);
for (let i = 0; i <= 8; i++) {
  const x = 0.05 + (i * 5.03) / 8;
  box([x, x + 0.07], [0.02, 3.18], [-0.3, -0.245], frame);
}

const LEFT = 4.5;
const MID = 4.06;
const STEP = 25.9;
face([[0, 0], [W, 0], [W, TOP], [STEP, TOP], [STEP, MID - 0.02], [14.9, 4.12], [0, LEFT]] as never, 0, {}, openings);
// The pale footing runs on behind the van.
face(block([5.2, 7.9], [0, 0.7]), 0.012, { borrow: [5.6, 0] });
face(block([7.9, 10.65], [0, 0.7]), 0.012, { borrow: [4.1, 0] });

// The parapet and its coping, higher at the right.
const brick = { hidden: true, tint: 130, of: 'brick' as const };
const cap = { hidden: true, tint: 215, of: 'limestone' as const };
slab([[0, 3.5], [STEP, 3.5], [STEP, MID - 0.02], [14.9, 4.12], [0, LEFT]], [-0.3, -0.02], brick);
slab([[0, LEFT - 0.02], [14.9, 4.1], [14.9, 4.2], [0, LEFT + 0.08]], [-0.34, 0.06], cap);
slab([[14.9, 4.1], [STEP, MID - 0.04], [STEP, MID + 0.05], [14.9, 4.2]], [-0.34, 0.06], cap);
box([STEP, W], [3.5, TOP], [-8, -0.02], brick);
box([STEP - 0.05, W], [TOP - 0.02, TOP + 0.09], [-0.36, 0.06], cap);
body(h, W, 3.9, 8);

export const build = (kit: Kit) => house(kit, h, photos);
