/** Wide brick apartments with a projecting arched entrance. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [173 + px / 1.4521, 0 + py / 1.4521];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00973_0032a',
    start: [-9.6, 1.6, 19.1],
    pairs: [at(0, 0, 0, 233, 953), at(0, 19.2, 0, 283, 24), at(15, 19.2, 0, 730, 289), at(15, 0, 0, 729, 937)],
    masks: [
      // Sky.
      poly([[150, 0], [900, 0], [900, 1000], [835, 1000], [815, 400], [708, 320], [704, 308], [160, 20]]),
      // Fire escape.
      poly([[428, 322], [500, 318], [645, 440], [645, 485], [615, 560], [622, 640], [645, 700], [645, 1055], [575, 1062], [482, 1055], [482, 900], [420, 850], [420, 560], [445, 480], [432, 340]]),
      // Cart, board.
      poly([[0, 1245], [85, 1245], [85, 1460], [0, 1460]]),
      poly([[250, 1448], [690, 1448], [690, 1500], [250, 1500]]),
    ],
    levels: [13, 254],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, band } = h;
// (the only opening is none: the porch arch stands before the wall)
const W = 15;
const TOP = 19.2;

const FLOORS: Spot[] = [[5.0, 6.9], [8.5, 10.45], [12.1, 13.85], [15.8, 17.4]];
for (const y of FLOORS) {
  // Behind the fire escape: borrow the clean windows at the left.
  for (const [a, from] of [[5.43, 1.35], [7.48, 3.4], [9.48, 3.4]]) {
    const x: Spot = [a, a + 0.7];
    const look = { borrow: [from - a, 0] as [number, number] };
    // Flat in the wall's plane: the source window is flat too.
    face(block(x, y), 0.006, look);
    face(block([a - 0.2, a + 0.9], [y[1], y[1] + 0.45]), 0.006, look);
    box([a - 0.05, a + 0.75], [y[0] - 0.12, y[0]], [0, 0.08], look);
  }
  for (const a of [1.35, 3.4]) box([a - 0.05, a + 0.75], [y[0] - 0.12, y[0]], [0, 0.08]);
}

// Cornices and string courses.
const course = (x: Spot, y: number, tall: number, out: number) =>
  run([[0, y], [out * 0.5, y + tall * 0.2], [out * 0.6, y + tall * 0.6], [out, y + tall * 0.75], [out, y + tall], [0, y + tall]], x);
course([0, W], 14.3, 0.45, 0.2);
course([0, W], 15.15, 0.55, 0.4);
course([0, W], 18.35, 0.5, 0.3);
for (const y of [8.0, 11.55]) {
  course([1.0, 10.8], y, 0.35, 0.16);
  course([11.6, 14.1], y, 0.35, 0.16);
}
// Parapet over the main part.
box([0, 11.7], [TOP, 19.95], [-0.3, 0]);
course([0, 11.7], 19.6, 0.35, 0.2);
course([11.7, W], 18.95, 0.3, 0.2);

// Shop cornices.
course([0, 4.5], 4.15, 0.55, 0.4);
course([8.0, W], 4.15, 0.55, 0.4);

// The entrance porch with its arch.
const way = arched(5.15, 7.05, 0.35, 2.5, 3.45);
slab(block([4.5, 7.75], [0, 4.55]), [0.55, 0.9], {}, [way]);
for (const x of [[4.5, 4.8], [7.45, 7.75]] as Spot[]) box(x, [0, 4.55], [0, 0.55]);
reveal(way, [0, 0.9], { hidden: true, tint: 45, of: 'brownstone' });
face(way, 0.02, { hidden: true, tint: 22, of: 'wood' });
band([5.0, 7.2], 2.5, 1.1, 0.14, [0.9, 0.98]);
for (const x of [[4.45, 5.15], [7.05, 7.8]] as Spot[]) box(x, [2.4, 2.7], [0.85, 1.0]);
run([[0, 4.55], [1.0, 4.6], [1.08, 4.85], [0, 4.85]], [4.4, 7.85]);

// Steps.
const stone = { hidden: true, tint: 75, of: 'granite' as const };
for (const x of [[0, 4.5], [8.0, 15]] as Spot[]) {
  box(x, [0, 0.3], [0, 0.45], stone);
  box(x, [0, 0.15], [0.45, 0.8], stone);
}
box([4.5, 7.75], [0, 0.35], [0.02, 1.1], stone);
box([4.6, 7.65], [0, 0.18], [1.1, 1.45], stone);

// Fire escape.
const iron = { hidden: true, tint: 45, of: 'iron' as const };
const OUT = 0.95;
const [L, R] = [5.3, 9.6];
const decks = [8.45, 12.05, 15.7];
for (const [i, y] of decks.entries()) {
  for (let z = 0.05; z < OUT; z += 0.13) box([L, R], [y - 0.03, y], [z, z + 0.05], iron);
  box([L, R], [y - 0.12, y - 0.06], [OUT - 0.04, OUT], iron);
  box([L, R], [y + 0.95, y + 0.99], [OUT - 0.04, OUT], iron);
  for (const x of [L, R - 0.03]) {
    box([x, x + 0.03], [y + 0.95, y + 0.99], [0, OUT], iron);
    box([x, x + 0.03], [y, y + 0.99], [OUT - 0.03, OUT], iron);
    run([[0, y - 0.8], [0.06, y - 0.8], [OUT - 0.05, y - 0.1], [OUT - 0.15, y - 0.1]], [x, x + 0.04], iron);
  }
  for (let x = L; x < R; x += 0.45) box([x, x + 0.018], [y, y + 0.97], [OUT - 0.025, OUT - 0.008], iron);
  const under = i ? decks[i - 1] : 4.85;
  const [hi, lo] = [8.3, 6.5];
  for (const z of [0.4, 0.85])
    slab([[lo, under], [lo + 0.12, under], [hi + 0.12, y], [hi, y]], [z, z + 0.03], iron);
  for (let n = 1; n < 13; n++) {
    const x = lo + ((hi - lo) * n) / 13;
    const s = under + ((y - under) * n) / 13;
    box([x - 0.12, x + 0.12], [s - 0.03, s], [0.4, 0.88], iron);
  }
}
for (const x of [8.6, 9.1]) box([x, x + 0.035], [3.0, 8.45], [1.1, 1.135], iron);
for (let y = 3.15; y < 8.4; y += 0.3) box([8.6, 9.1], [y, y + 0.025], [1.1, 1.13], iron);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
