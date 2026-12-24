/**
 * Block 633 lot 28: a tall brick warehouse with three arched ways on the
 * street, narrow windows, an iron balcony and an arched tower at its left.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  559 + px / 1.3761,
  235 + py / 1.3761,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00633_0030',
    start: [-29.8, 0.8, 20.1],
    pairs: [
      at(0, 0, 0, 697, 1245),
      at(0, 27.8, 0, 619, 305),
      at(15.2, 27.8, 0, 851, 480),
      at(15.2, 0, 0, 958, 1225),
    ],
    masks: [
      // The sky and the elevated railway.
      [
        seen(125, -300),
        seen(125, -75),
        seen(152, -38),
        seen(171, 0),
        seen(190, 38),
        seen(198, 68),
        seen(188, 76),
        seen(195, 161),
        seen(308, 249),
        seen(320, 245),
        seen(402, 319),
        seen(394, 328),
        seen(413, 424),
        seen(445, 418),
        seen(700, 600),
        seen(700, -300),
      ],
      // The house to the right.
      [
        seen(413, 424),
        seen(445, 418),
        seen(606, 560),
        seen(606, 1275),
        seen(533, 1272),
        seen(497, 985),
      ],
      // The iron balcony.
      [
        seen(209, 335),
        seen(250, 324),
        seen(388, 432),
        seen(392, 475),
        seen(362, 552),
        seen(300, 520),
        seen(222, 462),
        seen(212, 385),
      ],
      // The cornice of the house to the left.
      [
        seen(60, 262),
        seen(124, 300),
        seen(124, 325),
        seen(113, 392),
        seen(60, 380),
      ],
      // The roof of the next house, before the side of the tower.
      [
        [415, 255],
        [459, 302],
        [496, 316],
        [618, 414],
        [640, 442],
        [642, 545],
        [415, 545],
      ],
      // The car.
      [
        seen(428, 1330),
        seen(446, 1282),
        seen(500, 1270),
        seen(606, 1266),
        seen(606, 1420),
        seen(430, 1412),
      ],
      // The railing of the next house and the board.
      [
        seen(120, 1290),
        seen(176, 1308),
        seen(262, 1322),
        seen(264, 1500),
        seen(0, 1500),
        seen(0, 1290),
      ],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, sash } = h;

const W = 15.2;
/** Where the tower and the right part step back. */
const STEP = 22.45;
const TOWER = -0.25;
const RIGHT = -0.2;

type Hole = [number, number, number, number, number, number, number];
type Outline = ReturnType<typeof block>;
/** A window: sides, foot, top, then the greys of glass and blind, and shade. */
const pane = (list: Outline[], wall: number, hole: Hole, rise = 0.15) => {
  const [x0, x1, foot, top, glass, blind, shade] = hole;
  const outline = arched(x0, x1, foot, top - rise, top);
  list.push(outline);
  reveal(outline, [wall - 0.25, wall]);
  sash([x0, x1], [foot, top], wall - 0.25, { glass, wood: 165, blind, shade });
};

const HOLES: Hole[] = [
  [2.1, 2.8, 18.98, 21.5, 95, 190, 0.5],
  [5.35, 6.6, 18.8, 21.35, 60, 150, 0.2],
  [7.2, 8.45, 18.7, 21.25, 55, 150, 0],
  [9, 10.2, 18.62, 21.15, 80, 180, 0.4],
  [12.45, 13.2, 18.45, 20.92, 90, 190, 0.6],
  [2.2, 2.9, 14.97, 17.52, 90, 185, 0.4],
  [5.35, 6.62, 14.87, 17.4, 110, 185, 0.5],
  [7.2, 8.47, 14.8, 17.33, 100, 180, 0.35],
  [9.05, 10.25, 14.72, 17.23, 110, 185, 0.6],
  [12.5, 13.27, 14.65, 17.06, 90, 190, 0.5],
  [2.25, 2.95, 10.87, 13.63, 75, 130, 0.2],
  [5.4, 6.67, 10.79, 13.55, 70, 120, 0.3],
  [7.27, 8.52, 10.74, 13.48, 65, 120, 0],
  [9.1, 10.32, 10.7, 13.41, 75, 120, 0.4],
  [12.55, 13.32, 10.63, 13.35, 75, 130, 0.3],
];
for (const hole of HOLES) {
  pane(openings, 0, hole);
  box([hole[0] - 0.05, hole[1] + 0.08], [hole[2] - 0.14, hole[2]], [0, 0.1]);
}
const LOW: Hole[] = [
  [2, 3.55, 6.85, 9.5, 70, 120, 0],
  [5.45, 6.67, 6.85, 9.46, 65, 120, 0.25],
  [7.3, 8.5, 6.85, 9.43, 60, 120, 0],
  [9.15, 10.3, 6.85, 9.38, 65, 120, 0.15],
  [12.13, 13.55, 6.85, 9.34, 75, 120, 0],
];
for (const hole of LOW) {
  pane(openings, 0, hole);
  // The bars that part each sash in small lights.
  const [x0, x1, foot, top] = hole;
  const bars = x1 - x0 > 1.3 ? 4 : 3;
  for (let i = 1; i < bars; i++) {
    const x = x0 + ((x1 - x0) * i) / bars;
    box([x - 0.02, x + 0.02], [foot, top], [-0.24, -0.2], { tint: 135 });
  }
  for (const part of [0.25, 0.75]) {
    const y = foot + (top - foot) * part;
    box([x0, x1], [y - 0.02, y + 0.02], [-0.24, -0.2], { tint: 135 });
  }
}

// The three arched ways, with their doors deep inside.
const WAYS: Spot[] = [
  [1.45, 4.22],
  [6.3, 9.6],
  [11.55, 14.12],
];
const DEEP = [0.7, 0.85, 0.45];
for (const [i, [x0, x1]] of WAYS.entries()) {
  const deep = DEEP[i];
  const way = arched(x0, x1, 0, 4.42, 4.7);
  openings.push(way);
  reveal(way, [-deep, 0]);
  face(way, -deep, { hidden: true, tint: 88 });
  const front: Spot = [-deep, -deep + 0.07];
  const wood = { hidden: true, tint: 125 };
  box([x0, x1], [3.2, 3.36], front, wood);
  sash([x0, x1], [3.36, 4.7], -deep + 0.03, {
    glass: 45,
    wood: 80,
    blind: 60,
    shade: 0,
  });
  const wide = (x1 - x0) / 2;
  for (const a of [x0, x0 + wide]) {
    const b = a + wide;
    const middle = a + wide / 2;
    box([a, a + 0.16], [0, 3.2], front, wood);
    box([b - 0.16, b], [0, 3.2], front, wood);
    for (const y of [0.05, 1.15, 2.95]) box([a, b], [y, y + 0.2], front, wood);
    sash([a + 0.16, b - 0.16], [1.35, 2.95], -deep + 0.03, {
      glass: 80,
      wood: 125,
      blind: 100,
      shade: 0,
    });
    box([middle - 0.025, middle + 0.025], [1.35, 2.95], front, wood);
    box([a, b], [2.12, 2.17], front, wood);
  }
}

face(block([0, W], [0, STEP]), 0, {}, openings);

// The stone at the foot of the piers.
box([0, 1.45], [1, 1.28], [0, 0.08]);
box([4.22, 6.3], [1, 1.3], [0, 0.12]);
box([4.3, 6], [1, 1.3], [0.12, 0.4]);
box([4.35, 5.95], [0, 1], [0, 0.28]);
box([9.6, 11.55], [0.95, 1.3], [0, 0.1]);

// The stone ledge on its four brackets.
run(
  [
    [0, 6.1],
    [0.35, 6.2],
    [0.35, 6.55],
    [0, 6.83],
  ],
  [0, W]
);
for (const x of [
  [0.8, 4.35],
  [4.95, 10.35],
  [10.95, 14.1],
] as Spot[])
  box(x, [5.5, 5.68], [0, 0.1]);
for (const x of [0.28, 4.4, 10.4, 14.15])
  run(
    [
      [0, 5.15],
      [0.14, 5.2],
      [0.18, 5.6],
      [0.32, 5.9],
      [0.32, 6.18],
      [0, 6.18],
    ],
    [x, x + 0.48]
  );

// The tower: its wall lies back, and ends in an arch.
const tower: Outline[] = [];
pane(tower, TOWER, [2.1, 2.75, 27.45, 31, 100, 190, 0.6], 0.3);
pane(tower, TOWER, [2.1, 2.75, 23.3, 25.35, 100, 190, 0.5]);
box([2.05, 2.8], [27.32, 27.45], [TOWER, TOWER + 0.1]);
const gable = arched(0, 5, STEP, 31.5, 33.9);
slab(gable, [TOWER - 0.26, TOWER], {}, tower);
slab(gable, [-6, TOWER - 0.27], { tint: 110 });
h.band([0, 5], 31.5, 33.9, 0.28, [TOWER, TOWER + 0.2]);

// The middle, under its own cornice.
const middle: Outline[] = [];
pane(middle, 0, [5.2, 6.45, STEP, 25.3, 85, 170, 0.4]);
pane(middle, 0, [7.1, 8.32, STEP, 25.2, 60, 150, 0]);
pane(middle, 0, [8.95, 10.15, STEP, 25.07, 60, 150, 0.2]);
slab(
  [
    [5, STEP],
    [10.95, STEP],
    [10.95, 27.95],
    [5, 28.35],
  ],
  [-0.26, 0],
  {},
  middle
);
box([5, 10.95], [STEP, 27.9], [-12, -0.27], { tint: 110 });
/** A moulding that falls a little to the right, as the photo has it. */
const tilt = (x: Spot, left: Spot, right: Spot, z: Spot) =>
  slab(
    [
      [x[0], left[0]],
      [x[1], right[0]],
      [x[1], right[1]],
      [x[0], left[1]],
    ],
    z
  );
tilt([4.8, 11.1], [27.05, 27.4], [26.65, 26.95], [0, 0.22]);
tilt([4.9, 11], [28.28, 28.4], [27.85, 27.97], [-0.3, 0.06]);

// The right part, with its flat cap.
const right: Outline[] = [];
pane(right, RIGHT, [12.55, 13.3, 22.75, 24.87, 70, 170, 0.3]);
slab(block([10.95, W], [STEP, 28.1]), [RIGHT - 0.26, RIGHT], {}, right);
box([10.95, W], [STEP, 28.1], [-12, RIGHT - 0.27], { tint: 110 });
tilt([10.7, 15.3], [28.25, 28.7], [27.95, 28.35], [-1, 0.08]);

// The small cornices where the wall steps back.
box([1.15, 3.7], [22.45, 22.8], [-0.25, 0.22]);
box([1.25, 3.6], [22.1, 22.45], [0, 0.1]);
box([11.6, 14], [21.8, 22.1], [0, 0.22]);
box([11.7, 13.9], [21.4, 21.8], [0, 0.1]);

// The iron balcony on its struts.
const A = 4.62;
const B = 10.8;
const OUT = 1.1;
const DECK = 21.98;
const iron = { tint: 165 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
bar([A, B], [DECK - 0.16, DECK], [OUT - 0.06, OUT]);
bar([A, B], [DECK - 0.1, DECK], [0, 0.06]);
for (const x of [A, B - 0.06])
  bar([x, x + 0.06], [DECK - 0.16, DECK], [0, OUT]);
for (let z = 0.12; z < OUT - 0.08; z += 0.1)
  box([A, B], [DECK - 0.04, DECK], [z, z + 0.06], { tint: 95 });
for (const up of [0.1, 1.08]) {
  bar([A, B], [DECK + up, DECK + up + 0.04], [OUT - 0.04, OUT]);
  for (const x of [A, B - 0.04])
    bar([x, x + 0.04], [DECK + up, DECK + up + 0.04], [0, OUT]);
}
for (let x = A; x < B; x += 0.13)
  bar([x, x + 0.025], [DECK, DECK + 1.1], [OUT - 0.035, OUT - 0.01]);
for (const x of [A, B - 0.03])
  for (let z = 0.12; z < OUT; z += 0.13)
    bar([x, x + 0.025], [DECK, DECK + 1.1], [z, z + 0.025]);
for (const x of [A, 6.8, 8.75, B - 0.08]) {
  run(
    [
      [0, 20.3],
      [0.1, 20.3],
      [OUT, DECK - 0.16],
      [OUT - 0.12, DECK - 0.16],
      [0, 20.45],
    ],
    [x, x + 0.08],
    iron
  );
  bar([x, x + 0.08], [20.25, DECK], [0, 0.07]);
  bar([x, x + 0.08], [DECK - 0.16, DECK - 0.04], [0, OUT]);
}

body(h, W, STEP);

export const build = (kit: Kit) => house(kit, h, photos);
