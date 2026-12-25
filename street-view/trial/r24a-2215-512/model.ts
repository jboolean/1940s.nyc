/** Block 2215 lot 512: brick apartments on a rough stone base, with scalloped gables. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 15.2;
const TOP = 20;
const seen = (px: number, py: number): [number, number] => [518 + px / 1.4178, 30 + py / 1.4178];
/** A mask along a branch: half its width, and its middle line. */
const limb = (half: number, ...line: Spot[]): Spot[] => [
  ...line.map(([x, y]) => seen(x - half, y)),
  ...[...line].reverse().map(([x, y]) => seen(x + half, y)),
];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0512',
    start: [-29.7, 1.4, 20.6],
    pairs: [
      at(0, 0, 0, 578, 1008),
      at(0, 21, 0, 613, 100),
      at(15.2, 21, 0, 875, 304),
      at(15.2, 0, 0, 891, 1002),
    ],
    masks: [
      // The fire escape.
      [
        seen(306, 372), seen(345, 366), seen(384, 392), seen(440, 470), seen(440, 800), seen(446, 960),
        seen(444, 1160), seen(400, 1140), seen(304, 1120), seen(304, 1040), seen(330, 960), seen(304, 940), seen(304, 420),
      ],
      // The sky.
      [
        seen(-40, -40), seen(700, -40), seen(700, 860), seen(521, 860), seen(513, 408), seen(494, 360), seen(470, 316),
        seen(438, 325), seen(432, 345), seen(376, 298), seen(364, 235), seen(342, 200), seen(312, 218), seen(306, 236),
        seen(254, 186), seen(238, 172), seen(219, 96), seen(203, 50), seen(185, 40), seen(144, 44), seen(130, 54), seen(-40, 110),
      ],
      // The tree.
      limb(17, [168, 1080], [168, 1440]),
      limb(9, [168, 1080], [172, 960], [170, 850]),
      limb(8, [178, 1080], [192, 900], [203, 700], [203, 560]),
      limb(5, [203, 560], [235, 450], [228, 380]),
      limb(5, [160, 1078], [100, 1010], [30, 910], [-10, 850]),
      limb(5, [185, 1070], [250, 1000], [350, 920]),
      limb(4, [170, 850], [150, 700], [140, 560]),
      // The garage and its wall, the car and the houses beyond, the board.
      [seen(-20, 1128), seen(30, 1128), seen(104, 1215), seen(104, 1400), seen(-20, 1400)],
      [seen(530, 880), seen(700, 880), seen(700, 1420), seen(530, 1420)],
      [seen(140, 1400), seen(515, 1400), seen(515, 1510), seen(140, 1510)],
    ],
    levels: [3, 197],
  },
];

const h = maker();
const { openings, box, slab, reveal, face, sash } = h;

/** An iron fire escape: decks, rails and stairs. */
const escape = ([L, R]: Spot, decks: number[], [high, low]: Spot, tint: number) => {
  const OUT = 1.0;
  const iron = { hidden: true, tint };
  const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
  for (const [i, y] of decks.entries()) {
    const under = i ? decks[i - 1] : undefined;
    bar([L, R], [y - 0.1, y], [OUT - 0.05, OUT]);
    for (const x of [L, R - 0.05]) bar([x, x + 0.05], [y - 0.1, y], [0, OUT]);
    for (let z = 0.06; z < OUT - 0.08; z += 0.1)
      if (z > 0.45 && under !== undefined) {
        bar([L, low + 0.2], [y - 0.03, y], [z, z + 0.05]);
        bar([high + 0.1, R], [y - 0.03, y], [z, z + 0.05]);
      } else bar([L, R], [y - 0.03, y], [z, z + 0.05]);
    for (const up of [0.45, 0.88]) {
      bar([L, R], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
      for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
    }
    for (let n = 0; n <= 20; n++) {
      const x = L + (n * (R - L - 0.02)) / 20;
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
/** One sash window, its upper half of three by two panes. */
const pane = (x: Spot, y: Spot) => {
  const n = count++;
  sash(x, y, BACK, {
    glass: 95 + ((n * 37) % 80),
    wood: 88,
    blind: 185 + ((n * 23) % 35),
    shade: 0.1 + ((n * 29) % 50) / 100,
  });
  const z: Spot = [BACK, BACK + 0.035];
  const mid = (y[0] + y[1]) / 2;
  for (const k of [1, 2]) {
    const bar = x[0] + ((x[1] - x[0]) * k) / 3;
    box([bar - 0.01, bar + 0.01], [mid, y[1] - 0.06], z, plain(115));
  }
  const bar = y[0] + (y[1] - y[0]) * 0.75;
  box([x[0] + 0.05, x[1] - 0.05], [bar - 0.01, bar + 0.01], z, plain(115));
};
// Left, right, foot and head of every window, floor by floor.
const windows: [number, number, number, number][] = [
  [1.4, 3.25, 1.85, 3.83], [4.54, 5.5, 1.85, 3.77], [9.6, 11.2, 1.75, 3.65], [12.9, 13.9, 1.75, 3.6],
  [1.44, 3.2, 5.07, 7.1], [4.46, 5.32, 5.07, 6.96], [6.56, 7.44, 5, 6.9],
  [8.75, 9.5, 5, 6.85], [10.72, 11.52, 4.92, 6.77], [12.8, 14.33, 4.8, 6.7],
  [1.44, 3.16, 8.28, 10.25], [4.37, 5.25, 8.25, 10.1], [6.46, 7.3, 8.17, 10],
  [8.56, 9.32, 8.1, 9.93], [10.6, 11.44, 8.05, 9.83], [12.7, 14.2, 7.9, 9.72],
  [1.34, 3.05, 11.45, 13.43], [4.33, 5.2, 11.3, 13.27], [6.4, 7.25, 11.25, 13.12],
  [8.5, 9.28, 11.2, 13], [10.5, 11.35, 11.1, 12.9], [12.6, 14.12, 10.95, 12.77],
  [1.28, 2.97, 14.6, 16.52], [4.25, 5.12, 14.5, 16.35], [6.3, 7.12, 14.35, 16.22],
  [8.4, 9.18, 14.25, 16.08], [10.43, 11.25, 14.15, 15.95], [12.46, 14, 14, 15.8],
  [1.27, 2.97, 17.75, 19.6], [4.22, 5.12, 17.5, 19.4], [6.27, 7.12, 17.42, 19.23],
  [8.37, 9.17, 17.3, 19.1], [10.4, 11.15, 17.15, 18.92], [12.43, 13.96, 17, 18.75],
];
for (const [a, b, low, top] of windows) {
  const hole = block([a, b], [low, top]);
  openings.push(hole);
  reveal(hole, [BACK, 0], {});
  if (b - a > 1.4) {
    const mid = (a + b) / 2;
    pane([a, mid - 0.07], [low, top]);
    pane([mid + 0.07, b], [low, top]);
    box([mid - 0.07, mid + 0.07], [low, top], [BACK - 0.05, BACK + 0.08], plain(100));
  } else pane([a, b], [low, top]);
  box([a - 0.05, b + 0.08], [low - 0.13, low], [0, 0.09], {});
}
// The stone course over the ground floor.
slab([[0, 4.17], [W, 3.88], [W, 4.0], [0, 4.33]], [0, 0.14], {});
// The arched entry, deep and dark, with a lantern on either side.
const way = arched(6.8, 8.38, 0.08, 2.35, 3);
openings.push(way);
reveal(way, [-0.8, 0], plain(105));
box([6.7, 8.5], [0, 3.1], [-0.9, -0.8], plain(38));
for (const x of [[6.98, 7.56], [7.62, 8.2]] as Spot[]) box(x, [0.55, 2.1], [-0.8, -0.77], plain(62));
box([6.8, 8.38], [2.22, 2.32], [-0.8, -0.7], plain(78));
box([6.6, 8.6], [0, 0.08], [-0.8, 0.35], plain(140));
for (const x of [6.3, 8.85]) {
  box([x - 0.015, x + 0.015], [2.55, 2.58], [0, 0.32], plain(40));
  box([x - 0.09, x + 0.09], [2.18, 2.45], [0.2, 0.38], plain(120));
  box([x - 0.12, x + 0.12], [2.45, 2.5], [0.17, 0.41], plain(38));
}
// The service door.
const service = block([14.2, 15.02], [0, 1.6]);
openings.push(service);
reveal(service, [-0.5, 0], plain(80));
box([14.2, 15.02], [0, 1.6], [-0.6, -0.5], plain(45));
// The wall up to its three scalloped gables and the battlements between.
const line: Spot[] = [
  [0, 21.65], [0.45, 21.55], [0.75, 21.85], [1.2, 22.05], [1.58, 22.1], [1.6, 22.4], [1.78, 22.72], [2.08, 22.85],
  [2.36, 22.7], [2.52, 22.35], [2.54, 22.02], [2.95, 22.02], [3.2, 21.85], [3.45, 21.5], [3.65, 21.2], [4.18, 21.15],
  [4.19, 20.83], [4.6, 20.83], [4.61, 21.08], [4.86, 21.06], [4.87, 20.78], [5.3, 20.78], [5.31, 21.03], [5.54, 21.02],
  [5.55, 20.72], [6, 20.72], [6.01, 20.98], [6.24, 20.98], [6.25, 20.68], [6.6, 20.68], [6.61, 21.35], [6.78, 21.4],
  [6.95, 21.75], [7.2, 22], [7.55, 22.08], [7.9, 21.98], [8.2, 21.7], [8.4, 21.3], [8.66, 21.2], [8.67, 20.5],
  [9.08, 20.5], [9.09, 20.74], [9.3, 20.73], [9.31, 20.45], [9.76, 20.43], [9.77, 20.7], [9.98, 20.69], [9.99, 20.38],
  [10.43, 20.36], [10.44, 20.64], [10.65, 20.63], [10.66, 20.32], [11.08, 20.32], [11.09, 20.55], [11.5, 20.57],
  [11.75, 20.88], [12.1, 21.08], [12.45, 21.2], [12.47, 21.5], [12.7, 21.8], [12.97, 21.9], [13.25, 21.75], [13.42, 21.45],
  [13.44, 21.2], [13.8, 21.05], [14.15, 20.8], [14.5, 20.45], [14.6, 20.4], [W, 20.38],
];
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, openings);
for (const [i, [a, y]] of line.slice(0, -1).entries()) {
  const [b, z] = line[i + 1];
  if (b - a < 0.03) continue;
  slab([[a, TOP - 0.1], [b, TOP - 0.1], [b, z], [a, y]], [-0.35, -0.01], {});
  slab([[a, y - 0.1], [b, z - 0.1], [b, z], [a, y]], [-0.38, 0.05], plain(178));
}
escape([6.25, 9.75], [4.7, 7.87, 10.94, 14.1, 17.05], [9.1, 7.3], 62);
// The clipped hedges.
for (const x of [[0.9, 6.3], [9.2, 13.6]] as Spot[]) box(x, [0, 0.58], [0.25, 0.8], plain(48));
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
