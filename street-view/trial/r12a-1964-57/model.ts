/** Light-toned tenement, four windows wide, with a central fire escape. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.2469, 5 + py / 1.2469];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const two = (p: number[][]) => p as [number, number][];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01964_0058',
    start: [-14.7, 2.9, 18.7],
    pairs: [
      at(0, 0, 0, 8, 1128),
      at(0, 15.2, 0, 42, 75),
      at(7.6, 15.2, 0, 375, 247),
      at(7.6, 0, 0, 364, 1086),
    ],
    masks: [
      poly([[140, 0], [560, 0], [560, 285], [450, 215], [300, 125], [160, 45]]),
      // The fire escape.
      poly([[170, 285], [240, 272], [402, 385], [397, 440], [345, 445], [397, 590], [330, 645], [395, 760], [390, 820], [350, 835], [340, 930], [400, 980], [397, 1015], [280, 1020], [265, 1095], [225, 1095], [225, 1015], [133, 990], [133, 920], [215, 915], [215, 775], [137, 750], [145, 690], [225, 690], [215, 560], [150, 540], [155, 475], [215, 470], [215, 350], [170, 325]]),
      // Rails and fences.
      poly([[168, 1198], [200, 1198], [245, 1240], [245, 1295], [205, 1295], [168, 1225]]),
      poly([[308, 1203], [345, 1205], [390, 1235], [388, 1292], [345, 1290], [308, 1240]]),
      poly([[8, 1315], [212, 1312], [212, 1410], [8, 1420]]),
      poly([[390, 1295], [542, 1290], [542, 1368], [390, 1375]]),
    ],
    levels: [1, 221],
  },
  {
    id: 'nynyma_rec0040_1_01964_0057',
    start: [-17.9, 2.1, 17.3],
    pairs: [
      at(0, 0, 0, 349, 1091),
      at(0, 15.2, 0, 360, 251),
      at(7.6, 15.2, 0, 588, 378),
      at(7.6, 0, 0, 605, 1064),
    ],
    masks: [
      two([[370, 120], [640, 120], [640, 385], [500, 300], [370, 190]]),
      two([[426, 360], [500, 385], [560, 420], [565, 580], [572, 690], [582, 840], [525, 850], [525, 890], [495, 890], [437, 830], [428, 640], [430, 500]]),
      two([[398, 725], [462, 725], [462, 830], [425, 850], [425, 995], [452, 1000], [452, 1125], [395, 1125]]),
      two([[462, 960], [600, 955], [600, 1000], [462, 1000]]),
      two([[412, 1065], [700, 1065], [700, 1170], [412, 1170]]),
    ],
    levels: [16, 225],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, window, sash } = h;
const W = 7.6;
const TOP = 15.2;

// The upper floors: [left, right, foot, head], read window by window.
const ROWS: number[][][] = [
  [[0.03, 1.0, 4.8, 6.55], [2.04, 2.98, 4.6, 6.45], [3.91, 4.88, 4.55, 6.35], [5.89, 6.8, 4.48, 6.25]],
  [[0.19, 1.15, 7.65, 9.26], [2.1, 3.07, 7.52, 9.13], [3.93, 4.9, 7.4, 9.01], [5.86, 6.82, 7.28, 8.89]],
  [[0.36, 1.31, 10.26, 11.9], [2.2, 3.17, 10.14, 11.77], [3.98, 4.93, 10.02, 11.64], [5.87, 6.83, 9.89, 11.51]],
  [[0.51, 1.47, 12.94, 14.4], [2.33, 3.26, 12.82, 14.28], [4.04, 4.96, 12.69, 14.15], [5.89, 6.84, 12.56, 14.02]],
];
ROWS.forEach((row, f) => {
  row.forEach(([a, b, foot, top], i) => {
    const x = (a + b) / 2;
    const half = (b - a) / 2;
    const middle = (foot + top) / 2;
    if (i === 1 || i === 2) {
      const o = block([a, b], [foot, top]);
      openings.push(o);
      reveal(o, [-0.22, 0]);
      sash([a, b], [foot, top], -0.22, { glass: i === 1 ? 165 : 185, wood: 80, blind: f % 2 ? 205 : 180, shade: [0.5, 0.35, 0.7, 0.45][(f + i) % 4] });
    } else {
      window(x, half, 0.07, [foot, top, top], -0.22, 100);
      box([a + 0.06, b - 0.06], [middle - 0.035, middle + 0.035], [-0.22, -0.17]);
    }
    box([a - 0.08, b + 0.08], [foot - 0.1, foot], [0, 0.12]);
    if (f > 0) {
      // Flat lintel with a moulded keystone.
      box([a - 0.08, b + 0.08], [top, top + 0.18], [0, 0.04]);
      slab([[x - 0.15, top + 0.08], [x + 0.15, top + 0.08], [x + 0.22, top + 0.46], [x - 0.22, top + 0.46]], [0, 0.14]);
      box([x - 0.25, x + 0.25], [top + 0.44, top + 0.52], [0, 0.18]);
    } else {
      for (const e of [a - 0.14, b + 0.02]) box([e, e + 0.12], [foot, top + 0.1], [0, 0.08]);
      box([a - 0.16, b + 0.16], [top + 0.08, top + 0.28], [0, 0.08]);
      if (i === 1 || i === 2) {
        slab([[a - 0.25, top + 0.34], [b + 0.25, top + 0.34], [x, top + 0.75]], [0, 0.1]);
        box([a - 0.27, b + 0.27], [top + 0.28, top + 0.36], [0, 0.2]);
      } else box([a - 0.25, b + 0.25], [top + 0.28, top + 0.42], [0, 0.18]);
    }
  });
});

// Courses, falling a little to the right as in the photo.
const course = (yl: number, yr: number, t: number, z: number) =>
  slab([[0, yl], [W, yr], [W, yr + t], [0, yl + t]], [0, z]);
course(12.72, 12.3, 0.14, 0.1);
course(4.6, 4.25, 0.16, 0.14);
course(1.55, 1.25, 0.14, 0.1);
// Quoins.
for (let i = 0; i < 24; i++) {
  const y = 4.9 + i * 0.42;
  if (y > 14.6) break;
  const lean = (y - 5) * 0.06;
  const wide = i % 2 ? 0.26 : 0.4;
  box([Math.max(0, lean - 0.1), lean - 0.1 + wide], [y, y + 0.34], [0, 0.04]);
  box([7.35 - wide / 2, 7.35 + wide / 2], [y - 0.3, y + 0.04], [0, 0.04]);
}

// Ground floor: banded stone, the windows and the door.
for (const [a, b, foot, top] of [[0.04, 1.3, 1.72, 3.57], [5.43, 6.75, 1.45, 3.32]]) {
  window((a + b) / 2, (b - a) / 2, 0.08, [foot, top, top], -0.25, 100);
  box([a + 0.07, b - 0.07], [(foot + top) / 2 - 0.04, (foot + top) / 2 + 0.04], [-0.25, -0.18]);
}
for (const [a, b, y] of [[1.42, 2.08, 1.75], [4.85, 5.3, 1.55], [6.88, W, 1.45]])
  for (let i = 0; i < 6; i++) box([a, b], [y + i * 0.39, y + i * 0.39 + 0.34], [0, 0.05]);

const LAND = 1.0;
const door = block([2.6, 4.05], [LAND, 3.5]);
openings.push(door);
reveal(door, [-0.6, 0]);
face(door, -0.6, { tint: 40 });
for (const [a, b] of [[2.14, 2.56], [4.26, 4.7]]) {
  box([a, b], [LAND, 3.45], [0, 0.18]);
  box([a - 0.05, b + 0.05], [LAND, LAND + 0.45], [0, 0.26]);
  box([a - 0.05, b + 0.05], [3.3, 3.5], [0, 0.28]);
  run([[0, 3.5], [0.2, 3.6], [0.5, 4.25], [0.55, 4.45], [0, 4.45]], [a + 0.04, b - 0.04]);
}
box([2.1, 4.75], [3.5, 3.75], [0, 0.22]);

// Basement holes.
const low = [block([0.15, 1.5], [0.05, 0.75]), block([5.4, 6.8], [0.05, 0.7])];
for (const o of low) {
  openings.push(o);
  reveal(o, [-0.3, 0]);
  face(o, -0.3, { tint: 40 });
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
box([0, W], [14.95, 15.1], [0, 0.12]);
box([0, W], [15.1, 15.6], [0, 0.08]);
run([[0, 15.55], [0.25, 15.6], [0.65, 15.75], [0.7, 15.95], [0.82, 15.98], [0.82, 16.05], [0, 16.1]], [0, W]);
for (const x of [0.15, 7.25])
  run([[0, 14.8], [0.18, 14.9], [0.25, 15.3], [0.65, 15.75], [0, 15.75]], [x - 0.13, x + 0.13]);
for (let x = 0.5; x < 7; x += 0.28) box([x, x + 0.12], [15.5, 15.66], [0, 0.3]);

// The fire escape, with bellied rails.
const iron = { tint: 70, hidden: true };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.9;
const DECKS: [number, number, number][] = [[4.45, 0.95, 5.3], [7.15, 1.15, 5.25], [9.8, 1.2, 5.3], [12.4, 1.35, 5.3]];
DECKS.forEach(([y, l, r], f) => {
  bar([l, r], [y - 0.08, y], [OUT - 0.05, OUT]);
  for (const x of [l, r - 0.04]) bar([x, x + 0.04], [y - 0.08, y], [0, OUT]);
  for (let z = 0.1; z < OUT - 0.08; z += 0.13) bar([l, r], [y - 0.03, y], [z, z + 0.04]);
  bar([l, r], [y + 0.9, y + 0.94], [OUT - 0.03, OUT]);
  for (const x of [l, r - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.94], [0, OUT]);
  const belly: [number, number][] = [[OUT, y], [OUT + 0.15, y + 0.12], [OUT + 0.18, y + 0.28], [OUT, y + 0.6], [OUT, y + 0.92], [OUT - 0.025, y + 0.92], [OUT - 0.025, y + 0.6], [OUT + 0.15, y + 0.28], [OUT + 0.12, y + 0.14], [OUT - 0.02, y + 0.03]];
  for (let x = l; x < r; x += 0.2) run(belly, [x, x + 0.022], iron);
  for (const x of [l, r - 0.02]) for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.02], [y, y + 0.92], [z, z + 0.02]);
  for (const x of [l + 0.1, r - 0.15])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.08], [OUT - 0.2, y - 0.08], [0, y - 0.54]], [x, x + 0.04], iron);
  if (f === 0) return;
  const lo = DECKS[f - 1][0];
  const from = 2.5;
  const to = 4.0;
  for (const z of [0.35, 0.75]) {
    slab([[to, lo], [to + 0.14, lo], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
    slab([[to, lo + 0.85], [to + 0.04, lo + 0.85], [from + 0.04, y + 0.85], [from, y + 0.85]], [z, z + 0.02], iron);
  }
  for (let i = 1; i < 11; i++) {
    const x = to + ((from - to) * i) / 11;
    const s = lo + ((y - lo) * i) / 11;
    bar([x - 0.02, x + 0.16], [s - 0.03, s], [0.35, 0.78]);
  }
});
// The drop ladder.
for (const x of [2.85, 3.3]) bar([x, x + 0.035], [3.3, 5.6], [OUT + 0.2, OUT + 0.23]);
for (let y = 3.4; y < 4.6; y += 0.27) bar([2.85, 3.33], [y, y + 0.03], [OUT + 0.2, OUT + 0.23]);

// The stoop, its posts and rails, and the yard fences: plain.
const stone = { tint: 105, hidden: true };
const rail = { tint: 45, hidden: true };
const Z = 1.3;
for (let i = 0; i < 6; i++)
  box([2.45, 4.25], [0, LAND - i * 0.166], [i ? 0.35 + (i - 1) * 0.22 : 0, 0.35 + i * 0.22], { tint: i % 2 ? 90 : 100, hidden: true });
for (const [a, b] of [[2.0, 2.45], [4.25, 4.75]]) {
  box([a, b], [0, 0.95], [Z - 0.4, Z], stone);
  box([a - 0.04, b + 0.04], [0.95, 1.05], [Z - 0.44, Z + 0.04], stone);
  box([a, b], [0, LAND + 0.15], [0, 0.45], stone);
  const x = (a + b) / 2;
  run([[0.4, 1.9], [0.45, 1.95], [Z - 0.1, 1.5], [Z - 0.1, 1.45]], [x - 0.025, x + 0.025], rail);
  for (let z = 0.1; z < Z - 0.1; z += 0.13) box([x - 0.012, x + 0.012], [1.05, z < 0.45 ? 1.9 : 1.9 - (z - 0.45) * 0.6], [z, z + 0.022], rail);
}
for (const [a, b] of [[0, 1.95], [4.8, W]]) {
  box([a, b], [0, 0.12], [Z - 0.15, Z], stone);
  for (const y of [0.25, 0.8]) box([a, b], [y, y + 0.04], [Z - 0.09, Z - 0.05], rail);
  for (let x = a + 0.05; x < b; x += 0.14) box([x, x + 0.025], [0.12, 0.92], [Z - 0.09, Z - 0.065], rail);
  for (const x of [a + 0.02, b - 0.1]) box([x, x + 0.08], [0, 1.05], [Z - 0.12, Z - 0.02], rail);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
