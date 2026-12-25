/** 422: the right half of a pale twin tenement, stepped parapet. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, arched, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [297 + px / 1.6026, 129 + py / 1.6026];

const W = 7.6;
const TOP = 14.3;
/** The wall below the parapet's steps. */
const LOW = 13.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0038',
    start: [25.3, 1.6, 18.8],
    pairs: [
      at(0, 0, 0, 357, 969),
      at(0, 14.3, 0, 362, 318),
      at(7.6, 14.3, 0, 612, 199),
      at(7.6, 0, 0, 617, 985),
    ],
    masks: [
      // The sky.
      [seen(-20, 0), seen(640, 0), seen(640, 90), seen(478, 110), seen(200, 260), seen(0, 350), seen(-20, 350)],
      // The fire escape and its sign.
      [seen(165, 420), seen(330, 355), seen(385, 385), seen(385, 455), seen(165, 505)],
      [seen(160, 610), seen(330, 560), seen(385, 580), seen(385, 650), seen(160, 690)],
      [seen(155, 805), seen(380, 780), seen(380, 865), seen(155, 885)],
      [seen(145, 1010), seen(380, 995), seen(385, 1080), seen(145, 1090)],
      [seen(210, 970), seen(283, 970), seen(283, 1068), seen(210, 1068)],
      // The board.
      [seen(0, 1315), seen(540, 1345), seen(540, 1500), seen(0, 1500)],
    ],
    levels: [44, 203],
  },
  {
    id: 'nynyma_rec0040_1_00947_0037',
    start: [24.5, 1.7, 17.8],
    pairs: [
      at(0, 0, 0, 450.1, 971.8),
      at(0, 14.3, 0, 433.3, 328),
      at(7.6, 14.3, 0, 678, 189.8),
      at(7.6, 0, 0, 708.9, 984.4),
    ],
    masks: [
      // The sky.
      [[0, 0], [1000, 0], [1000, 150], [678, 186], [433, 325], [0, 420]],
      // The fire escape and sign.
      [[465, 390], [605, 350], [610, 425], [465, 450]],
      [[465, 500], [610, 470], [612, 545], [465, 565]],
      [[462, 630], [612, 610], [615, 680], [462, 690]],
      [[462, 735], [615, 740], [620, 815], [470, 815]],
      // The board.
      [[195, 950], [525, 950], [525, 1055], [195, 1055]],
    ],
    levels: [39, 194],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash, window } = h;

// Upper windows, read off the straightened front.
const BAYS = [1.3, 3.05, 4.95, 6.7];
const HALF = 0.43;
const FLOORS: Spot[] = [
  [3.55, 5.2],
  [6.4, 8.1],
  [8.7, 10.3],
  [11.1, 12.6],
];
FLOORS[0] = [3.5, 5.1];
FLOORS[1] = [6.15, 7.75];
FLOORS[2] = [8.65, 10.2];
FLOORS[3] = [11.05, 12.55];
for (const x of BAYS) {
  for (const [foot, top] of FLOORS) {
    const hole = arched(x - HALF, x + HALF, foot, top - 0.12, top);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    face(hole, -0.2, {});
    box([x - 0.4, x + 0.4], [(foot + top) / 2 - 0.03, (foot + top) / 2 + 0.03], [-0.2, -0.17]);
    h.band([x - 0.55, x + 0.55], top - 0.1, top + 0.08, 0.15, [0, 0.12]);
    box([x - 0.56, x + 0.56], [foot - 0.17, foot], [0, 0.12]);
  }
}
// The ground floor.
for (const x of [1.08, 2.5, 5.05, 6.65]) {
  window(x, 0.41, 0.05, [0.95, 2.55, 2.55], -0.2, 100);
}
const way = block([3.15, 4.4], [0.1, 2.65]);
openings.push(way);
reveal(way, [-0.5, 0]);
face(way, -0.5, {});
box([2.95, 3.15], [0, 2.65], [0, 0.1]);
box([4.4, 4.6], [0, 2.65], [0, 0.1]);
box([2.9, 4.65], [2.65, 2.92], [0, 0.18]);
box([0, 3.15], [0, 0.85], [0, 0.05]);
box([4.4, W], [0, 0.85], [0, 0.05]);
box([0, W], [3.3, 3.42], [0, 0.09]);
// The dark pipe casing at the right end.
box([7.25, 7.55], [0, 2.7], [0, 0.1]);
box([7.18, 7.6], [2.7, 2.82], [0, 0.14]);

// The wall and its stepped parapet.
const crest: [number, number][] = [
  [0, 0],
  [W, 0],
  [W, 14.3],
  [6.55, 14.3],
  [6.55, 13.6],
  [5.7, 13.6],
  [5.7, 14.3],
  [4.6, 14.3],
  [4.6, 14.45],
  [2.0, 14.45],
  [2.0, 14.3],
  [1.1, 14.3],
  [1.1, 13.6],
  [0.3, 13.6],
  [0.3, 14.3],
  [0, 14.3],
];
face(crest, 0, {}, openings);
h.slab(crest.map(([x, y]) => [x, Math.max(y, LOW)] as [number, number]).slice(2), [-0.3, -0.01], { tint: 130 });
for (let i = 2; i < crest.length - 1; i++) {
  const [a, b] = [crest[i], crest[i + 1]];
  if (a[1] === b[1]) box([b[0], a[0]], [a[1], a[1] + 0.09], [-0.32, 0.08], { hidden: true, tint: 95 });
}
for (const x of [[0.3, 1.1], [5.7, 6.55]] as Spot[])
  for (const y of [13.75, 13.95, 14.15]) box(x, [y, y + 0.04], [-0.1, -0.06], { hidden: true, tint: 90 });
box([0, W], [13.05, 13.13], [0, 0.04]);

// The fire escape over the two middle bays.
const LEFT = 1.95;
const RIGHT = 5.55;
const OUT = 1.0;
const iron = { hidden: true, tint: 80 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.4, 6.05, 8.55, 10.95];
DECKS.forEach((y, f) => {
  bar([LEFT, RIGHT], [y - 0.12, y], [OUT - 0.05, OUT]);
  for (let z = 0.1; z < OUT - 0.08; z += 0.13)
    bar([f > 0 && z > 0.45 ? 3.6 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.95, y + 0.99], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.95, y + 0.99], [0, OUT]);
  for (let i = 0; i <= 22; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 22;
    bar([x, x + 0.018], [y, y + 0.96], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1], [0, y - 0.64]], [x, x + 0.04], iron);
  if (f === 0) return;
  // The stair down, rising to the right.
  const low = DECKS[f - 1];
  const from = 2.6;
  const to = 4.0;
  for (const z of [0.45, 0.9])
    h.slab([[from, low], [from + 0.14, low], [to + 0.14, y], [to, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 11; i++) {
    const x = from + ((to - from) * i) / 11;
    const s = low + ((y - low) * i) / 11;
    bar([x - 0.02, x + 0.18], [s - 0.03, s], [0.45, 0.93]);
  }
});
// The drop ladder.
for (const x of [4.75, 5.15]) bar([x, x + 0.035], [2.6, 6.05], [OUT + 0.02, OUT + 0.05]);
for (let s = 2.8; s < 6; s += 0.3) bar([4.75, 5.18], [s, s + 0.025], [OUT + 0.02, OUT + 0.04]);
// The sign on the lowest rail.
box([2.4, 3.75], [3.45, 4.75], [OUT + 0.01, OUT + 0.05]);

body(h, W, LOW);

export const build = (kit: Kit) => house(kit, h, photos);
