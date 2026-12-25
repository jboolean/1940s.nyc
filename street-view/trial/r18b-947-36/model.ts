/** 426: dark brick tenement with two shopfronts and a doorway. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, arched, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [268 + px / 1.773, 162 + py / 1.773];

const W = 7.6;
const TOP = 14.1;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0036',
    start: [-21.5, 1.2, 15.9],
    pairs: [
      at(0, 0, 0, 328, 928),
      at(0, 14.1, 0, 368, 232),
      at(7.6, 14.1, 0, 540, 362),
      at(7.6, 0, 0, 517, 923),
    ],
    masks: [
      // The sky.
      [seen(0, 0), seen(160, 0), seen(188, 36), seen(360, 176), seen(515, 312), seen(600, 340), seen(600, 0)],
      // The lamp post and its lamp.
      [seen(232, 848), seen(262, 815), seen(318, 828), seen(336, 910), seen(295, 915), seen(290, 850), seen(268, 860), seen(264, 1000), seen(260, 1400), seen(220, 1400), seen(240, 1260), seen(243, 1000), seen(245, 870)],
      // The board.
      [seen(0, 1340), seen(590, 1340), seen(590, 1500), seen(0, 1500)],
    ],
    levels: [9, 187],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash } = h;

const BAYS = [0.68, 2.62, 4.52, 6.4];
const HALF = 0.42;
const FLOORS: Spot[] = [
  [3.55, 5.4],
  [6.25, 8.05],
  [9.0, 10.75],
  [11.55, 13.15],
];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = arched(x - HALF, x + HALF, foot, top - 0.12, top);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.2, {
      glass: 60 + ((i * 43 + f * 31) % 70),
      wood: 140,
      blind: 165 - ((i + f) % 3) * 30,
      shade: [0.3, 0.55, 0.2, 0.45, 0.65][(i + f * 3) % 5],
    });
    h.band([x - 0.56, x + 0.56], top - 0.1, top + 0.08, 0.16, [0, 0.13]);
    box([x - 0.56, x + 0.56], [foot - 0.18, foot], [0, 0.13]);
  });
});

// The ground floor: a show window at each end, the doorway between.
const shop = [
  block([0.15, 2.05], [0.6, 2.75]),
  block([2.25, 2.95], [0.1, 2.75]),
  block([3.1, 4.85], [0.1, 2.75]),
  block([5.1, 5.65], [0.1, 2.75]),
  block([5.8, 7.45], [0.6, 2.75]),
];
shop.forEach((hole, i) => {
  openings.push(hole);
  const z = i === 2 ? -0.6 : i === 0 || i === 4 ? -0.12 : -0.3;
  reveal(hole, [z, 0]);
  face(hole, z, {});
});
for (const x of [0.07, 2.15, 3.02, 4.97, 5.72, 7.52]) {
  box([x - 0.07, x + 0.07], [0, 2.8], [0, 0.14]);
  box([x - 0.1, x + 0.1], [2.6, 2.8], [0, 0.18]);
}
for (const x of [[0.14, 2.08], [5.79, 7.45]] as Spot[]) {
  box(x, [0.48, 0.6], [0, 0.2]);
  box(x, [0, 0.48], [0, 0.08]);
}
box([3.98, 4.04], [0.1, 2.75], [-0.6, -0.55]);
box([0, W], [2.8, 3.1], [0, 0.14]);
run([[0, 3.1], [0.28, 3.15], [0.42, 3.35], [0, 3.45]], [0, W + 0.05]);
for (let x = 0.15; x < W; x += 0.28) box([x, x + 0.1], [3.02, 3.13], [0.14, 0.24]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 15.05], [0.6, 15.08], [0.66, 15.16], [0.66, 15.2], [0, 15.22]], [0, W]);
box([0, W], [13.55, 13.72], [0, 0.12]);
box([0, W], [14.1, 15.1], [0, 0.07]);
box([0, W], [14.9, 15.1], [0, 0.28]);
for (let i = 0; i < 9; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 8;
  run([[0.06, 14.2], [0.18, 14.25], [0.24, 14.55], [0.55, 14.8], [0.58, 15.11], [0.06, 15.11]], [x - 0.11, x + 0.11]);
}

// The fire escape over the middle bays.
const LEFT = 1.95;
const RIGHT = 6.0;
const OUT = 0.95;
const iron = { hidden: true, tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.55, 6.15, 8.85, 11.4];
DECKS.forEach((y, f) => {
  bar([LEFT, RIGHT], [y - 0.1, y], [OUT - 0.05, OUT]);
  for (let z = 0.1; z < OUT - 0.08; z += 0.13) bar([LEFT, RIGHT], [y - 0.03, y], [z, z + 0.04]);
  for (const up of [0.4, 0.9]) {
    bar([LEFT, RIGHT], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 20; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 20;
    bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1], [0, y - 0.54]], [x, x + 0.04], iron);
  if (f === 0) return;
  const low = DECKS[f - 1];
  for (const x of [4.15, 4.6]) bar([x, x + 0.04], [low, y], [0.6, 0.64]);
  for (let s = low + 0.3; s < y; s += 0.3) bar([4.15, 4.6], [s, s + 0.025], [0.6, 0.63]);
});
for (const x of [4.15, 4.6]) bar([x, x + 0.04], [2.7, 3.55], [OUT + 0.02, OUT + 0.05]);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
