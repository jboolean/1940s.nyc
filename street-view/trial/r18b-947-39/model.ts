/** 420: dark brick tenement with a wooden shopfront. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, arched, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [239 + px / 1.7007, 148 + py / 1.7007];

const W = 7.6;
const TOP = 13.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0039',
    start: [-19.8, 1.1, 16.6],
    pairs: [
      at(0, 0, 0, 299, 950),
      at(0, 13.5, 0, 342, 218),
      at(7.6, 13.5, 0, 549, 356),
      at(7.6, 0, 0, 522, 948),
    ],
    masks: [
      // The sky.
      [seen(0, 0), seen(660, 0), seen(660, 372), seen(625, 345), seen(555, 292), seen(400, 175), seen(212, 30), seen(180, 25), seen(0, 25)],
      // The men.
      [seen(268, 1230), seen(326, 1228), seen(318, 1370), seen(272, 1370)],
      [seen(388, 1250), seen(432, 1250), seen(425, 1380), seen(390, 1380)],
      // The board.
      [seen(30, 1345), seen(640, 1345), seen(640, 1500), seen(30, 1500)],
    ],
    levels: [1, 210],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash } = h;

const BAYS = [0.75, 2.6, 4.48, 6.38];
const HALF = 0.42;
const FLOORS: Spot[] = [
  [3.45, 5.3],
  [6.25, 8.1],
  [9.1, 10.9],
  [11.5, 13.2],
];
const blinds = [
  [0.3, 0.6, 0.2, 0.7],
  [0.5, 0.2, 0.4, 0.3],
  [0.2, 0.4, 0.6, 0.5],
  [0.4, 0.3, 0.3, 0.6],
];
FLOORS[2] = [8.95, 10.75];
FLOORS[3] = [11.4, 13.05];
FLOORS[1] = [6.55, 8.3];
FLOORS[0] = [3.6, 5.45];
FLOORS[1] = [6.2, 8.05];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = arched(x - HALF, x + HALF, foot, top - 0.12, top);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.2, {
      glass: 70 + ((i * 37 + f * 53) % 60),
      wood: 150,
      blind: 170 - ((i + f) % 3) * 30,
      shade: blinds[f][i],
    });
    // Lintel: a shallow arched hood.
    h.band([x - 0.56, x + 0.56], top - 0.1, top + 0.08, 0.16, [0, 0.13]);
    box([x - 0.54, x + 0.54], [foot - 0.18, foot], [0, 0.13]);
  });
});

// The shopfront: two show windows, the shop door, the house door.
const shop = [
  block([0.3, 2.4], [0.55, 2.7]),
  block([2.5, 3.95], [0.1, 2.7]),
  block([4.05, 6.05], [0.55, 2.7]),
  block([6.25, 7.35], [0.1, 2.7]),
];
shop.forEach((hole, i) => {
  openings.push(hole);
  const z = i === 1 ? -0.7 : i === 3 ? -0.5 : -0.12;
  reveal(hole, [z, 0]);
  face(hole, z, {});
});
for (const x of [0.22, 2.43, 3.99, 6.15, 7.45]) {
  box([x - 0.07, x + 0.07], [0, 2.75], [0, 0.14]);
  box([x - 0.1, x + 0.1], [2.55, 2.75], [0, 0.18]);
}
for (const x of [[0.29, 2.4], [4.06, 6.08]] as Spot[]) {
  box(x, [0.45, 0.55], [0, 0.18]);
  box(x, [0, 0.45], [0, 0.08]);
}
box([0, W], [2.75, 3.1], [0, 0.14]);
run([[0, 3.1], [0.25, 3.14], [0.35, 3.3], [0, 3.38]], [0, W]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 14.5], [0.6, 14.55], [0.68, 14.7], [0.68, 14.75], [0, 14.8]], [0, W], { hidden: true, tint: 70 });
box([0, W], [13.45, 13.6], [0, 0.12]);
box([0, W], [13.6, 14.55], [0, 0.07]);
box([0, W], [14.35, 14.55], [0, 0.28]);
for (let i = 0; i < 9; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 8;
  run([[0.06, 13.65], [0.18, 13.7], [0.24, 14], [0.55, 14.25], [0.58, 14.56], [0.06, 14.56]], [x - 0.11, x + 0.11]);
}

// The fire escape over the middle bays.
const LEFT = 2.0;
const RIGHT = 5.9;
const OUT = 0.95;
const iron = { hidden: true, tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.45, 6.1, 8.8, 11.3];
DECKS.forEach((y, f) => {
  bar([LEFT, RIGHT], [y - 0.1, y], [OUT - 0.05, OUT]);
  for (let z = 0.1; z < OUT - 0.08; z += 0.13) bar([LEFT, RIGHT], [y - 0.03, y], [z, z + 0.04]);
  for (const up of [0.4, 0.9]) {
    bar([LEFT, RIGHT], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 18; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 18;
    bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1], [0, y - 0.54]], [x, x + 0.04], iron);
  if (f === 0) return;
  // The ladder down.
  const low = DECKS[f - 1];
  for (const x of [4.0, 4.45]) bar([x, x + 0.04], [low, y], [0.6, 0.64]);
  for (let s = low + 0.3; s < y; s += 0.3) bar([4.0, 4.45], [s, s + 0.025], [0.6, 0.63]);
});
for (const x of [4.0, 4.45]) bar([x, x + 0.04], [2.6, 3.45], [0.6, 0.64]);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
