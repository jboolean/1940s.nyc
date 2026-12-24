/** 64 Perry Street (block 621 lot 53). */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 6.07;
const TOP = 15.3;
const upper = (px: number, py: number): [number, number] => [
  242 + px / 2.5692,
  124 + py / 2.5692,
];
const lower = (px: number, py: number): [number, number] => [
  242 + px / 2.5692,
  613 + py / 2.5692,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0053',
    start: [-7, 1.6, 17],
    pairs: [
      at(0.57, 12.95, 0, ...upper(316, 510)),
      at(0.57, 10.9, 0, ...upper(318, 782)),
      at(4.4, 12.95, 0, ...upper(720, 672)),
      at(5.38, 10.9, 0, ...upper(812, 935)),
      at(0.57, 9.43, 0, ...upper(333, 998)),
      at(5.38, 9.43, 0, ...upper(828, 1130)),
      at(0, 15.3, 0.4, ...upper(230, 120)),
      at(6.07, 15.3, 0.4, ...upper(858, 445)),
      at(2.41, 3, 0, ...lower(582, 690)),
      at(5.28, 3, 0, ...lower(858, 697)),
      at(1.02, 5.9, 0, ...lower(400, 275)),
      at(0.27, 3.28, 1.1, ...lower(415, 687)),
      at(1.88, 3.28, 1.1, ...lower(640, 687)),
      at(0.27, 1.25, 4.4, ...lower(765, 1005)),
    ],
    masks: [
      [
        upper(0, 0),
        upper(1300, 0),
        upper(1300, 560),
        upper(1100, 550),
        upper(912, 462),
        upper(850, 485),
        upper(862, 447),
        upper(840, 410),
        upper(225, 115),
        upper(0, 20),
      ],
      [
        lower(40, 1130),
        lower(715, 1150),
        lower(790, 1030),
        lower(850, 1160),
        lower(1300, 1175),
        lower(1300, 1359),
        lower(40, 1359),
      ],
      [
        lower(1075, 1050),
        lower(1180, 990),
        lower(1300, 970),
        lower(1300, 1180),
        lower(1075, 1180),
      ],
      [lower(0, 900), lower(190, 1105), lower(190, 1359), lower(0, 1359)],
    ],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

for (const c of [1.07, 2.98, 4.89]) {
  window(c, 0.49, 0.1, [10.9, 12.95, 12.95], -0.2, 140);
  window(c, 0.49, 0.1, [7.4, 9.43, 9.43], -0.2, 130);
  sill(c - 0.56, c + 0.56, 10.87);
  sill(c - 0.56, c + 0.56, 7.37);
}
for (const c of [2.91, 4.78]) {
  window(c, 0.5, 0.1, [3.0, 5.58, 5.75], -0.2, 140);
  sill(c - 0.57, c + 0.57, 2.97);
}

// Simple arched doorway.
const hole = arched(0.45, 1.59, 2.3, 5.25, 5.87);
openings.push(hole);
reveal(hole, [-0.35, 0], { tint: 60 });
face(hole, -0.35, { tint: 45 });
box([0.5, 1.54], [5.13, 5.25], [-0.35, -0.25], { tint: 55 });
box([1.0, 1.04], [2.3, 5.15], [-0.35, -0.3], { tint: 30 });
band([0.3, 1.74], 5.25, 6.02, 0.15, [0, 0.1], { tint: 80 });
box([0.3, 0.45], [2.3, 5.25], [0, 0.08], { tint: 80 });
box([1.59, 1.74], [2.3, 5.25], [0, 0.08], { tint: 80 });
box([0.93, 1.11], [5.95, 6.25], [0, 0.15], { tint: 80 });

// Flat parapet with its cornice, string line and sunk panels.
run(
  [
    [0, 14.7],
    [0.12, 14.75],
    [0.14, 14.92],
    [0.34, 15],
    [0.4, 15.3],
    [0, 15.3],
  ],
  [0, W],
  { tint: 70 }
);
box([0, W], [13.9, 14.02], [0, 0.08], { tint: 70 });
for (const c of [1.07, 2.98, 4.89])
  box([c - 0.55, c + 0.55], [14.15, 14.55], [0, 0.025], { tint: 82 });
body(h, W, TOP);

// Water table, basement window.
box([1.9, W], [2.65, 2.85], [0, 0.08], { tint: 75 });
const low: Spot[][] = [];
for (const c of [4.8]) {
  const o = block([c - 0.5, c + 0.5], [0.5, 1.7]);
  low.push(o);
  reveal(o, [-0.2, 0], { tint: 50 });
  face(o, -0.2, { tint: 35 });
}
face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);

// Stoop: solid flight with thin iron railings.
const STEPS = 12;
const RISE = 2.3 / STEPS;
box([0.25, 1.9], [0, 2.3], [0, 1.1], { tint: 70 });
for (let i = 1; i < STEPS; i += 1)
  box([0.25, 1.9], [0, 2.3 - i * RISE], [1.1 + (i - 1) * 0.3, 1.1 + i * 0.3], {
    tint: 75,
  });
const END = 1.1 + (STEPS - 1) * 0.3;
for (const x of [0.27, 1.88]) {
  const X: Spot = [x - 0.03, x + 0.03];
  run(
    [
      [0.05, 3.25],
      [1.1, 3.25],
      [END, 1.15],
      [END, 1.21],
      [1.1, 3.31],
      [0.05, 3.31],
    ],
    X,
    { tint: 35 }
  );
  for (let z = 0.15; z < END; z += 0.15) {
    const y = z < 1.1 ? 2.3 : 2.3 - ((z - 1.1) / (END - 1.1)) * 2.1;
    box([x - 0.01, x + 0.01], [y, y + 0.97], [z, z + 0.02], { tint: 35 });
  }
  box([x - 0.05, x + 0.05], [0, 1.25], [END, END + 0.1], { tint: 35 });
}
// Area fence.
box([1.95, W], [0.95, 1.0], [4.0, 4.04], { tint: 30 });
for (let x = 2.0; x < W; x += 0.15)
  box([x, x + 0.02], [0, 1.1], [4.0, 4.02], { tint: 30 });

export const build = (kit: Kit) => house(kit, h, photos);
