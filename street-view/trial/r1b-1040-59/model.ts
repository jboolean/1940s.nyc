/** Block 1040 lot 59: a loft front, triple windows in one tall recess, over a shopfront with a loading step. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  25 + px / 1.3158,
  275 + py / 1.3158,
];
const W = 7.6;
const TOP = 17.9;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01040_0059',
    start: [-9, 3.8, 23.9],
    pairs: [
      at(0, 0, 0, 85, 1335),
      at(0, 17.9, 0, 97, 345),
      at(7.6, 17.9, 0, 425, 434),
      at(7.6, 0, 0, 463, 1275),
    ],
    masks: [
      // The sky.
      [
        seen(-30, -200),
        seen(760, -200),
        seen(760, 180),
        seen(655, 154),
        seen(540, 124),
        seen(320, 62),
        seen(108, 0),
        seen(90, 0),
        seen(60, 38),
        seen(0, 134),
        seen(-30, 180),
      ],
      // The two men on the loading step.
      [
        seen(484, 1142),
        seen(496, 1117),
        seen(514, 1119),
        seen(522, 1180),
        seen(518, 1215),
        seen(524, 1274),
        seen(488, 1281),
        seen(490, 1215),
      ],
      [
        seen(518, 1150),
        seen(550, 1132),
        seen(552, 1109),
        seen(570, 1111),
        seen(582, 1150),
        seen(583, 1204),
        seen(576, 1264),
        seen(542, 1267),
        seen(536, 1180),
      ],
      // The board and its pointer.
      [
        seen(258, 1384),
        seen(441, 1372),
        seen(441, 1340),
        seen(464, 1307),
        seen(487, 1340),
        seen(488, 1368),
        seen(720, 1352),
        seen(720, 1600),
        seen(258, 1600),
      ],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab } = h;

// The tall recess, with three windows on each of three floors.
const BACK = -0.22;
const GLASS = -0.42;
const recess = block([0.85, 6.81], [5.72, 17.3]);
openings.push(recess);
reveal(recess, [BACK, 0]);
const panes: typeof openings = [];
const ACROSS: Spot[] = [
  [0.9, 2.7],
  [2.95, 4.73],
  [4.98, 6.78],
];
const FLOORS: Spot[] = [
  [5.74, 8.45],
  [9.86, 12.54],
  [14.08, 16.7],
];
for (const [foot, top] of FLOORS) {
  for (const [a, b] of ACROSS) {
    const pane = block([a, b], [foot, top]);
    panes.push(pane);
    reveal(pane, [GLASS, BACK]);
    face(pane, GLASS);
  }
  // The pilasters between them, and the lintel.
  for (const x of [2.82, 4.85]) {
    box([x - 0.09, x + 0.09], [foot, top], [BACK, BACK + 0.07]);
    box([x - 0.12, x + 0.12], [top - 0.3, top - 0.18], [BACK, BACK + 0.1]);
  }
  box([0.85, 6.81], [top + 0.04, top + 0.3], [BACK, BACK + 0.08]);
  box([0.85, 6.81], [top + 0.3, top + 0.38], [BACK, BACK + 0.16]);
  if (foot > 6)
    run(
      [
        [BACK, foot - 0.44],
        [BACK + 0.05, foot - 0.42],
        [BACK + 0.07, foot - 0.25],
        [BACK + 0.14, foot - 0.2],
        [BACK + 0.14, foot - 0.02],
        [BACK, foot],
      ],
      [0.85, 6.81]
    );
}
face(recess, BACK, {}, panes);

// The cornice over the shopfront.
run(
  [
    [0, 5.22],
    [0.06, 5.25],
    [0.08, 5.4],
    [0.16, 5.46],
    [0.18, 5.6],
    [0, 5.66],
  ],
  [0, W]
);
box([0, 0.85], [5.9, 6], [0, 0.03]);
box([6.81, W], [5.9, 6], [0, 0.03]);
run(
  [
    [0, 4.36],
    [0.1, 4.4],
    [0.14, 4.58],
    [0, 4.64],
  ],
  [0.2, 2.45]
);
// The awning.
run(
  [
    [0, 5.06],
    [0, 5.12],
    [0.62, 4.83],
    [0.62, 4.78],
  ],
  [2.28, W]
);

// The double door, a step up.
const door = block([0.5, 2.4], [0.65, 4.28]);
openings.push(door);
reveal(door, [-0.5, 0]);
face(door, -0.5);
box([0.5, 2.4], [3.68, 3.82], [-0.5, -0.4]);
box([0.48, 2.42], [0.54, 0.65], [0, 0.14]);

// The shop window over its panels.
const shop = block([2.72, 5.03], [1.42, 4.18]);
openings.push(shop);
reveal(shop, [-0.15, 0]);
face(shop, -0.15);
box([2.72, 5.03], [3.62, 3.7], [-0.15, -0.05]);
box([2.72, 5.03], [2.08, 2.16], [-0.15, -0.08]);
box([2.7, 5.03], [1.32, 1.42], [0, 0.1]);

// The entrance to the loading step.
const DECK = 0.76;
const way = block([5.33, 7.4], [DECK, 4.2]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6);
const dark = { hidden: true, tint: 28 };
box([5.33, 7.4], [4.17, 4.198], [-0.6, -0.01], dark);
box([0.5, 2.4], [4.25, 4.278], [-0.5, -0.01], dark);
box([5.33, 7.4], [3.6, 3.7], [-0.6, -0.5]);

// The pilasters of the shopfront with their capitals.
for (const [a, b] of [
  [0, 0.48],
  [2.42, 2.68],
  [5.06, 5.31],
  [7.42, W],
]) {
  box([a, b], [0, 3.65], [0, 0.07]);
  box([a, b], [3.65, 4.1], [0, 0.12]);
  box([a, b], [4.1, 4.28], [0, 0.2]);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The wooden loading step on its legs, with two treads at the left.
box([4.98, W], [0.42, DECK], [0, 1.2]);
for (const x of [5.05, 6.3, 7.45])
  for (const z of [0.1, 1.08])
    box([x, x + 0.1], [-0.3, 0.42], [z, z + 0.1], { tint: 45 });
box([4.68, 4.98], [0.46, 0.53], [0.3, 1.15]);
box([4.4, 4.75], [0.2, 0.27], [0.3, 1.15]);
for (const z of [0.3, 1.1])
  slab(
    [
      [4.42, 0],
      [4.98, 0],
      [4.98, 0.46],
      [4.72, 0.46],
      [4.72, 0.2],
      [4.42, 0.2],
    ],
    [z, z + 0.04]
  );

// The bracketed cornice.
box([0, W], [17.6, 18.6], [0, 0.1]);
run(
  [
    [0, 17.35],
    [0.12, 17.4],
    [0.16, 17.55],
    [0, 17.62],
  ],
  [0.1, W]
);
run(
  [
    [0, 18.42],
    [0.58, 18.44],
    [0.6, 18.56],
    [0.68, 18.76],
    [0.74, 18.97],
    [0, 19.02],
  ],
  [0, W]
);
const BRACKETS = [0.32, 2.66, 4.7, 7.12];
for (const x of BRACKETS)
  run(
    [
      [0, 17.15],
      [0.12, 17.16],
      [0.22, 17.3],
      [0.24, 17.7],
      [0.34, 17.95],
      [0.52, 18.15],
      [0.56, 18.44],
      [0, 18.44],
    ],
    [x - 0.17, x + 0.17]
  );
for (let i = 0; i < 3; i++) {
  const a = BRACKETS[i] + 0.17;
  const b = BRACKETS[i + 1] - 0.17;
  box([a + 0.1, b - 0.1], [17.7, 17.98], [0, 0.14]);
  box([a, b], [18.08, 18.2], [0, 0.18]);
  for (let k = 1; k < 4; k++) {
    const x = a + ((b - a) * k) / 4;
    box([x - 0.08, x + 0.08], [18.2, 18.44], [0, 0.48]);
  }
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
