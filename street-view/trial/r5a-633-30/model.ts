/** 633-30: a light brick tenement of five floors with a front fire escape. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [375 + px / 1.4409, 310 + py / 1.4409];

const W = 7.6;
const TOP = 16.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00633_0030',
    start: [-19.3, 1.7, 15.4],
    pairs: [
      at(0, 0, 0, 459, 1271),
      at(0, 16.5, 0, 435, 380),
      at(7.6, 16.5, 0, 638, 509),
      at(7.6, 0, 0, 689, 1241),
    ],
    masks: [
      // The car and the board.
      [seen(-10, 1258), seen(150, 1255), seen(215, 1295), seen(275, 1335), seen(300, 1360), seen(530, 1335), seen(538, 1425), seen(90, 1480), seen(-10, 1480)],
      // The fire escape.
      [seen(188, 280), seen(245, 272), seen(365, 340), seen(372, 400), seen(335, 410), seen(325, 500), seen(380, 535), seen(385, 598), seen(355, 610), seen(345, 700), seen(398, 725), seen(405, 782), seen(385, 800), seen(392, 920), seen(408, 1035), seen(372, 1040), seen(368, 1000), seen(250, 995), seen(225, 930), seen(285, 920), seen(320, 790), seen(222, 765), seen(215, 700), seen(275, 690), seen(310, 600), seen(212, 555), seen(202, 500), seen(265, 480), seen(300, 400), seen(195, 345)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, sash, band } = h;

// Share of each window the blind covers, floor by floor from the second up.
const SHADES = [
  [0.55, 0.45, 0.3, 0.4],
  [0.5, 0.55, 0.2, 0.3],
  [0.4, 0.3, 0.45, 0.2],
  [0.45, 0.2, 0.15, 0.25],
];
const BAYS = [1.08, 2.8, 4.55, 6.38];
const HALF = 0.41;
const FLOORS: Spot[] = [
  [4.7, 6.45],
  [7.7, 9.45],
  [10.6, 12.35],
  [13.6, 15.35],
];
for (const [floor, [foot, top]] of FLOORS.entries()) {
  for (const [i, x] of BAYS.entries()) {
    const o = block([x - HALF, x + HALF], [foot, top]);
    openings.push(o);
    reveal(o, [-0.2, 0]);
    sash([x - HALF, x + HALF], [foot, top], -0.2, { glass: 70 + ((i + floor) % 3) * 12, wood: 165, blind: 205 - ((i * 7 + floor * 11) % 30), shade: SHADES[floor][i] });
    // Lintel hood and sill.
    box([x - 0.6, x + 0.6], [top, top + 0.24], [0, 0.07]);
    box([x - 0.68, x + 0.68], [top + 0.24, top + 0.36], [0, 0.14]);
    box([x - 0.5, x + 0.5], [foot - 0.14, foot], [0, 0.12]);
    // The patterned panel under the sill.
    if (floor > 0) box([x - 0.45, x + 0.45], [foot - 0.85, foot - 0.22], [0, 0.04]);
  }
  box([0, W], [top - 0.3, top - 0.18], [0, 0.04]);
}

// The band over the ground floor, and the water table.
box([0, W], [4.12, 4.45], [0, 0.18]);
box([0, W], [1.3, 1.45], [0, 0.1]);

// Arched ground-floor windows.
for (const [i, x] of [1.55, 6.45].entries()) {
  const o = arched(x - 0.5, x + 0.5, 1.5, 3.1, 3.45);
  openings.push(o);
  reveal(o, [-0.22, 0]);
  sash([x - 0.5, x + 0.5], [1.5, 3.45], -0.22, { glass: 75, wood: 160, blind: 210, shade: i ? 0.4 : 0.62 });
  band([x - 0.5, x + 0.5], 3.1, 3.45, 0.14, [0, 0.08]);
  box([x - 0.12, x + 0.12], [3.45, 3.8], [0, 0.14]);
  box([x - 0.6, x + 0.6], [1.45, 1.55], [0, 0.12]);
}

// The door under its carved consoles.
const LANDING = 1.3;
const way = block([3.85, 4.95], [LANDING, 3.6]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6, { hidden: true, tint: 45 });
for (const x of [[3.42, 3.82], [4.98, 5.38]] as Spot[]) {
  box(x, [LANDING, 2.1], [0, 0.14]);
  run([[0, 2.1], [0.12, 2.1], [0.34, 3.4], [0.4, 3.7], [0, 3.7]], x);
}
box([3.3, 5.5], [3.7, 4.12], [0, 0.4]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice: frieze, crown, brackets and the curved pediment.
box([0, W], [16.45, 16.6], [0, 0.16]);
box([0, W], [16.6, 17.45], [0, 0.08]);
run([[0, 17.45], [0.6, 17.5], [0.65, 17.7], [0.75, 17.9], [0, 17.95]], [0, W]);
for (const x of [0.15, 0.95, 1.95, 5.65, 6.65, 7.45])
  run([[0.08, 16.55], [0.2, 16.6], [0.28, 17], [0.55, 17.25], [0.58, 17.46], [0.08, 17.46]], [x - 0.11, x + 0.11]);
const CURVE: [number, number][] = [];
for (let i = 0; i <= 12; i++) {
  const a = Math.PI * (1 - i / 12);
  CURVE.push([3.8 + 1.55 * Math.cos(a), 16.7 + 0.72 * Math.sin(a)]);
}
slab(CURVE, [0.08, 0.14]);
slab([...CURVE.map(([x, y]) => [x, y + 0.14] as [number, number]), ...[...CURVE].reverse()], [0.08, 0.26]);

// The iron fire escape.
const LEFT = 2.3;
const RIGHT = 5.75;
const OUT = 1.0;
const iron = { tint: 105 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.5, 7.55, 10.5, 13.5];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.14; z < OUT - 0.08; z += 0.13)
    bar([z > 0.4 && floor > 0 ? 4.6 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  bar([LEFT, RIGHT], [y + 0.92, y + 0.95], [OUT - 0.03, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.92, y + 0.95], [0, OUT]);
  for (let i = 0; i <= 18; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 18;
    bar([x, x + 0.018], [y, y + 0.93], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.75], [0.05, y - 0.75], [OUT - 0.1, y - 0.09], [OUT - 0.2, y - 0.09], [0, y - 0.69]], [x, x + 0.04], iron);
  if (floor === 0) continue;
  const lowY = DECKS[floor - 1];
  const from = 4.7;
  const to = 3.2;
  for (const z of [0.45, 0.9])
    slab([[to, lowY], [to + 0.1, lowY], [from + 0.1, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = lowY + ((y - lowY) * i) / 12;
    bar([x - 0.02, x + 0.14], [step - 0.03, step], [0.45, 0.92]);
  }
}
// The drop ladder.
for (const x of [5.2, 5.62]) bar([x, x + 0.03], [3.7, 5.4], [OUT, OUT + 0.03]);
for (let y = 3.8; y < 5.4; y += 0.25) bar([5.2, 5.65], [y, y + 0.025], [OUT, OUT + 0.025]);

// The stoop: seven steps, rails and posts.
const STAIRS: Spot = [3.45, 5.35];
const YARD = 1.7;
box(STAIRS, [0, LANDING], [0, 0.45]);
for (let i = 1; i < 7; i++)
  box(STAIRS, [0, LANDING - i * 0.185], [0.45 + (i - 1) * 0.21, 0.45 + i * 0.21]);
for (const x of STAIRS) {
  run([[0.4, 2.1], [0.45, 2.18], [YARD, 1.12], [YARD, 1.04]], [x - 0.04, x + 0.04], { tint: 70 });
  for (let z = 0.2; z < YARD - 0.1; z += 0.17) {
    const rail = z < 0.45 ? 2.12 : 2.14 - ((z - 0.45) * 1.04) / (YARD - 0.45);
    box([x - 0.012, x + 0.012], [rail - 0.82, rail], [z, z + 0.024], { tint: 70 });
  }
  box([x - 0.07, x + 0.07], [0, 1.15], [YARD - 0.07, YARD + 0.07]);
  box([x - 0.11, x + 0.11], [1.15, 1.35], [YARD - 0.11, YARD + 0.11]);
}
// Area railings.
for (const [a, b] of [[0, 3.35], [5.45, W]]) {
  box([a, b], [0.9, 0.95], [YARD - 0.06, YARD], { tint: 70 });
  for (let x = a + 0.05; x < b; x += 0.15)
    box([x, x + 0.025], [0, 0.92], [YARD - 0.04, YARD - 0.015], { tint: 70 });
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
