/** 424: the left half of a pale twin tenement, stepped parapet. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, arched, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [113 + px / 1.8727, 248 + py / 1.8727];

const W = 7.6;
const LOW = 13.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00947_0038',
    start: [36.9, 1.3, 19.2],
    pairs: [
      at(0, 0, 0, 173, 960),
      at(0, 14.3, 0, 214, 390),
      at(7.6, 14.3, 0, 362, 318),
      at(7.6, 0, 0, 357, 969),
    ],
    masks: [
      // The sky.
      [seen(-20, 0), seen(600, 0), seen(600, 80), seen(555, 110), seen(420, 195), seen(180, 325), seen(175, 530), seen(-20, 530)],
      // The fire escape.
      [seen(190, 500), seen(375, 440), seen(380, 505), seen(190, 545)],
      [seen(180, 665), seen(370, 620), seen(375, 690), seen(180, 720)],
      [seen(170, 860), seen(360, 830), seen(365, 895), seen(170, 920)],
      [seen(155, 1045), seen(360, 1035), seen(360, 1085), seen(155, 1085)],
      // The car and the board.
      [seen(-20, 1225), seen(130, 1240), seen(130, 1400), seen(-20, 1400)],
      [seen(330, 1355), seen(580, 1355), seen(580, 1500), seen(330, 1500)],
    ],
    levels: [50, 226],
  },
  {
    id: 'nynyma_rec0040_1_00947_0037',
    start: [36.8, 1.5, 18.8],
    pairs: [
      at(0, 0, 0, 272.1, 967.1),
      at(0, 14.3, 0, 292.4, 408),
      at(7.6, 14.3, 0, 433.1, 328.2),
      at(7.6, 0, 0, 450.2, 973.2),
    ],
    masks: [
      // The sky.
      [[0, 0], [1000, 0], [1000, 180], [678, 186], [433, 325], [290, 405], [0, 560]],
      // The fire escape.
      [[292, 470], [395, 455], [395, 515], [292, 525]],
      [[290, 570], [395, 555], [395, 615], [290, 625]],
      [[288, 665], [395, 655], [395, 720], [288, 725]],
      [[288, 775], [395, 770], [395, 830], [288, 832]],
      // The car and the board.
      [[115, 910], [272, 910], [272, 1000], [115, 1000]],
      [[195, 950], [525, 950], [525, 1055], [195, 1055]],
    ],
    levels: [55, 216],
  },
];

const h = maker();
const { openings, box, reveal, face, run, window, sash } = h;

const BAYS = [1.2, 2.98, 4.9, 6.68];
const HALF = 0.43;
const FLOORS: Spot[] = [
  [3.5, 5.1],
  [6.15, 7.75],
  [8.65, 10.2],
  [11.05, 12.55],
];
BAYS.forEach((x, i) => {
  FLOORS.forEach(([foot, top], f) => {
    const hole = arched(x - HALF, x + HALF, foot, top - 0.12, top);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.2, {
      glass: f >= 2 ? 110 + ((i * 41 + f * 29) % 70) : 55 + ((i * 41 + f * 29) % 50),
      wood: f >= 2 ? 120 : 95,
      blind: 185 - ((i + 2 * f) % 3) * 30,
      shade: [0.5, 0.25, 0.65, 0.4, 0.15][(i * 2 + f) % 5],
    });
    h.band([x - 0.55, x + 0.55], top - 0.1, top + 0.08, 0.15, [0, 0.12]);
    box([x - 0.56, x + 0.56], [foot - 0.17, foot], [0, 0.12]);
  });
});
// The ground floor.
for (const x of [0.97, 2.55, 5.3, 6.72]) {
  window(x, 0.41, 0.05, [0.95, 2.55, 2.55], -0.2, 100);
}
const way = block([3.2, 4.35], [0.1, 2.65]);
openings.push(way);
reveal(way, [-0.5, 0]);
face(way, -0.5, {});
box([3.0, 3.2], [0, 2.65], [0, 0.1]);
box([4.35, 4.55], [0, 2.65], [0, 0.1]);
box([2.95, 4.6], [2.65, 2.92], [0, 0.18]);
box([0, 3.2], [0, 0.85], [0, 0.05]);
box([4.35, W], [0, 0.85], [0, 0.05]);
box([0, W], [3.3, 3.42], [0, 0.09]);

// The wall and its stepped parapet.
const crest: [number, number][] = [
  [0, 0],
  [W, 0],
  [W, 14.3],
  [6.55, 14.3],
  [6.55, 13.6],
  [5.65, 13.6],
  [5.65, 14.3],
  [5.4, 14.3],
  [5.4, 14.45],
  [2.75, 14.45],
  [2.75, 14.3],
  [1.8, 14.3],
  [1.8, 13.6],
  [0.95, 13.6],
  [0.95, 14.3],
  [0.25, 14.3],
  [0.25, 14.25],
  [0, 14.25],
];
face(crest, 0, {}, openings);
h.slab(crest.map(([x, y]) => [x, Math.max(y, LOW)] as [number, number]).slice(2), [-0.3, -0.01], { tint: 130 });
for (let i = 2; i < crest.length - 1; i++) {
  const [a, b] = [crest[i], crest[i + 1]];
  if (a[1] === b[1]) box([b[0], a[0]], [a[1], a[1] + 0.09], [-0.32, 0.08], { hidden: true, tint: 95 });
}
for (const x of [[0.95, 1.8], [5.65, 6.55]] as Spot[])
  for (const y of [13.75, 13.95, 14.15]) box(x, [y, y + 0.04], [-0.1, -0.06], { hidden: true, tint: 90 });
box([0, W], [13.05, 13.13], [0, 0.04]);

// The fire escape over the left bays.
const LEFT = 0.5;
const RIGHT = 4.2;
const OUT = 1.0;
const iron = { hidden: true, tint: 75 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [3.4, 6.05, 8.55, 10.95];
DECKS.forEach((y, f) => {
  bar([LEFT, RIGHT], [y - 0.12, y], [OUT - 0.05, OUT]);
  for (let z = 0.1; z < OUT - 0.08; z += 0.13)
    bar([f > 0 && z > 0.45 ? 2.55 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.95, y + 0.99], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.95, y + 0.99], [0, OUT]);
  for (let i = 0; i <= 22; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 22;
    bar([x, x + 0.018], [y, y + 0.96], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.1], [OUT - 0.2, y - 0.1], [0, y - 0.64]], [x, x + 0.04], iron);
  if (f === 0) return;
  // The stair down, rising to the left.
  const low = DECKS[f - 1];
  const from = 2.9;
  const to = 1.45;
  for (const z of [0.45, 0.9])
    h.slab([[from, low], [from + 0.14, low], [to + 0.14, y], [to, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 11; i++) {
    const x = from + ((to - from) * i) / 11;
    const s = low + ((y - low) * i) / 11;
    bar([x - 0.02, x + 0.18], [s - 0.03, s], [0.45, 0.93]);
  }
});
// The drop ladder.
for (const x of [0.55, 0.95]) bar([x, x + 0.035], [2.6, 6.05], [OUT + 0.02, OUT + 0.05]);
for (let s = 2.8; s < 6; s += 0.3) bar([0.55, 0.98], [s, s + 0.025], [OUT + 0.02, OUT + 0.04]);

body(h, W, LOW);

export const build = (kit: Kit) => house(kit, h, photos);
