/**
 * Block 68 lot 10: the cast-iron front of Pfizer, three floors of round
 * arches between fluted pilasters over a dark arcade.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [371 + px / 1.1583, 42 + py / 1.1583];
const outline = (...points: Spot[]) => points.map(([x, y]) => seen(x, y));

const W = 8;
const TOP = 17.1;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00068_0010',
    start: [-10.2, 1.9, 10.7],
    pairs: [
      at(0, 0, 0, 431, 1257),
      at(0, 17.4, 0, 444, 112),
      at(8, 17.4, 0, 710, 338),
      at(8, 0, 0, 772, 1205),
    ],
    masks: [
      // The sign of the restaurant next door, with its bracket.
      outline([-20, 925], [80, 938], [195, 902], [198, 932], [213, 950], [213, 988], [201, 990], [201, 1064], [34, 1082], [28, 962], [-20, 945]),
      // The flagpole.
      outline([270, 664], [533, 466], [560, 455], [560, 475], [533, 486], [276, 678]),
      // The board, the sign for parking and the car.
      outline([163, 1374], [328, 1376], [350, 1330], [380, 1374], [560, 1372], [560, 1470], [163, 1466]),
      outline([310, 1284], [340, 1284], [348, 1335], [326, 1352], [308, 1335]),
      outline([374, 1376], [404, 1355], [408, 1328], [465, 1310], [482, 1272], [560, 1255], [560, 1400], [374, 1400]),
      // The iron posts.
      outline([203, 1288], [243, 1280], [243, 1378], [203, 1378]),
    ],
    levels: [1, 227],
  },
];

const h = maker();
const { openings, box, reveal, face, run, band, sash } = h;
const plain = (tint: number) => ({ hidden: true, tint });

// Each upper floor: its holes, foot, spring and top, then glass, blind, shade.
const ROWS: { x: Spot[]; y: [number, number, number]; look: [number, number, number][] }[] = [
  {
    x: [[0.47, 1.77], [2.2, 3.55], [4, 5.33], [5.83, 7.12]],
    y: [5.55, 7.72, 8.42],
    look: [[78, 150, 0.5], [92, 140, 0.5], [100, 160, 0.45], [112, 130, 0.5]],
  },
  {
    x: [[0.44, 1.75], [2.18, 3.5], [3.96, 5.28], [5.75, 7.08]],
    y: [9.28, 11.35, 12.02],
    look: [[180, 215, 0.4], [150, 220, 0.45], [90, 150, 0.5], [165, 130, 0.5]],
  },
  {
    x: [[0.41, 1.7], [2.1, 3.43], [3.86, 5.2], [5.62, 6.95]],
    y: [12.9, 14.55, 15.2],
    look: [[190, 215, 0.55], [170, 220, 0.55], [205, 225, 0.55], [150, 165, 0.6]],
  },
];
const Z = -0.4;
for (const { x: spans, y: [foot, spring, top], look } of ROWS) {
  for (const [i, [a, b]] of spans.entries()) {
    const way = arched(a, b, foot, spring, top);
    openings.push(way);
    reveal(way, [Z, 0]);
    const [glass, blind, shade] = look[i];
    sash([a, b], [foot, top], Z, { wood: 62, glass, blind, shade });
    // The inner arch on its slender columns, and the keystone.
    band([a, b], spring, top, 0.14, [Z + 0.05, -0.12], {});
    band([a - 0.1, b + 0.1], spring, top + 0.1, 0.1, [0, 0.07], {});
    for (const [p, q] of [[a, a + 0.14], [b - 0.14, b]]) {
      box([p, q], [foot, spring], [Z + 0.05, -0.12]);
      box([p - 0.02, q + 0.02], [spring - 0.2, spring + 0.04], [Z + 0.05, -0.02]);
    }
    const c = (a + b) / 2;
    run([[0, top - 0.2], [0.1, top - 0.18], [0.22, top + 0.12], [0.22, top + 0.24], [0, top + 0.24]], [c - 0.11, c + 0.11]);
  }
  // The pilasters, each with foot and capital.
  const head = top + 0.32;
  const edges: Spot[] = [[0.04, spans[0][0] - 0.05]];
  for (let i = 0; i < 3; i++) {
    const c = (spans[i][1] + spans[i + 1][0]) / 2;
    edges.push([c - 0.17, c + 0.17]);
  }
  edges.push([spans[3][1] + 0.22, W - 0.32]);
  for (const [a, b] of edges) {
    box([a, b], [foot, head - 0.4], [0, 0.1]);
    box([a - 0.03, b + 0.03], [foot, foot + 0.2], [0, 0.15]);
    box([a - 0.03, b + 0.03], [head - 0.42, head - 0.1], [0, 0.16]);
    box([a - 0.05, b + 0.05], [head - 0.1, head], [0, 0.19]);
  }
}
// The end of the front, where the photo already shows the next wall.
box([W - 0.32, W], [5.5, 15.6], [0, 0.06], { borrow: [-7.6, 0] });

// The ledge between the two lower floors, on small brackets.
for (const [a, b] of [[0.45, 1.8], [2.18, 3.55], [3.95, 5.32], [5.78, 7.12]]) {
  box([a, b], [9.12, 9.26], [0, 0.15]);
  for (let i = 0; i < 5; i++) {
    const c = a + 0.1 + (i * (b - a - 0.2)) / 4;
    box([c - 0.06, c + 0.06], [8.92, 9.12], [0, 0.11]);
  }
}
// The middle cornice.
box([0, W], [12.32, 12.44], [0, 0.12]);
run([[0, 12.68], [0.22, 12.7], [0.25, 12.82], [0.32, 12.88], [0.34, 13], [0, 13.05]], [-0.04, W + 0.04]);
for (let i = 0; i < 15; i++) {
  const x = 0.22 + i * 0.54;
  run([[0, 12.42], [0.08, 12.42], [0.2, 12.6], [0.2, 12.72], [0, 12.72]], [x - 0.08, x + 0.08]);
}

// The dark arcade.
const LOWER: Spot[] = [[0.5, 1.88], [2.28, 3.66], [4.02, 5.4], [5.78, 7.14]];
const FOOT = 0.42;
for (const [i, [a, b]] of LOWER.entries()) {
  const way = arched(a, b, FOOT, 3.55, 4.3);
  openings.push(way);
  reveal(way, [-0.45, 0], plain(48));
  band([a, b], 3.55, 4.3, 0.12, [-0.12, 0.05], {});
  band([a - 0.1, b + 0.1], 3.55, 4.4, 0.1, [0, 0.12], {});
  const c = (a + b) / 2;
  run([[0, 4.12], [0.12, 4.14], [0.2, 4.42], [0.2, 4.55], [0, 4.55]], [c - 0.12, c + 0.12]);
  // Glass over the transom and the shop window or the door under it.
  face(arched(a, b, 3.1, 3.55, 4.3), -0.45, plain([70, 74, 128, 84][i]));
  box([a, b], [2.95, 3.12], [-0.45, -0.3], plain(52));
  if (i === 1) {
    const door = block([a, b], [FOOT, 2.95]);
    face(door, -0.7, plain(20));
    reveal(door, [-0.7, -0.45], plain(34));
    box([a, b], [2.55, 2.66], [-0.55, -0.4], plain(56));
    face(block([a, b], [2.66, 2.95]), -0.44, plain(150));
    box([a, a + 0.1], [FOOT, 2.95], [-0.55, -0.38], plain(50));
    box([b - 0.1, b], [FOOT, 2.95], [-0.55, -0.38], plain(50));
    continue;
  }
  face(block([a, b], [1.7, 2.95]), -0.45, plain([110, 0, 142, 104][i]));
  face(block([a, b], [1.1, 1.7]), -0.44, plain(98));
  box([a, b], [1.66, 1.72], [-0.45, -0.38], plain(52));
  box([a, b], [FOOT, 1.1], [-0.45, -0.32], plain(38));
  box([a + 0.12, b - 0.12], [FOOT + 0.14, 0.98], [-0.32, -0.29], plain(50));
  for (const x of [a, c - 0.03, b - 0.07]) box([x, x + 0.07], [1.1, 2.95], [-0.45, -0.36], plain(50));
}
for (const [a, b] of [[0.08, 0.44], [1.92, 2.24], [3.68, 4], [5.43, 5.75], [7.18, 7.5], [7.56, 7.94]]) {
  // The photo has bright glass where the inner shafts stand.
  box([a, b], [0.75, 3.25], [0, 0.14], a > 1 && a < 7 ? plain(44) : {});
  box([a - 0.04, b + 0.04], [0.4, 0.75], [0, 0.2]);
  box([a - 0.03, b + 0.03], [3.22, 3.48], [0, 0.2]);
  box([a - 0.05, b + 0.05], [3.48, 3.58], [0, 0.24]);
}
// The plinth, and the steps to the door between iron posts.
box([0, W], [0, 0.42], [0, 0.25]);
box([2.1, 3.85], [0, 0.28], [0.25, 0.55], plain(66));
box([2.1, 3.85], [0, 0.14], [0.55, 0.85], plain(72));
for (const x of [2.12, 3.8]) {
  box([x - 0.05, x + 0.05], [0, 1.1], [0.8, 0.9], plain(30));
  box([x - 0.07, x + 0.07], [1.1, 1.2], [0.78, 0.92], plain(30));
  box([x - 0.02, x + 0.02], [0.98, 1.03], [0.1, 0.85], plain(30));
  for (const z of [0.3, 0.45, 0.6]) box([x - 0.012, x + 0.012], [0.2, 1], [z, z + 0.025], plain(30));
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The sign band and the dark cornice over it.
box([0, W], [4.58, 5.02], [0, 0.12]);
run([[0, 5.1], [0.36, 5.12], [0.4, 5.24], [0.48, 5.3], [0.5, 5.42], [0, 5.5]], [-0.05, W + 0.05]);
for (let x = 0.12; x < W; x += 0.4) box([x, x + 0.16], [4.98, 5.12], [0.1, 0.36]);

// The great cornice on its scrolled brackets.
box([0, W], [15.62, 15.95], [0, 0.12]);
box([0, W], [15.88, 15.98], [0, 0.17]);
run([[0, 16.72], [0.52, 16.74], [0.55, 16.88], [0.6, 16.92], [0.7, 17.18], [0.7, 17.26], [0, 17.34]], [-0.08, W + 0.08]);
for (let i = 0; i < 9; i++) {
  const x = 0.25 + i * 0.9;
  const half = i % 2 ? 0.08 : 0.13;
  run([[0, 15.8], [0.12, 15.82], [0.2, 15.95], [0.16, 16.2], [0.28, 16.38], [0.48, 16.45], [0.52, 16.6], [0.48, 16.74], [0, 16.74]], [x - half, x + half]);
}
// The flagpole.
run([[0.1, 9.32], [0.1, 9.42], [4.6, 11.32], [4.6, 11.25]], [3.7, 3.78], plain(190));

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
