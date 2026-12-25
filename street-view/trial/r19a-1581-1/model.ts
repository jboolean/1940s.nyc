/** York Avenue at 84th Street: the ornate corner tenement. */
import { CylinderGeometry } from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [245 + px / 1.457, 184 + py / 1.457];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0001',
    start: [31.1, 1.5, 35.5],
    pairs: [at(0, 0, 0, 309, 808), at(0, 16.2, 0, 305, 298), at(7.6, 16.2, 0, 504, 254), at(7.6, 0, 0, 505, 808)],
    masks: [
      poly([[-20, -20], [1120, -20], [1120, 420], [730, 370], [400, 40], [360, -10], [320, 25], [75, 90], [-20, 100]]),
      // Fire escape, lamp post with its light, board, woman, cars.
      rect(140, 278, 250, 305), rect(140, 278, 385, 442), rect(140, 280, 520, 565), rect(112, 282, 672, 718),
      poly([[160, 300], [185, 298], [250, 420], [228, 425]]), poly([[160, 435], [185, 433], [250, 560], [228, 565]]), poly([[160, 575], [185, 573], [245, 690], [222, 695]]),
      rect(148, 190, 548, 595), rect(182, 265, 548, 575), rect(254, 280, 570, 915), rect(240, 320, 890, 1030),
      rect(478, 535, 845, 918), rect(588, 1100, 843, 1030),
    ],
    levels: [106, 251],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, slab, add } = h;
const W = 7.6;
const TOP = 16.2;

/** x0, x1, foot, top, shade, round head. */
type Win = [number, number, number, number, number, number?];
const windows = (k: ReturnType<typeof maker>, list: Win[]) => {
  for (const [i, [a, b, foot, top, shade, round]] of list.entries()) {
    const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
    k.openings.push(hole);
    k.reveal(hole, [-0.22, 0]);
    k.sash([a, b], [foot, top], -0.22, { shade, blind: 165 + ((i * 37) % 50), glass: 55 + ((i * 23) % 35), wood: 175 });
    k.box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.14]);
    if (!round) k.box([a - 0.06, b + 0.06], [top, top + 0.18], [0, 0.06]);
  }
};

const COLS: Spot[] = [[0.75, 1.52], [2.45, 3.22], [4.08, 4.85], [5.77, 6.56]];
const FLOORS: [number, number, number[], number][] = [
  [12.8, 14.9, [0.4, 0.55, 0.5, 0.45], 1],
  [10.0, 11.65, [0.2, 0.35, 0.55, 0.5], 0],
  [7.2, 8.9, [0.45, 0.3, 0.5, 0.4], 0],
  [4.3, 6.0, [0.5, 0.3, 0.4, 0.55], 0],
];
windows(h, FLOORS.flatMap(([foot, top, sh, round]) => COLS.map(([a, b], i): Win => [a, b, foot, top, sh[i], round])));

const iron = { hidden: true, tint: 75 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.8;
const [L, R] = [1.45, 5.0];
const LEVELS = [4.2, 7.15, 10.05, 12.9];
for (const [i, y] of LEVELS.entries()) {
  for (let z = 0.08; z < OUT; z += 0.14) bar([L, R], [y - 0.03, y], [z, z + 0.04]);
  bar([L, R], [y - 0.1, y - 0.05], [OUT - 0.04, OUT]);
  for (const up of [0, 0.9]) {
    bar([L, R], [y + up, y + up + 0.035], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.035], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.02, OUT - 0.005]);
  for (const x of [L + 0.1, R - 0.14]) run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.08], [OUT - 0.2, y - 0.08]], [x, x + 0.035], iron);
  if (i === 0) continue;
  // The stair down to the balcony below.
  const low = LEVELS[i - 1];
  const [x0, x1] = [2.4, 4.0];
  for (const [z, up] of [[0.3, 0], [0.72, 0], [0.72, 0.85]])
    slab([[x1, low + up], [x1 + 0.12, low + up], [x0 + 0.12, y + up], [x0, y + up]], [z, z + 0.035], iron);
  for (let k = 1; k < 11; k++) {
    const x = x1 + ((x0 - x1) * k) / 11, t = low + ((y - low) * k) / 11;
    bar([x, x + 0.18], [t - 0.015, t + 0.015], [0.3, 0.72]);
  }
}
for (const x of [2.1, 2.6]) bar([x, x + 0.04], [2.9, 4.2], [OUT + 0.02, OUT + 0.06]);

for (const [a, b, c, d] of [[0.7, 2.8, 0.9, 2.4], [3.15, 4.05, 0.05, 2.4], [4.15, 4.7, 0.05, 2.45], [5.4, 7.0, 0.9, 2.4]]) {
  const hole = block([a, b], [c, d]);
  openings.push(hole);
  reveal(hole, [-0.25, 0]);
  face(hole, -0.25);
  for (const x of [a - 0.08, b]) box([x, x + 0.08], [0, d], [0, 0.1]);
}
// The awning hood, round the corner.
run([[0, 4.15], [0.85, 3.2], [0.85, 2.9], [0.8, 2.9], [0.8, 3.15], [0, 4.05]], [0.1, W + 0.6]);
face(block([0, W], [0, TOP]), 0, {}, openings);

for (const [a, b] of [[12.45, 12.75], [11.7, 12.0], [9.6, 9.95], [6.75, 7.15], [6.1, 6.35]]) {
  box([0, W], [a, b], [0, 0.09]);
  box([0, W], [b - 0.08, b], [0, 0.16]);
}
// Hood arches, keystone drops and the bracketed cornice.
for (const [a, b] of COLS) band([a - 0.42, b + 0.42], 14.5, 15.22, 0.16, [0, 0.12]);
const BRK = [0.9, 2.65, 4.35, 6.05];
const C = TOP;
for (const x of BRK) slab([[x - 0.08, C - 1], [x + 0.08, C - 1], [x + 0.18, C], [x - 0.18, C]], [0, 0.14]);
box([0, W], [C, C + 0.55], [0, 0.08]);
box([0, W], [C + 0.55, C + 1.05], [0, 0.14]);
run([[0, C + 1.05], [0.5, C + 1.08], [0.55, C + 1.22], [0.68, C + 1.35], [0.68, C + 1.42], [0, C + 1.45]], [0, W]);
for (const x of [0.12, ...BRK])
  run([[0.05, C], [0.2, C + 0.05], [0.25, C + 0.6], [0.55, C + 0.9], [0.58, C + 1.1], [0.05, C + 1.1]], [x - 0.11, x + 0.11]);

// The corner turret on its corbel.
const turret = (y0: number, y1: number, r0: number, r1: number) => {
  const g = new CylinderGeometry(r1, r0, y1 - y0, 20);
  g.translate(W - 0.1, (y0 + y1) / 2, 0.05);
  add(g);
};
turret(8.4, 9.5, 0.08, 0.4);
turret(9.5, 9.75, 0.45, 0.45);
turret(9.75, 16.6, 0.3, 0.3);
for (const y of [12.5, 14.8]) turret(y, y + 0.2, 0.36, 0.36);
turret(16.6, 17.5, 0.32, 0.65);
turret(17.5, 17.75, 0.7, 0.7);
turret(17.75, 18.2, 0.45, 0.45);

// The 84th Street side: its lines fall to the right, as the photo shows them.
const D = 16;
const roof = (x: number) => TOP - 0.215 * x;
// px0, px1, pyTop, pyBottom, round: read off the side ruler (50 px a metre).
const SIDE = [
  [8, 38, 130, 228, 1], [8, 38, 288, 368], [8, 38, 422, 495], [8, 38, 563, 648],
  [222, 248, 175, 262, 1], [278, 303, 186, 272, 1], [222, 250, 318, 395], [292, 315, 325, 402], [237, 262, 445, 522], [294, 318, 452, 528], [235, 262, 577, 660], [292, 318, 582, 665],
  [430, 454, 210, 295, 1], [432, 456, 348, 415], [436, 460, 468, 540], [438, 462, 593, 668],
  [500, 522, 223, 308, 1], [503, 524, 358, 430], [505, 526, 477, 545], [508, 529, 598, 672],
  [563, 587, 280, 358, 1], [566, 586, 410, 475], [568, 590, 535, 600],
  [638, 656, 253, 330, 1], [668, 697, 260, 335, 1], [650, 668, 380, 450], [692, 710, 386, 455], [652, 670, 492, 560], [695, 713, 495, 562], [652, 672, 605, 682], [697, 716, 608, 682],
  [753, 776, 270, 335, 1], [760, 778, 395, 455], [762, 780, 505, 560], [765, 783, 620, 680],
];
corner(h, 'right', W, (wall) => {
  windows(wall, SIDE.map(([a, b, c, d, o], i): Win => [a / 50, b / 50, 17.2 - d / 50, 17.2 - c / 50, [0.3, 0.55, 0.4, 0.2, 0.6][i % 5], o]));
  for (const [a, b, c, d] of [[0.15, 1.15, 0.9, 2.75], [5.3, 6.0, 0.05, 2.7], [7.1, 9.0, 0.9, 2.8], [10.0, 10.8, 0.05, 2.6], [13.1, 13.8, 0.9, 2.5]]) {
    const hole = block([a, b], [c, d]);
    wall.openings.push(hole);
    wall.reveal(hole, [-0.25, 0]);
    wall.face(hole, -0.25);
  }
  wall.face([[0, 0], [D, 0], [D, roof(D)], [0, TOP]], 0, {}, wall.openings);
  // String courses, round from the front.
  for (const [y, s] of [[12.45, 0.19], [9.6, 0.13], [6.75, 0.08]])
    wall.slab([[0, y], [D, y - s * D], [D, y - s * D + 0.3], [0, y + 0.3]], [0, 0.11]);
  for (const [y0, y1, out] of [[-0.1, 0.45, 0.08], [0.45, 0.95, 0.16], [0.95, 1.3, 0.6]])
    wall.slab([[0, TOP + y0], [D, roof(D) + y0], [D, roof(D) + y1], [0, TOP + y1]], [0, out]);
  for (let x = 0.4; x < D; x += 1.2) wall.box([x, x + 0.2], [roof(x) - 0.05, roof(x) + 0.95], [0, 0.45]);
  // The two gables.
  for (const [a, b] of [[2.6, 4.8], [9.2, 11.5]])
    wall.slab([[a, roof(a) + 1.25], [b, roof(b) + 1.25], [(a + b) / 2, roof((a + b) / 2) + 2.3]], [0.1, 0.4]);
  for (const [a, b, y] of [[4.25, 6.25, 13.4], [12.6, 14.1, 11.6]]) wall.band([a, b], y, y + 0.95, 0.14, [0, 0.12]);
  for (const [x, y] of [[8.85, 12.7], [10.25, 12.45], [11.5, 11.0], [15.3, 11.45]]) wall.band([x - 0.45, x + 0.45], y, y + 0.45, 0.12, [0, 0.1]);
  // Door hoods and the pediment.
  for (const [a, b, y] of [[5.0, 9.6, 3.05], [12.3, 16, 3.0]]) wall.run([[0, y], [0.45, y], [0.45, y + 0.15], [0, y + 0.45]], [a, b]);
  wall.slab([[4.5, 6.1], [6.8, 6.0], [5.65, 6.6]], [0, 0.2]);
  // The rear fire escape.
  const metal = { hidden: true, tint: 55 };
  const floors = [3.5, 5.8, 8.0, 10.4];
  for (const [i, y] of floors.entries()) {
    for (let z = 0.08; z < 0.9; z += 0.16) wall.box([12.9, 15.9], [y - 0.03, y], [z, z + 0.05], metal);
    wall.box([12.9, 15.9], [y + 0.85, y + 0.9], [0.86, 0.9], metal);
    for (let x = 12.9; x < 15.9; x += 0.2) wall.box([x, x + 0.02], [y, y + 0.9], [0.87, 0.89], metal);
    if (i) wall.slab([[13.6, floors[i - 1]], [13.8, floors[i - 1]], [15.2, y], [15.0, y]], [0.4, 0.75], metal);
  }
});
body(h, W, 12.6, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
