/** York Avenue: the brownstone-fronted tenement, meats and dairy. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [324 + px / 1.9868, 118 + py / 1.9868];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, b: number, c: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0004',
    start: [22.2, 1, 32.1],
    pairs: [at(0, 0, 0, 385, 790), at(0, 15, 0, 384, 243), at(7.6, 15, 0, 637, 188), at(7.6, 0, 0, 638, 793)],
    masks: [
      poly([[-20, -20], [760, -20], [760, 20], [620, 45], [115, 180], [-20, 200]]),
      // The car, the man and the pram; the neighbour.
      rect(505, 750, 1310, 1460), rect(190, 265, 1255, 1405), rect(160, 215, 1270, 1360),
      // CHOICE, cut in two by the hanging sign: the whole word.
      rect(116, 234, 1062, 1096),
      poly([[636, 0], [760, 0], [760, 1060], [636, 1060]]),
    ],
    levels: [36, 255],
  },
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [31.4, 1.3, 33.6],
    pairs: [at(0, 0, 0, 187, 840.5), at(0, 15, 0, 196.9, 375.6), at(7.6, 15, 0, 389.1, 338.7), at(7.6, 0, 0, 382.8, 846.7)],
    masks: [
      [[0, 300], [180, 330], [197, 372], [389, 335], [420, 300], [420, 100], [0, 100]],
      own(250, 362, 0, 1010), own(245, 345, 300, 640), own(0, 262, 755, 965), own(188, 238, 712, 734),
    ],
    levels: [39, 255],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const W = 7.6;
const TOP = 15;

const COLS: Spot[] = [[0.68, 1.5], [2.48, 3.3], [4.3, 5.12], [6.1, 6.93]];
const FLOORS: [number, number, number[]][] = [
  [12.3, 13.95, [0.55, 0.55, 0.5, 0.45]],
  [9.55, 11.25, [0.5, 0.55, 0.55, 0.5]],
  [6.75, 8.45, [0.45, 0.3, 0.4, 0.55]],
  [3.95, 5.65, [0.1, 0.5, 0.5, 0.45]],
];
for (const [f, [foot, top, shades]] of FLOORS.entries())
  for (const [c, [a, b]] of COLS.entries()) {
    const hole = block([a, b], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([a, b], [foot, top], -0.22, { shade: shades[c], blind: 170 + ((c * 37 + f * 13) % 50), glass: 55 + ((c * 23 + f * 7) % 35), wood: 165 });
    // The stone surround with its flat cap, sill and feet.
    for (const x of [a - 0.2, b + 0.04]) box([x, x + 0.16], [foot, top + 0.18], [0, 0.09]);
    box([a - 0.28, b + 0.28], [top + 0.18, top + 0.36], [0, 0.17]);
    box([a - 0.2, b + 0.2], [foot - 0.14, foot], [0, 0.15]);
    for (const x of [a - 0.17, b + 0.05]) box([x, x + 0.12], [foot - 0.26, foot - 0.14], [0, 0.1]);
  }
// The two small striped awnings, over the left pair of the second floor up.
for (const [a, b] of [COLS[0], COLS[1]])
  run([[0, 8.5], [0.55, 7.75], [0.55, 7.6], [0.52, 7.6], [0.52, 7.72], [0, 8.43]], [a - 0.08, b + 0.08]);

for (const [a, b, c, d] of [[0.15, 2.2, 0.6, 2.85], [2.35, 3.3, 0.05, 2.85], [3.65, 5.3, 0.05, 2.85], [5.55, 7.25, 0.7, 2.85]]) {
  const hole = block([a, b], [c, d]);
  openings.push(hole);
  reveal(hole, [-0.25, 0]);
  face(hole, -0.25);
  for (const x of [a - 0.08, b]) box([x, x + 0.08], [0, d], [0, 0.1]);
}
box([0, 7.4], [3.15, 3.65], [0, 0.15]);
box([0, W], [3.65, 3.75], [0, 0.2]);
// The dairy's awning, and the white sign hung out.
run([[0, 3.1], [1.1, 1.9], [1.1, 1.6], [1.06, 1.6], [1.06, 1.87], [0, 3.03]], [3.55, 7.35]);
for (const x of [3.55, 7.31]) run([[0, 3.05], [1.08, 1.88], [1.08, 1.65], [0, 2.4]], [x, x + 0.04]);
box([1.12, 1.87], [3.05, 4.15], [0.5, 0.56]);
face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
box([0, W], [14.85, 15.0], [0, 0.14]);
box([0, W], [15.0, 15.85], [0, 0.1]);
run([[0, 15.8], [0.45, 15.85], [0.6, 16.05], [0.6, 16.15], [0, 16.2]], [0, W]);
for (const [x, w] of [[0.1, 0.1], [1.9, 0.07], [3.75, 0.12], [5.6, 0.07], [7.48, 0.1]])
  run([[0.05, 14.8], [0.2, 14.85], [0.25, 15.4], [0.55, 15.8], [0.6, 16.15], [0.05, 16.15]], [x - w, x + w]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
