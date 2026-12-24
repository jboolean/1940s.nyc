import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.3021, 58 + py / 1.3021];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const W = 7.6;
const TOP = 16.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01964_0060',
    start: [-9.3, 0.9, 17.3],
    pairs: [
      at(0, 0, 0, 20, 1130),
      at(0, 16.5, 0, 95, 128),
      at(7.6, 16.5, 0, 411, 315),
      at(7.6, 0, 0, 408, 1108),
    ],
    masks: [
      // sky
      poly([[150, -20], [640, -20], [640, 300], [580, 262], [545, 262], [180, 0]]),
      // women and child
      poly([[100, 1310], [118, 1285], [150, 1290], [165, 1325], [150, 1340], [145, 1425], [102, 1425]]),
      poly([[220, 1285], [236, 1265], [252, 1270], [262, 1295], [262, 1330], [275, 1345], [272, 1435], [222, 1435], [215, 1340]]),
      // the stairs of the fire escape
      poly([[455, 372], [478, 380], [300, 562], [278, 548]]),
      poly([[418, 598], [440, 606], [310, 762], [290, 748]]),
      poly([[420, 800], [445, 810], [295, 995], [270, 985]]),
    ],
    levels: [2, 217],
  },
  {
    id: 'nynyma_rec0040_1_01964_0059',
    start: [-13.4, 2.2, 14.4],
    pairs: [
      at(0, 0, 0, 375, 1105),
      at(0, 16.5, 0, 358, 270),
      at(7.6, 16.5, 0, 588, 416),
      at(7.6, 0, 0, 611, 1066),
    ],
    masks: [
      // sky
      [[0, -10], [1000, -10], [1000, 600], [745, 450], [0, 0]],
      // woman, car, man and board
      [[420, 1035], [447, 1035], [450, 1112], [420, 1112]],
      [[600, 1040], [660, 1010], [860, 1010], [860, 910], [1000, 910], [1000, 1500], [380, 1500], [380, 1270], [500, 1190], [420, 1190], [420, 1125], [590, 1115]],
    ],
    levels: [13, 218],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window } = h;

const BAYS: Spot[] = [[1.0, 0.5], [2.8, 0.47], [4.57, 0.47], [6.4, 0.5]];
const sash = (x: number, half: number, foot: number, top: number) => {
  window(x, half, 0.07, [foot, top, top], -0.22, 100);
  const m = (foot + top) / 2;
  box([x - half + 0.07, x + half - 0.07], [m - 0.03, m + 0.03], [-0.22, -0.16]);
};
for (const [x, half] of BAYS) {
  for (const [foot, top] of [[7.7, 9.52], [10.78, 12.65], [13.93, 15.72]] as Spot[]) {
    sash(x, half, foot, top);
    slab([[x - half - 0.02, top], [x + half + 0.02, top], [x + half + 0.14, top + 0.27], [x - half - 0.14, top + 0.27]], [0, 0.08]);
    slab([[x - 0.14, top + 0.04], [x + 0.14, top + 0.04], [x + 0.22, top + 0.55], [x - 0.22, top + 0.55]], [0, 0.14]);
    box([x - 0.25, x + 0.25], [top + 0.55, top + 0.64], [0, 0.18]);
    if (foot < 13) box([x - half - 0.07, x + half + 0.07], [foot - 0.12, foot], [0, 0.1]);
  }
}
// Second floor: framed windows, pediments over the middle two.
for (const [i, [x, half]] of BAYS.entries()) {
  sash(x, half, 4.6, 6.5);
  for (const s of [-1, 1]) {
    const e = x + s * (half + 0.1);
    box([e - 0.1, e + 0.1], [4.52, 6.68], [0, 0.07]);
  }
  box([x - half - 0.2, x + half + 0.2], [6.5, 6.78], [0, 0.08]);
  box([x - half - 0.27, x + half + 0.27], [6.78, 6.9], [0, 0.18]);
  if (i === 1 || i === 2) {
    const p: [number, number][] = [];
    for (let k = 0; k <= 10; k++) {
      const u = -1 + k / 5;
      p.push([x + u * (half + 0.22), 6.9 + 0.36 * (1 - u * u)]);
    }
    slab(p, [0, 0.12]);
  }
}
box([0, W], [13.62, 13.93], [0, 0.13]);
box([0, W], [4.25, 4.52], [0, 0.16]);
box([0, W], [1.08, 1.2], [0, 0.08]);
// Quoins at the right edge.
for (let y = 4.55, i = 0; y < 16.1; y += 0.38, i++)
  if (y < 13.3 || y > 13.9) box([W - (i % 2 ? 0.34 : 0.5), W], [y, y + 0.33], [0, 0.05]);

// Ground floor: rusticated bands, two windows with flat arches.
for (const [x, half] of [[0.97, 0.63], [6.1, 0.63]] as Spot[]) {
  window(x, half, 0.08, [1.35, 3.28, 3.28], -0.25, 100);
  box([x - half + 0.08, x + half - 0.08], [2.28, 2.36], [-0.25, -0.18]);
  slab([[x - half, 3.28], [x + half, 3.28], [x + half + 0.22, 3.72], [x - half - 0.22, 3.72]], [0, 0.07]);
}
for (let y = 1.2; y < 4.2; y += 0.43) {
  const spans: Spot[] = y < 3.25 ? [[0, 0.33], [1.61, 2.4], [4.9, 5.46], [6.74, W]] : y < 3.6 ? [[0, 0.15], [1.8, 2.4], [4.9, 5.28], [6.92, W]] : [[0, 2.3], [5, W]];
  for (const s of spans) box(s, [y + 0.03, Math.min(y + 0.4, 4.25)], [0, 0.045]);
}

// The door and its columned porch.
const LANDING = 0.7;
const way = block([2.85, 4.4], [LANDING, 3.35]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7, {});
box([3.57, 3.66], [LANDING, 2.8], [-0.7, -0.62]);
box([2.85, 4.4], [2.8, 2.9], [-0.7, -0.6]);
for (const x of [[2.42, 2.82], [4.45, 4.85]] as Spot[]) {
  const c = (x[0] + x[1]) / 2;
  box([c - 0.24, c + 0.24], [0, 1.2], [0, 0.36]);
  box([c - 0.14, c + 0.14], [1.2, 3.2], [0, 0.26]);
  box([c - 0.23, c + 0.23], [3.2, 3.42], [0, 0.36]);
  run([[0, 3.5], [0.15, 3.55], [0.55, 4.05], [0.55, 4.2], [0, 4.2]], [c - 0.13, c + 0.13]);
}
box([2.3, 5], [3.42, 3.7], [0, 0.2]);
box([2.2, 5.1], [4.1, 4.3], [0, 0.55]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// Cornice.
box([0, W], [16.5, 16.62], [0, 0.14]);
box([0, W], [16.62, 17.12], [0, 0.08]);
box([0, W], [17.12, 17.22], [0, 0.22]);
run([[0, 17.3], [0.45, 17.34], [0.48, 17.45], [0.6, 17.52], [0.62, 17.62], [0, 17.65]], [0, W]);
box([0, W], [17.22, 17.3], [0, 0.14]);
for (let x = 0.45; x < W - 0.3; x += 0.28) box([x, x + 0.13], [17.2, 17.34], [0, 0.4]);
for (const x of [0.17, W - 0.17])
  run([[0, 16.5], [0.18, 16.55], [0.25, 16.95], [0.55, 17.2], [0.62, 17.65], [0, 17.65]], [x - 0.17, x + 0.17]);

// Fire escape.
const LEFT = 1.7;
const RIGHT = 5.4;
const OUT = 1.0;
const iron = { hidden: true, tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.5, 7.55, 10.65, 13.7];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.07, y], [OUT - 0.04, OUT]);
  bar([LEFT, RIGHT], [y - 0.05, y], [0.05, 0.09]);
  for (let z = 0.18; z < OUT - 0.08; z += 0.13) bar([LEFT, RIGHT], [y - 0.025, y], [z, z + 0.04]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT + 0.02, OUT + 0.05]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.93], [0, OUT + 0.05]);
  // Bellied balusters.
  for (let i = 0; i <= 18; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 18;
    run([[OUT - 0.02, y], [OUT + 0.14, y + 0.15], [OUT + 0.16, y + 0.28], [OUT + 0.02, y + 0.55], [OUT + 0.02, y + 0.9], [OUT + 0.04, y + 0.9], [OUT + 0.04, y + 0.55], [OUT + 0.18, y + 0.28], [OUT + 0.16, y + 0.13], [OUT, y - 0.02]], [x, x + 0.018], iron);
  }
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2) bar([x, x + 0.018], [y, y + 0.9], [z, z + 0.018]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.07], [OUT - 0.2, y - 0.07], [0, y - 0.54]], [x, x + 0.04], iron);
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 4.7;
  const to = 2.6;
  for (const z of [0.4, 0.85])
    slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 13; i++) {
    const x = to + ((from - to) * i) / 13;
    const s = low + ((y - low) * i) / 13;
    bar([x, x + 0.18], [s - 0.03, s], [0.4, 0.88]);
  }
}
// The drop ladder.
for (const x of [4.45, 4.85]) bar([x, x + 0.03], [2.2, 4.5], [1.02, 1.05]);
for (let y = 2.3; y < 4.4; y += 0.28) bar([4.45, 4.85], [y, y + 0.025], [1.02, 1.05]);

// Stoop.
const stone = { hidden: true, tint: 100 };
box([2.75, 4.5], [0, LANDING], [0, 0.35], stone);
for (let i = 1; i < 4; i++)
  box([2.75, 4.5], [0, LANDING - i * 0.175], [0.35 + (i - 1) * 0.28, 0.35 + i * 0.28], stone);
for (const x of [2.55, 4.7]) {
  box([x - 0.18, x + 0.18], [0, 0.72], [0.9, 1.26], { hidden: true, tint: 125 });
  box([x - 0.22, x + 0.22], [0.72, 0.82], [0.86, 1.3], { hidden: true, tint: 140 });
  box([x - 0.14, x + 0.14], [0, 0.7], [0, 0.9], { hidden: true, tint: 115 });
}
// Yard fences.
const rail = { hidden: true, tint: 40 };
for (const [a, b] of [[0, 2.35], [4.9, W]]) {
  box([a, b], [0, 0.12], [1.05, 1.2], stone);
  box([a, b], [0.82, 0.86], [1.1, 1.14], rail);
  box([a, b], [0.3, 0.33], [1.1, 1.14], rail);
  for (let x = a + 0.05; x < b; x += 0.14) box([x, x + 0.025], [0.12, 0.86], [1.11, 1.135], rail);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
