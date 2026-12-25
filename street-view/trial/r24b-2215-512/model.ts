/** Block 2215 lot 512: brick apartments over rough stone, with curved gables. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 15.2;
const TOP = 20.2;
const D = 16;
const seen = (px: number, py: number): [number, number] => [518 + px / 1.4178, 30 + py / 1.4178];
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
      // The sky and the houses to the right.
      [
        seen(-20, -30), seen(640, -30), seen(640, 1420), seen(530, 1385), seen(528, 1180), seen(522, 900),
        seen(514, 415), seen(494, 362), seen(472, 312), seen(440, 335), seen(434, 352), seen(374, 296),
        seen(345, 196), seen(312, 212), seen(312, 232), seen(256, 188), seen(238, 165), seen(216, 92),
        seen(192, 36), seen(146, 40), seen(128, 52), seen(-20, 112),
      ],
      // The fire escape.
      [
        seen(303, 425), seen(320, 368), seen(362, 372), seen(440, 470), seen(442, 1135), seen(400, 1140),
        seen(303, 1118),
      ],
      // The street tree.
      [
        seen(150, 1430), seen(188, 1430), seen(182, 1080), seen(212, 900), seen(208, 720), seen(212, 480),
        seen(196, 480), seen(188, 720), seen(176, 880), seen(165, 700), seen(152, 700), seen(162, 900), seen(150, 1060),
      ],
      [seen(182, 1075), seen(310, 965), seen(306, 950), seen(178, 1050)],
      // The garage, the board and the car.
      [seen(-20, 1125), seen(40, 1130), seen(106, 1215), seen(102, 1410), seen(-20, 1410)],
      [seen(140, 1395), seen(520, 1395), seen(520, 1520), seen(140, 1520)],
    ],
    levels: [3, 197],
  },
];

const h = maker();
const { openings, box, slab, reveal, face, sash } = h;
const plain = (tint: number) => ({ hidden: true, tint });

/** An iron fire escape: decks, rails and stairs. */
const escape = ([L, R]: Spot, decks: number[], [high, low]: Spot, tint: number) => {
  const OUT = 1.05;
  const iron = plain(tint);
  const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
  const from = Math.min(high, low);
  const to = Math.max(high, low);
  for (const [i, y] of decks.entries()) {
    const under = i ? decks[i - 1] : undefined;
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
    for (let n = 0; n <= 24; n++) {
      const x = L + (n * (R - L - 0.02)) / 24;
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

let count = 0;
const BACK = -0.22;
/** A sash window, its upper half of three by two panes. */
const pane = (x: Spot, y: Spot, dark = 0) => {
  const n = count++;
  sash(x, y, BACK, {
    glass: 120 + ((n * 37) % 70) - dark,
    wood: 105,
    blind: 195 + ((n * 23) % 30) - dark,
    shade: 0.15 + ((n * 29) % 50) / 100,
  });
  const z: Spot = [BACK, BACK + 0.035];
  const mid = (y[0] + y[1]) / 2;
  for (const k of [1, 2]) {
    const m = x[0] + ((x[1] - x[0]) * k) / 3;
    box([m - 0.01, m + 0.01], [mid, y[1] - 0.06], z, plain(120));
  }
  const m = (mid + y[1]) / 2;
  box([x[0] + 0.05, x[1] - 0.05], [m - 0.01, m + 0.01], z, plain(120));
};
const light = (x: Spot, y: Spot, dark = 0) => {
  const hole = block(x, y);
  openings.push(hole);
  reveal(hole, [BACK, 0], plain(72 + dark));
  if (x[1] - x[0] > 1.2) {
    const mid = (x[0] + x[1]) / 2;
    box([mid - 0.09, mid + 0.09], y, [BACK - 0.05, BACK + 0.08], plain(105));
    pane([x[0], mid - 0.09], y, dark);
    pane([mid + 0.09, x[1]], y, dark);
  } else pane(x, y, dark);
  box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.12, y[0]], [0, 0.09], {});
};
const all: [number, number, number, number][] = [
  // Left, right, foot, head.
  [1.28, 2.97, 17.75, 19.56], [4.22, 5.08, 17.6, 19.37], [6.25, 7.08, 17.46, 19.2],
  [8.38, 9.17, 17.35, 19.08], [10.4, 11.15, 17.2, 18.9], [12.4, 13.95, 17, 18.72],
  [1.28, 2.97, 14.65, 16.52], [4.25, 5.12, 14.52, 16.35], [6.3, 7.12, 14.35, 16.2],
  [8.42, 9.22, 14.28, 16.05], [10.45, 11.25, 14.15, 15.92], [12.45, 13.97, 14, 15.78],
  [1.33, 3, 11.45, 13.38], [4.33, 5.2, 11.33, 13.25], [6.4, 7.2, 11.28, 13.13],
  [8.52, 9.32, 11.18, 13.02], [10.52, 11.35, 11.08, 12.9], [12.6, 14.1, 10.95, 12.78],
  [1.42, 3.12, 8.27, 10.22], [4.4, 5.22, 8.2, 10.07], [6.45, 7.27, 8.15, 9.97],
  [8.6, 9.4, 8.08, 9.9], [10.6, 11.42, 8, 9.82], [12.7, 14.2, 7.92, 9.73],
  [1.45, 3.15, 5.1, 7.06], [4.47, 5.3, 5.05, 6.97], [6.55, 7.37, 5, 6.9],
  [8.7, 9.5, 4.95, 6.84], [10.72, 11.52, 4.93, 6.77], [12.8, 14.3, 4.8, 6.68],
];
for (const [a, b, low, top] of all) light([a, b], [low, top]);
for (const [a, b, low, top] of [
  [2.2, 3.25, 1.87, 3.8], [4.56, 5.47, 1.84, 3.79], [9.6, 11.2, 1.8, 3.65], [12.9, 13.9, 1.73, 3.6],
]) light([a, b], [low, top], 45);

// The opening to the cellar.
const vent = block([14.2, 15.03], [0.8, 1.62]);
openings.push(vent);
reveal(vent, [-0.4, 0], plain(60));
face(vent, -0.4, plain(28));

// The arched entry, deep and dark, with its lanterns.
const way = arched(6.78, 8.38, 0.08, 2.3, 3);
openings.push(way);
reveal(way, [-0.9, 0], plain(105));
face(way, -0.9, plain(32));
box([7, 8.16], [0.08, 2.3], [-0.9, -0.84], plain(42));
for (const x of [[7.08, 7.55], [7.61, 8.08]] as Spot[]) box(x, [0.7, 2.15], [-0.84, -0.82], plain(20));
box([6.7, 8.46], [0, 0.08], [-0.9, 0.3], plain(130));
for (const x of [6.4, 8.75]) {
  box([x - 0.02, x + 0.02], [2.5, 2.54], [0, 0.3], plain(40));
  box([x - 0.09, x + 0.09], [2.18, 2.44], [0.18, 0.36], plain(50));
  box([x - 0.12, x + 0.12], [2.44, 2.48], [0.15, 0.39], plain(35));
}

// The ledge over the stone floor.
slab([[0, 4.2], [W, 3.92], [W, 4.06], [0, 4.4]], [0, 0.12], {});

// The wall up to its gables and battlements, with a light coping.
const line: Spot[] = [
  [0, 21.55], [0.3, 21.6], [0.7, 22], [1.25, 22.25], [1.25, 22.4], [1.65, 22.4], [1.65, 22.65], [1.8, 22.88], [2.1, 22.98], [2.4, 22.88],
  [2.55, 22.6], [2.55, 22.08], [2.98, 22.05], [3.1, 21.75], [3.35, 21.4], [3.65, 21.2], [4.17, 21.15],
  [4.17, 20.8], [4.6, 20.8], [4.6, 21.05], [4.87, 21.05], [4.87, 20.73], [5.28, 20.73], [5.28, 21], [5.55, 21],
  [5.55, 20.67], [5.98, 20.67], [5.98, 20.97], [6.25, 20.97], [6.25, 20.6], [6.7, 20.6], [6.7, 21.28],
  [6.83, 21.32], [6.95, 21.7], [7.18, 21.93], [7.5, 22.03], [7.85, 21.94], [8.15, 21.7], [8.35, 21.28], [8.65, 21.22],
  [8.65, 20.47], [9.07, 20.47], [9.07, 20.72], [9.3, 20.72], [9.3, 20.4], [9.75, 20.4], [9.75, 20.68], [10, 20.68],
  [10, 20.32], [10.43, 20.32], [10.43, 20.62], [10.68, 20.62], [10.68, 20.25], [11.12, 20.25], [11.12, 20.58],
  [11.55, 20.62], [11.75, 20.88], [12.05, 21.05], [12.5, 21.17], [12.55, 21.48], [12.75, 21.72], [13, 21.82], [13.25, 21.72],
  [13.42, 21.45], [13.48, 21.17], [13.83, 21.1], [14.15, 20.92], [14.42, 20.55], [14.5, 20.32], [W, 20.35],
];
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, openings);
for (const [i, [a, y]] of line.slice(0, -1).entries()) {
  const [b, z] = line[i + 1];
  if (b - a < 0.03) {
    box([a - 0.04, a + 0.04], [Math.min(y, z) - 0.09, Math.max(y, z)], [-0.33, 0.05], plain(190));
    continue;
  }
  slab([[a, TOP - 0.2], [b, TOP - 0.2], [b, z], [a, y]], [-0.3, -0.01], plain(85));
  slab([[a, y - 0.09], [b, z - 0.09], [b, z], [a, y]], [-0.33, 0.05], plain(190));
}
escape([6.4, 9.8], [4.72, 7.85, 10.95, 14.05, 17.08], [9, 7.4], 50);

// The blank brick side.
corner(h, 'left', W, (wall) => {
  wall.face(block([-D, 0], [0, 21.5]), 0, {}, [...wall.openings]);
  wall.box([-D, 0], [21.45, 21.55], [-0.3, 0.04], plain(120));
  wall.box([-D, 0], [TOP - 0.1, 21.46], [-0.3, -0.02], plain(80));
});
body(h, W, TOP, D, 'left');

export const build = (kit: Kit) => house(kit, h, photos);
