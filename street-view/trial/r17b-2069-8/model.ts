/** Block 2069 lot 8: plain brick apartment house with a low gable. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 18.3;
const TOP = 20;
const seen = (px: number, py: number): [number, number] => [339 + px / 1.7202, 277 + py / 1.7202];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02069_0008',
    start: [-24.3, 1.1, 24.6],
    pairs: [
      at(0, 0, 0, 399, 1069),
      at(0, 20.5, 0, 400, 347),
      at(18.3, 20.5, 0, 728, 522),
      at(18.3, 0, 0, 758, 1050),
    ],
    masks: [
      // The sky.
      [
        seen(-20, -20), seen(840, -20), seen(840, 460), seen(705, 382), seen(655, 405),
        seen(586, 370), seen(522, 322), seen(434, 249), seen(385, 230), seen(246, 165),
        seen(110, 102), seen(95, 107), seen(-20, 185),
      ],
      // The fire escape and the young tree's crown.
      [
        seen(398, 452), seen(440, 445), seen(470, 470), seen(526, 480), seen(530, 560),
        seen(546, 800), seen(548, 940), seen(562, 1112), seen(505, 1130), seen(478, 1165),
        seen(425, 1112), seen(403, 900), seen(400, 600),
      ],
      // The stakes, the hydrant, the neighbour's fence.
      [seen(450, 1250), seen(500, 1250), seen(502, 1380), seen(450, 1380)],
      [seen(654, 1308), seen(682, 1308), seen(682, 1366), seen(654, 1366)],
      [seen(-10, 1195), seen(92, 1200), seen(92, 1370), seen(-10, 1370)],
    ],
    levels: [59, 213],
  },
];

const h = maker();
const { openings, box, slab, reveal, face, sash } = h;

/** An iron fire escape: decks, rails and stairs. */
const escape = ([L, R]: Spot, decks: number[], [high, low]: Spot, tint: number, base?: number) => {
  const OUT = 1.05;
  const iron = { hidden: true, tint };
  const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
  const from = Math.min(high, low);
  const to = Math.max(high, low);
  for (const [i, y] of decks.entries()) {
    const under = i ? decks[i - 1] : base;
    bar([L, R], [y - 0.1, y], [OUT - 0.05, OUT]);
    for (const x of [L, R - 0.05]) bar([x, x + 0.05], [y - 0.1, y], [0, OUT]);
    for (let z = 0.06; z < OUT - 0.08; z += 0.1)
      if (z > 0.45 && under !== undefined) {
        bar([L, from + 0.2], [y - 0.03, y], [z, z + 0.05]);
        bar([to + 0.1, R], [y - 0.03, y], [z, z + 0.05]);
      } else bar([L, R], [y - 0.03, y], [z, z + 0.05]);
    for (const up of [0.45, 0.88]) {
      bar([L, R], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
      for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
    }
    for (let n = 0; n <= 18; n++) {
      const x = L + (n * (R - L - 0.02)) / 18;
      bar([x, x + 0.018], [y, y + 0.88], [OUT - 0.025, OUT - 0.007]);
    }
    for (const x of [L, R - 0.02])
      for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.018], [y, y + 0.88], [z, z + 0.018]);
    if (under === undefined) continue;
    for (const z of [0.5, OUT - 0.1])
      slab([[low, under], [low + 0.13, under], [high + 0.13, y], [high, y]], [z, z + 0.03], iron);
    for (let n = 1; n < 13; n++) {
      const x = low + ((high - low) * n) / 13;
      const step = under + ((y - under) * n) / 13;
      bar([x - 0.04, x + 0.16], [step - 0.03, step], [0.5, OUT - 0.08]);
    }
  }
};

const plain = (tint: number) => ({ hidden: true, tint });
let count = 0;
const BACK = -0.22;
/** A sash window of three by two panes in each half. */
const pane = (x: Spot, y: Spot) => {
  const n = count++;
  sash(x, y, BACK, {
    glass: 150 + ((n * 37) % 50),
    wood: 88,
    blind: 190 + ((n * 23) % 30),
    shade: ((n * 29) % 60) / 100,
  });
  const z: Spot = [BACK, BACK + 0.035];
  for (const k of [1, 2]) {
    const mid = x[0] + ((x[1] - x[0]) * k) / 3;
    box([mid - 0.01, mid + 0.01], [y[0] + 0.06, y[1] - 0.06], z, plain(125));
  }
  for (const k of [0.25, 0.75]) {
    const mid = y[0] + (y[1] - y[0]) * k;
    box([x[0] + 0.05, x[1] - 0.05], [mid - 0.01, mid + 0.01], z, plain(125));
  }
};
// Each floor: foot and head at the left and at the right, then the windows.
const floors: [number, number, number, number, Spot[]][] = [
  [1.47, 3.35, 1.5, 3.33, [[1.67, 2.97], [4.57, 5.55], [6.12, 7.05], [12, 12.9], [13.45, 14.4], [16, 16.87]]],
  [4.57, 6.47, 4.52, 6.36, [[1.68, 2.97], [4.57, 5.52], [6.1, 7.05], [8.32, 9.2], [9.8, 10.72], [11.9, 12.8], [13.37, 14.3], [15.78, 16.97]]],
  [7.92, 9.86, 7.72, 9.6, [[1.67, 2.92], [4.55, 5.5], [6.07, 7], [8.2, 9.1], [9.7, 10.65], [11.8, 12.72], [13.27, 14.18], [15.68, 16.85]]],
  [10.95, 12.77, 10.67, 12.44, [[1.66, 2.95], [4.5, 5.45], [6.02, 6.97], [8.15, 9.05], [9.65, 10.6], [11.72, 12.66], [13.22, 14.13], [15.6, 16.8]]],
  [13.92, 15.77, 13.62, 15.38, [[1.66, 2.95], [4.5, 5.47], [6, 6.97], [8.12, 9.05], [9.62, 10.58], [11.68, 12.62], [13.15, 14.1], [15.56, 16.76]]],
  [17.05, 19.06, 16.62, 18.56, [[1.66, 2.95], [15.45, 16.6]]],
];
for (const [low, high, low2, high2, xs] of floors)
  for (const x of xs) {
    const k = (x[0] - 1.66) / 14;
    const y: Spot = [low + (low2 - low) * k, high + (high2 - high) * k];
    const hole = block(x, y);
    openings.push(hole);
    reveal(hole, [BACK, 0], {});
    pane(x, y);
    if (low < 7 || low > 10)
      box([x[0] - 0.05, x[1] + 0.08], [y[0] - 0.12, y[0]], [0, 0.1], {});
  }
// Top floor: six under round arches, plastered within.
for (const [a, b, low, spring, top] of [
  [4.4, 5.5, 17, 18.87, 19.5],
  [5.9, 6.97, 17, 18.83, 19.45],
  [8, 9.07, 16.85, 18.74, 19.37],
  [9.47, 10.53, 16.8, 18.7, 19.3],
  [11.52, 12.57, 16.7, 18.63, 19.23],
  [13, 14.05, 16.62, 18.57, 19.15],
]) {
  const hole = arched(a, b, low, spring, top);
  openings.push(hole);
  reveal(hole, [BACK, 0], {});
  face(block([a, b], [spring - 0.1, top + 0.02]), -0.12, {});
  pane([a, b], [low, spring - 0.08]);
}
// Ledges with little iron guards.
for (const [a, b, y] of [
  [1.5, 3.1, 17.05],
  [4.2, 7.15, 17],
  [12.95, 14.15, 16.62],
  [15.35, 16.75, 16.62],
]) {
  box([a, b], [y - 0.16, y], [0, 0.22], {});
  box([a, b], [y + 0.4, y + 0.43], [0.18, 0.21], plain(75));
  for (const x of [a, b - 0.02]) box([x, x + 0.02], [y + 0.4, y + 0.43], [0, 0.2], plain(75));
  for (let x = a; x <= b; x += 0.16) box([x, x + 0.014], [y, y + 0.4], [0.19, 0.204], plain(75));
}
// Stone frames of the outer windows over the bands.
for (const [a, b, low, top, c, d, head] of [
  [1.54, 3.12, 7.8, 10, 1.67, 2.92, 9.86],
  [15.55, 17.05, 7.67, 9.75, 15.68, 16.85, 9.6],
]) {
  box([a, c], [low, top], [0, 0.05], {});
  box([d, b], [low, top], [0, 0.05], {});
  box([c, d], [head, top], [0, 0.05], {});
}
for (const [left, right, tall, out] of [
  [7.83, 7.63, 0.09, 0.08],
  [7.16, 6.98, 0.11, 0.12],
])
  slab([[0, left - tall], [W, right - tall], [W, right], [0, left]], [0, out], {});
// Basement lights and the service door.
for (const [a, b, low, top] of [
  [4.57, 5.55, 0.05, 0.37],
  [6.15, 7.1, 0.05, 0.37],
  [12, 12.95, 0.05, 0.37],
  [13.5, 14.45, 0.05, 0.37],
  [17.32, 18.17, 0.02, 2.12],
]) {
  const hole = block([a, b], [low, top]);
  openings.push(hole);
  reveal(hole, [-0.4, 0], plain(58));
  box([a, b], [low, top], [-0.5, -0.4], plain(27));
}
// The arched entrance: a stone frame round a deep porch.
const way = arched(8.65, 10.65, 0.15, 2.65, 3.55);
openings.push(way);
reveal(way, [-0.75, 0.06], plain(128));
box([8.6, 10.7], [0.1, 3.6], [-0.85, -0.75], plain(62));
slab(arched(8.36, 10.94, 0, 2.65, 3.82), [0, 0.06], {}, [way]);
box([8.95, 10.35], [0.15, 2.5], [-0.75, -0.7], plain(35));
for (const x of [[9.05, 9.6], [9.7, 10.25]] as Spot[]) box(x, [0.75, 2.35], [-0.7, -0.68], plain(58));
box([8.95, 10.35], [2.5, 2.6], [-0.75, -0.64], plain(95));
box([8.36, 10.94], [0, 0.15], [-0.75, 0.2], plain(140));
for (const x of [8.1, 11.2]) {
  box([x - 0.1, x + 0.1], [2.65, 2.95], [0.13, 0.33], plain(130));
  box([x - 0.13, x + 0.13], [2.95, 3], [0, 0.36], plain(50));
}
// The wall up to its low gable, with a coping.
const line: Spot[] = [
  [0, 20.92], [3.1, 20.82], [3.55, 21.12], [9.25, 21.5],
  [13.4, 20.88], [14.75, 20.67], [14.76, 20.35], [W, 20.12],
];
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, openings);
for (const [i, [a, y]] of line.slice(0, -1).entries()) {
  const [b, z] = line[i + 1];
  if (b - a < 0.1) continue;
  slab([[a, TOP - 0.1], [b, TOP - 0.1], [b, z], [a, y]], [-0.3, -0.01], {});
  slab([[a, y - 0.09], [b, z - 0.09], [b, z], [a, y]], [-0.33, 0.05], {});
}
escape([7.9, 11.1], [4.22, 7.46, 10.6, 13.57, 16.45], [8.5, 10.3], 82);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
