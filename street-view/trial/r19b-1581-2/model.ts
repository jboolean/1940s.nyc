/** York Avenue: the middle of the ornate tenement, radio service and laundry. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [555 + px / 1.816, 103 + py / 1.816];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, c: number, b: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, c: number, b: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [15.7, 1.7, 35.7],
    pairs: [at(0, 0, 0, 616, 843), at(0, 17.1, 0, 615, 229), at(7.6, 17.1, 0, 891, 173), at(7.6, 0, 0, 894, 849)],
    masks: [
      poly([[0, -20], [800, -20], [590, 10], [0, 140]]),
      // The fire escape.
      rect(226, 325, 470, 445), rect(226, 540, 470, 650), rect(226, 765, 470, 845), rect(222, 985, 488, 1090),
      poly([[355, 420], [405, 410], [300, 610], [260, 600]]), poly([[355, 630], [405, 620], [300, 830], [260, 820]]),
      rect(226, 840, 285, 1095), rect(375, 830, 450, 1140),
      // People, car and the flag pole.
      rect(115, 1240, 265, 1365), rect(305, 1240, 370, 1345), rect(385, 1230, 545, 1500), poly([[520, 1370], [724, 1260], [724, 1500], [480, 1500]]),
      rect(90, 60, 122, 195),
    ],
    levels: [18, 254],
  },
  {
    id: 'nynyma_rec0040_1_01581_0002',
    start: [25.6, 1.1, 33.9],
    pairs: [at(0, 0, 0, 496.6, 814.5), at(0, 17.1, 0, 493.3, 270.9), at(7.6, 17.1, 0, 711, 208.3), at(7.6, 0, 0, 713.6, 818.1)],
    masks: [own(0, 0, 1000, 200), own(535, 315, 650, 680), own(575, 760, 595, 815), own(590, 815, 645, 905)],
    levels: [31, 255],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const W = 7.6;

// The windows behind the fire escape: [x0, x1, foot, top, arched, shade, blind, glass].
for (const [a, b, foot, top, round, shade, blind, glass] of [
  [2.55, 3.35, 13.65, 15.9, 1, 0.7, 200, 75], [4.4, 5.22, 13.65, 15.9, 1, 0.45, 190, 70],
  [2.5, 3.3, 10.55, 12.4, 0, 0.3, 140, 75], [4.4, 5.2, 10.55, 12.4, 0, 0.6, 165, 70],
  [2.5, 3.3, 7.5, 9.35, 0, 0.35, 150, 80], [4.4, 5.2, 7.5, 9.35, 0, 0.5, 175, 80],
  [2.5, 3.3, 4.25, 6.2, 0, 0.55, 150, 55], [4.4, 5.2, 4.25, 6.2, 0, 0.4, 170, 45],
]) {
  const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 165 });
  box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.12]);
}

// The fire escape.
const iron = { hidden: true, tint: 175 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [2.15, 5.75];
const OUT = 0.8;
const FLOORS = [4.1, 7.35, 10.4, 13.45];
for (const y of FLOORS) {
  for (let z = 0.08; z < OUT; z += 0.14) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.12, y - 0.07], [OUT - 0.04, OUT]);
  for (const up of [-0.03, 0.9]) {
    bar([L, R], [y + up, y + up + 0.04], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.04], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.02, OUT - 0.005]);
  for (const x of [L + 0.1, R - 0.15]) run([[0, y - 0.65], [0.06, y - 0.65], [OUT - 0.1, y - 0.1], [OUT - 0.22, y - 0.1]], [x, x + 0.04], iron);
}
// The stairs rise to the right.
for (let i = 1; i < FLOORS.length; i++) {
  const [low, high] = [FLOORS[i - 1], FLOORS[i]];
  const [foot, head] = [L + 0.65, L + 2.2];
  for (const z of [0.3, 0.72]) {
    slab([[foot, low], [foot + 0.12, low], [head + 0.12, high], [head, high]], [z, z + 0.04], iron);
    slab([[foot, low + 0.8], [foot + 0.04, low + 0.8], [head + 0.04, high + 0.8], [head, high + 0.8]], [z, z + 0.03], iron);
  }
  for (let k = 1; k < 11; k++) {
    const x = foot + ((head - foot) * k) / 11;
    const y = low + ((high - low) * k) / 11;
    bar([x - 0.06, x + 0.18], [y - 0.02, y + 0.015], [0.3, 0.76]);
  }
}
for (const [a, b, y0] of [[2.2, 2.7, 3.3], [4.75, 5.25, 2.9]]) {
  for (const x of [a, b]) bar([x, x + 0.04], [y0, 7.35], [OUT + 0.02, OUT + 0.06]);
  for (let y = y0 + 0.15; y < 7.35; y += 0.3) bar([a, b], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);
}

// The bracketed cornice.
const C = 17.05;
run([[0, C + 1.12], [0.45, C + 1.15], [0.48, C + 1.28], [0.6, C + 1.4], [0.6, C + 1.48], [0, C + 1.5]], [0, W]);
box([0, W], [C + 0.95, C + 1.12], [0, 0.14]);
box([0, W], [C - 0.02, C + 0.1], [0, 0.12]);
for (let i = 0; i < 6; i++) {
  const x = 0.14 + (i * (W - 0.28)) / 5;
  run([[0, C], [0.14, C + 0.05], [0.18, C + 0.65], [0.4, C + 0.9], [0.45, C + 1.15], [0, C + 1.15]], [x - 0.1, x + 0.1]);
}

face(block([0, W], [0, 18.5]), 0, {}, openings);
body(h, W, 18.5);

export const build = (kit: Kit) => house(kit, h, photos);
