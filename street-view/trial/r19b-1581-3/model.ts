/** York Avenue: the north end of the ornate tenement, the pork and beef store. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [329 + px / 1.9634, 159 + py / 1.9634];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, c: number, b: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, c: number, b: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [23, 1.6, 37.6],
    pairs: [at(0, 0, 0, 389, 840), at(0, 17.7, 0, 389, 272), at(7.6, 17.7, 0, 615, 229), at(7.6, 0, 0, 616, 843)],
    masks: [
      poly([[0, -20], [700, -20], [545, 10], [105, 115], [105, 480], [0, 500]]),
      // The fire escape.
      rect(208, 340, 430, 450), rect(208, 560, 428, 670), rect(205, 770, 428, 885), rect(200, 985, 450, 1062),
      poly([[340, 410], [380, 400], [285, 600], [250, 590]]), poly([[340, 630], [380, 620], [285, 800], [245, 790]]),
      poly([[330, 840], [360, 830], [285, 1000], [255, 995]]), rect(340, 825, 400, 1052),
      // Car and man.
      rect(0, 1250, 190, 1400), rect(445, 1280, 500, 1400),
    ],
    levels: [36, 254],
  },
  {
    id: 'nynyma_rec0040_1_01581_0004',
    start: [11, 1.7, 34.6],
    pairs: [at(0, 0, 0, 649, 787.1), at(0, 17.7, 0, 635.5, 106.2), at(7.6, 17.7, 0, 942, 41.9), at(7.6, 0, 0, 952.4, 785.8)],
    masks: [own(0, 0, 1000, 30), own(580, 735, 780, 830)],
    levels: [14, 254],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const W = 7.6;

// The windows behind the fire escape: [x0, x1, foot, top, arched, shade, blind, glass].
for (const [a, b, foot, top, round, shade, blind, glass] of [
  [2.55, 3.35, 14.0, 16.25, 1, 0.6, 190, 75], [4.35, 5.15, 14.0, 16.25, 1, 0.3, 170, 65],
  [2.45, 3.3, 10.85, 12.7, 0, 0.45, 160, 75], [4.3, 5.15, 10.85, 12.7, 0, 0.65, 185, 80],
  [2.45, 3.3, 7.75, 9.6, 0, 0.3, 150, 70], [4.3, 5.15, 7.75, 9.6, 0, 0.55, 170, 80],
  [2.45, 3.3, 4.4, 6.45, 0, 0.5, 150, 70], [4.3, 5.15, 4.4, 6.45, 0, 0.6, 180, 80],
]) {
  const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 165 });
  box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.12]);
}

// The fire escape.
const iron = { hidden: true, tint: 90 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [2.0, 5.8];
const OUT = 0.8;
const FLOORS = [4.35, 7.6, 10.6, 13.6];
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
  const [foot, head] = [L + 0.8, L + 2.3];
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
for (const x of [4.55, 5.0]) bar([x, x + 0.04], [3.6, 7.6], [OUT + 0.02, OUT + 0.06]);
for (let y = 3.75; y < 7.6; y += 0.3) bar([4.55, 5.0], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);

// The bracketed cornice.
const C = 17.65;
run([[0, C + 1.12], [0.45, C + 1.15], [0.48, C + 1.28], [0.6, C + 1.4], [0.6, C + 1.48], [0, C + 1.5]], [0, W]);
box([0, W], [C + 0.95, C + 1.12], [0, 0.14]);
box([0, W], [C - 0.02, C + 0.1], [0, 0.12]);
for (let i = 0; i < 6; i++) {
  const x = 0.14 + (i * (W - 0.28)) / 5;
  run([[0, C], [0.14, C + 0.05], [0.18, C + 0.65], [0.4, C + 0.9], [0.45, C + 1.15], [0, C + 1.15]], [x - 0.1, x + 0.1]);
}

// The wide striped awning with its cheeks, and the small one over a window.
run([[0, 3.45], [1.3, 2.15], [1.3, 1.82], [1.27, 1.82], [1.27, 2.12], [0, 3.39]], [0.05, 7.55]);
for (const x of [0.05, 7.52]) run([[0, 3.42], [1.3, 2.12], [1.3, 1.85], [0, 2.9]], [x, x + 0.03]);
run([[0, 6.45], [0.65, 5.2], [0.65, 5.0], [0.62, 5.0], [0.62, 5.18], [0, 6.38]], [0.15, 1.45]);

face(block([0, W], [0, 19.1]), 0, {}, openings);
body(h, W, 19.1);

export const build = (kit: Kit) => house(kit, h, photos);
