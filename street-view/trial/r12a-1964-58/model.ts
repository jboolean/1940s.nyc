/** 1964-58: light brick tenement of five floors over a banded ground floor. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 16.5;
const YARD = 1.7;
const seen = (px: number, py: number): [number, number] => [307 + px / 1.5625, 195 + py / 1.5625];
const poly = (a: number[]) => {
  const o: [number, number][] = [];
  for (let i = 0; i < a.length; i += 2) o.push(seen(a[i], a[i + 1]));
  return o;
};
const pts = (a: number[]) => {
  const o: [number, number][] = [];
  for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]);
  return o;
};
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01964_0058',
    start: [-14.6, 1.6, 15.8],
    pairs: [
      at(0, 0, 0, 367, 1075),
      at(0, 16.5, 0, 367, 265),
      at(7.6, 16.5, 0, 589, 405),
      at(7.6, 0, 0, 603, 1050),
    ],
    masks: [
      poly([115, -20, 600, -20, 600, 325, 430, 232, 140, 14]),
      poly([198, 322, 250, 308, 398, 383, 400, 442, 355, 458, 262, 398, 200, 372]),
      poly([258, 385, 302, 382, 390, 545, 345, 548]),
      poly([200, 522, 242, 510, 406, 583, 410, 642, 362, 657, 204, 582]),
      poly([260, 575, 308, 572, 385, 760, 340, 762]),
      poly([206, 738, 252, 726, 420, 783, 420, 832, 372, 848, 208, 792]),
      poly([216, 952, 262, 942, 432, 972, 434, 1042, 382, 1060, 222, 1022]),
      poly([296, 800, 352, 800, 348, 1115, 304, 1115]),
      poly([255, 1225, 300, 1225, 358, 1265, 358, 1310, 255, 1270]),
      poly([355, 1222, 458, 1250, 458, 1310, 355, 1265]),
    ],
    levels: [8, 220],
  },
  {
    id: 'nynyma_rec0040_1_01964_0059',
    start: [-11.1, 2.4, 22.6],
    pairs: [
      at(0, 0, 0, -18, 1112),
      at(0, 16.5, 0, 20, 135),
      at(7.6, 16.5, 0, 361, 276),
      at(7.6, 0, 0, 353, 1082),
    ],
    masks: [
      pts([-30, -10, 1010, -10, 1010, 590, 740, 450, 360, 205, 30, 15, -30, 0]),
      pts([108, 222, 307, 300, 303, 372, 250, 378, 108, 282]),
      pts([98, 385, 302, 458, 298, 522, 250, 522, 98, 445]),
      pts([86, 562, 302, 628, 298, 682, 88, 628]),
      pts([78, 750, 300, 782, 298, 842, 80, 818]),
      pts([160, 290, 200, 290, 268, 492, 228, 492]),
      pts([145, 440, 188, 440, 252, 632, 212, 632]),
      pts([158, 625, 202, 625, 248, 782, 208, 782]),
      pts([155, 830, 202, 830, 198, 898, 158, 898]),
      pts([108, 960, 178, 990, 178, 1075, 108, 1075]),
      pts([226, 990, 295, 990, 295, 1072, 226, 1072]),
    ],
    levels: [0, 225],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window, sash } = h;

/** Behind the fire escape the photo shows iron: these sashes are modelled. */
const plain = (a: number, b: number, foot: number, top: number, shade: number) => {
  const way = block([a, b], [foot, top]);
  openings.push(way);
  reveal(way, [-0.22, 0]);
  sash([a, b], [foot, top], -0.22, { glass: 165, wood: 95, blind: 205, shade });
};

/** A window with its meeting rail. */
const win = (a: number, b: number, foot: number, top: number) => {
  const x = (a + b) / 2;
  const half = (b - a) / 2;
  window(x, half, 0.08, [foot, top, top], -0.22, 100);
  const m = (foot + top) / 2;
  box([a + 0.07, b - 0.07], [m - 0.035, m + 0.035], [-0.22, -0.17]);
};

// Third to fifth floors: carved keystones over flat lintels.
const UPPER: [number, number, Spot[]][] = [
  [13.65, 15.45, [[0.5, 1.45], [2.3, 3.2], [4.1, 5.05], [5.9, 6.85]]],
  [10.5, 12.4, [[0.5, 1.45], [2.3, 3.28], [4.12, 5.05], [5.95, 6.9]]],
  [7.45, 9.35, [[0.52, 1.47], [2.32, 3.28], [4.12, 5.05], [6, 6.92]]],
];
for (const [foot, top, bays] of UPPER)
  for (const [a, b] of bays) {
    if (a > 2 && a < 5) plain(a, b, foot, top, a > 3 ? 0.45 : 0.6);
    else win(a, b, foot, top);
    const x = (a + b) / 2;
    box([a - 0.1, b + 0.1], [top, top + 0.22], [0, 0.04]);
    slab([[x - 0.17, top + 0.08], [x + 0.17, top + 0.08], [x + 0.25, top + 0.6], [x - 0.25, top + 0.6]], [0, 0.14]);
    box([x - 0.27, x + 0.27], [top + 0.55, top + 0.64], [0, 0.18]);
    box([a - 0.06, b + 0.06], [foot - 0.1, foot], [0, 0.1]);
  }
// Second floor: framed windows with hoods, pediments over the middle two.
const SECOND: Spot[] = [[0.6, 1.42], [2.43, 3.27], [4.25, 5.1], [6.1, 6.95]];
for (const [i, [a, b]] of SECOND.entries()) {
  if (i === 1 || i === 2) plain(a, b, 4.5, 6.3, i === 1 ? 0.55 : 0.4);
  else win(a, b, 4.5, 6.3);
  for (const x of [a - 0.18, b]) box([x, x + 0.18], [4.4, 6.45], [0, 0.07]);
  box([a - 0.18, b + 0.18], [6.3, 6.48], [0, 0.07]);
  box([a - 0.3, b + 0.3], [6.62, 6.76], [0, 0.16]);
  if (i === 1 || i === 2)
    slab([[a - 0.25, 6.76], [b + 0.25, 6.76], [b, 6.95], [(a + b) / 2, 7.08], [a, 6.95]], [0, 0.1]);
}
// Ground floor.
const GROUND: Spot[] = [[0.63, 1.85], [5.75, 6.98]];
for (const [a, b] of GROUND) {
  win(a, b, 1.25, 3.12);
  box([a - 0.08, b + 0.08], [1.15, 1.25], [0, 0.09]);
  // The splayed flat arch.
  slab([[a - 0.05, 3.12], [b + 0.05, 3.12], [b + 0.25, 3.55], [a - 0.25, 3.55]], [0, 0.04]);
}
// The banding.
const PIERS: Spot[] = [[0, 0.55], [1.93, 2.68], [5.28, 5.67], [7.06, W]];
for (let y = 1.6; y < 3.2; y += 0.42)
  for (const [a, b] of PIERS) box([a, b], [y, y + 0.36], [0, 0.035]);
// Courses.
box([0, W], [16.22, 16.5], [0, 0.14]);
box([0, W], [13.32, 13.58], [0, 0.13]);
box([0, W], [7.22, 7.45], [0, 0.14]);
box([0, W], [4.05, 4.35], [0, 0.14]);
box([0, W], [1.0, 1.15], [0, 0.1]);
// Quoins.
for (let y = 7.55, i = 0; y < 16; y += 0.4, i++) {
  if (y > 13 && y < 13.55) continue;
  const d = i % 2 ? 0.24 : 0.36;
  box([0, d], [y, y + 0.34], [0, 0.04]);
  box([W - d, W], [y, y + 0.34], [0, 0.04]);
}

// The door between two columns.
const LANDING = 1.1;
const way = block([3.18, 4.8], [LANDING, 3.25]);
openings.push(way);
reveal(way, [-0.6, 0]);
face(way, -0.6, {});
for (const x of [2.95, 5.03]) {
  box([x - 0.23, x + 0.23], [LANDING, 1.45], [0, 0.26]);
  box([x - 0.15, x + 0.15], [1.45, 3.1], [0, 0.2]);
  box([x - 0.23, x + 0.23], [3.1, 3.3], [0, 0.27]);
  run([[0, 3.3], [0.15, 3.35], [0.45, 3.95], [0, 3.95]], [x - 0.14, x + 0.14]);
}
box([2.75, 5.23], [3.3, 3.65], [0, 0.15]);
box([2.65, 5.33], [3.9, 4.08], [0, 0.45]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// Cornice.
box([0, W], [16.5, 17.25], [0, 0.1]);
box([0, W], [17.1, 17.3], [0, 0.25]);
run([[0, 17.3], [0.55, 17.35], [0.6, 17.6], [0.75, 17.85], [0.75, 17.95], [0, 18]], [0, W]);
for (let x = 0.55; x < W - 0.3; x += 0.36) box([x, x + 0.14], [17.15, 17.34], [0.1, 0.48]);
for (const x of [0.14, W - 0.14])
  run([[0, 16.3], [0.2, 16.4], [0.25, 16.9], [0.65, 17.2], [0.68, 17.38], [0, 17.38]], [x - 0.14, x + 0.14]);

// The fire escape.
const LEFT = 1.95;
const RIGHT = 5.15;
const OUT = 1.0;
const iron = { hidden: true, tint: 75 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.2, 7.15, 10.15, 13.15];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.07, y], [OUT - 0.04, OUT]);
  for (const x of [LEFT, RIGHT - 0.04]) bar([x, x + 0.04], [y - 0.07, y], [0, OUT]);
  for (let z = 0.12; z < OUT - 0.08; z += 0.12)
    bar([z > 0.4 && floor > 0 ? 3.0 : LEFT, RIGHT], [y - 0.02, y], [z, z + 0.04]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT + 0.02, OUT + 0.05]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.93], [0, OUT + 0.05]);
  // Bellied balusters.
  const bowed: [number, number][] = [
    [OUT - 0.02, y], [OUT + 0.14, y + 0.15], [OUT + 0.17, y + 0.35], [OUT + 0.02, y + 0.65], [OUT + 0.03, y + 0.9],
    [OUT + 0.052, y + 0.9], [OUT + 0.042, y + 0.65], [OUT + 0.192, y + 0.35], [OUT + 0.162, y + 0.15], [OUT, y],
  ];
  for (let i = 0; i <= 20; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 20;
    run(bowed, [x, x + 0.018], iron);
  }
  for (const x of [LEFT, RIGHT - 0.018])
    for (let z = 0.15; z < OUT; z += 0.17) bar([x, x + 0.018], [y, y + 0.9], [z, z + 0.018]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.07], [OUT - 0.2, y - 0.07], [0, y - 0.64]], [x, x + 0.04], iron);
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 2.6;
  const to = 4.2;
  for (const z of [0.45, 0.9])
    slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.04, x + 0.14], [step - 0.025, step], [0.45, 0.92]);
  }
}
// Drop ladder.
for (const x of [2.85, 3.3]) bar([x, x + 0.035], [2.9, 5.1], [OUT + 0.2, OUT + 0.23]);
for (let y = 3; y < 4.3; y += 0.27) bar([2.85, 3.33], [y, y + 0.025], [OUT + 0.2, OUT + 0.23]);

// Stoop.
const stone = { hidden: true, tint: 105 };
const metal = { hidden: true, tint: 45 };
const STAIRS: Spot = [3.1, 4.85];
box(STAIRS, [0, LANDING], [0, 0.5], stone);
for (let i = 1; i < 6; i++)
  box(STAIRS, [0, LANDING - i * 0.18], [0.5 + (i - 1) * 0.26, 0.5 + i * 0.26], stone);
for (const x of [STAIRS[0] - 0.18, STAIRS[1] + 0.18]) {
  box([x - 0.18, x + 0.18], [0, LANDING], [0, 0.6], stone);
  box([x - 0.22, x + 0.22], [0, 0.85], [YARD - 0.25, YARD + 0.15], stone);
  box([x - 0.25, x + 0.25], [0.85, 0.95], [YARD - 0.28, YARD + 0.18], stone);
  run([[0.55, 1.9], [0.6, 1.95], [YARD - 0.1, 1.2], [YARD - 0.1, 1.14]], [x - 0.03, x + 0.03], metal);
  box([x - 0.02, x + 0.02], [1.9, 1.95], [0, 0.6], metal);
  for (let z = 0.08; z < YARD - 0.15; z += 0.16) {
    const rail = z < 0.6 ? 1.9 : 1.92 - ((z - 0.6) * 0.75) / (YARD - 0.7);
    box([x - 0.012, x + 0.012], [z < 0.6 ? LANDING : 0.6, rail], [z, z + 0.024], metal);
  }
}
// Areaway railings.
const YARDS: Spot[] = [[0, 2.7], [5.25, W]];
for (const [a, b] of YARDS) {
  box([a, b], [0, 0.14], [YARD - 0.15, YARD], stone);
  for (const y of [0.3, 0.75, 0.98]) box([a, b], [y, y + 0.04], [YARD - 0.09, YARD - 0.05], metal);
  for (let x = a + 0.05; x < b; x += 0.13) box([x, x + 0.025], [0.14, 1], [YARD - 0.08, YARD - 0.06], metal);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
