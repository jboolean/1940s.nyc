/** 56 Perry Street (block 621 lot 58): a corner tenement of five floors. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const upper = (px: number, py: number): [number, number] => [286 + px / 3.6320, 188 + py / 3.6320];
const lower = (px: number, py: number): [number, number] => [286 + px / 3.6232, 561 + py / 3.6232];

const W = 11.21;
const TOP = 19.2;
const YARD = 1.85;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0056',
    start: [19, 1.6, 15],
    pairs: [
      at(9.58, 15.35, 0, ...upper(536, 734)),
      at(7.6, 15.35, 0, ...upper(463, 790)),
      at(0.65, 15.35, 0, ...upper(250, 1042)),
      at(0, 20, 0.9, ...upper(122, 678)),
      at(9.58, 12.15, 0, ...upper(548, 1135)),
      at(9.58, 5.42, 0, ...lower(570, 575)),
      at(9.58, 2.1, 0, ...lower(588, 1005)),
      at(7.6, 2.1, 0, ...lower(505, 1018)),
      at(W, 2.1, 0, ...lower(656, 1017)),
      at(4.8, 1.35, YARD, ...lower(188, 1125)),
      at(6.4, 1.35, YARD, ...lower(290, 1110)),
    ],
    masks: [
      // The woman on the sidewalk.
      [lower(338, 1068), lower(364, 1068), lower(390, 1120), lower(388, 1302), lower(325, 1298), lower(310, 1140)],
      // The stoop of the house to the right.
      [lower(540, 1120), lower(720, 990), lower(770, 990), lower(770, 1310), lower(540, 1310)],
      // The sky.
      [upper(-60, -60), upper(760, -60), upper(640, 0), upper(500, 130), upper(320, 450), upper(122, 676), upper(150, 710), upper(208, 718), upper(224, 850), upper(224, 915), upper(-60, 905)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window } = h;

const BAYS = [1.15, 3.05, 5.65, 8.1, 10.08];
const FLOORS: Spot[] = [
  [5.42, 7.4],
  [8.9, 10.85],
  [12.15, 14.05],
  [15.35, 17.25],
];
for (const x of BAYS) {
  for (const [floor, [foot, top]] of FLOORS.entries()) {
    window(x, 0.5, 0.08, [foot, top, top], -0.22, 100);
    const middle = (foot + top) / 2;
    box([x - 0.42, x + 0.42], [middle - 0.04, middle + 0.04], [-0.22, -0.16]);
    box([x - 0.62, x + 0.62], [top + 0.08, top + 0.36], [0, 0.13]);
    box([x - 0.62, x + 0.62], [foot - 0.12, foot], [0, 0.12]);
  }
}
box([0, W], [15.1, 15.23], [0, 0.08]);
box([0, W], [11.6, 11.95], [0, 0.1]);
run([[0, 4.92], [0.06, 4.94], [0.08, 5.12], [0.18, 5.32], [0, 5.3]], [0, W]);
box([0, W], [1.96, 1.98], [0, 0.1]);

for (const x of [1.15, 3.05, 8.1, 10.08]) {
  window(x, 0.5, 0.09, [2.1, 4.2, 4.2], -0.25, 100);
  box([x - 0.44, x + 0.44], [3.1, 3.18], [-0.25, -0.18]);
  box([x - 0.62, x + 0.62], [4.2, 4.45], [0, 0.08]);
}
const LANDING = 1.26;
const way = block([5.1, 6.1], [LANDING, 4.1]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7, { hidden: true, tint: 45 });
for (const x of [[4.74, 5.08], [6.12, 6.46]] as Spot[]) {
  box(x, [LANDING, 4.1], [0, 0.26]);
  box([x[0] - 0.04, x[1] + 0.04], [3.88, 4.1], [0, 0.32]);
}
box([4.7, 6.5], [4.1, 4.75], [0, 0.32]);
box([4.6, 6.6], [4.75, 4.95], [0, 0.45]);

face(block([0, W], [0, TOP]), 0, {}, openings);

run([[0, 19.25], [0.68, 19.3], [0.7, 19.55], [0.8, 19.65], [0.9, 19.92], [0.9, 20], [0, 20.05]], [0, W]);
box([0, W], [17.85, 18.05], [0, 0.14]);
box([0, W], [18.05, 19.25], [0, 0.08]);
box([0, W], [18.98, 19.25], [0, 0.3]);
for (let i = 0; i < 13; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 12;
  run([[0.08, 18.3], [0.2, 18.34], [0.26, 18.65], [0.6, 18.95], [0.64, 19.27], [0.08, 19.27]], [x - 0.11, x + 0.11]);
}

// The fire escape over the two left bays.
const LEFT = 0.5;
const RIGHT = 4.1;
const OUT = 1.1;
const iron = { tint: 48 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [5.32, 8.75, 12, 15.2];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.16; z < OUT - 0.08; z += 0.1)
    bar([z > 0.5 && floor > 0 ? 2.8 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.88, y + 0.91], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.88, y + 0.91], [0, OUT]);
  for (let i = 0; i <= 20; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 20;
    bar([x, x + 0.018], [y, y + 0.88], [OUT - 0.025, OUT - 0.007]);
  }
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 2.8;
  const to = 1.5;
  for (const z of [0.52, 0.98])
    slab([[to, low], [to + 0.12, low], [from + 0.12, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.02, x + 0.16], [step - 0.03, step], [0.52, 1]);
  }
}

// The stoop.
const STAIRS: Spot = [4.8, 6.4];
box(STAIRS, [0, LANDING], [0, 0.6]);
for (let i = 1; i < 7; i++)
  box(STAIRS, [0, LANDING - i * 0.18], [0.6 + (i - 1) * 0.23, 0.6 + i * 0.23]);
for (const x of STAIRS) {
  run([[0.55, 2.02], [0.6, 2.1], [YARD, 1.12], [YARD, 1.02]], [x - 0.04, x + 0.04]);
  box([x - 0.13, x + 0.13], [0, 0.4], [YARD - 0.13, YARD + 0.13]);
  box([x - 0.075, x + 0.075], [0.4, 1.12], [YARD - 0.075, YARD + 0.075]);
  box([x - 0.08, x + 0.08], [1.12, 1.35], [YARD - 0.08, YARD + 0.08]);
}

for (const [a, b] of [[0, 4.67], [6.53, W]]) {
  box([a, b], [0, 0.14], [YARD - 0.15, YARD]);
  box([a, b], [0.9, 0.96], [YARD - 0.1, YARD - 0.04]);
  for (let x = a + 0.05; x < b; x += 0.13)
    box([x, x + 0.035], [0.14, 0.92], [YARD - 0.09, YARD - 0.05]);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
