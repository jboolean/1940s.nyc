/** Left half of the six-bay brick pair. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [px / 1.9133, 230 + py / 1.9133];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [25, 2.3, 26.3],
    pairs: [at(0, 0, 0, 34, 920), at(0, 14.4, 0, 54, 345), at(7.6, 14.4, 0, 313, 300), at(7.6, 0, 0, 292, 934)],
    masks: [
      // Sky and the house behind.
      poly([[0, 0], [713, 0], [690, 2], [70, 108], [0, 118]]),
      // Fire escape.
      poly([[370, 550], [713, 470], [713, 660], [390, 690]]),
      poly([[355, 830], [713, 760], [713, 940], [375, 965]]),
      poly([[340, 1100], [713, 1070], [713, 1250], [355, 1275]]),
      // Truck, people, car, board.
      poly([[0, 990], [190, 1040], [195, 1100], [280, 1100], [290, 1440], [0, 1460]]),
      poly([[255, 1190], [335, 1180], [385, 1200], [385, 1405], [250, 1415]]),
      poly([[500, 1270], [640, 1180], [713, 1175], [713, 1500], [500, 1500]]),
    ],
    levels: [0, 196],
  },
  {
    id: 'nynyma_rec0040_1_00938_0062',
    start: [25, 2, 25.4],
    pairs: [at(0, 0, 0, 221.7, 1004.4), at(0, 14.4, 0, 242.1, 461.4), at(7.6, 14.4, 0, 479.3, 403.1), at(7.6, 0, 0, 466.5, 1020.3)],
    masks: [
      [[0, 0], [1000, 0], [1000, 200], [225, 408], [0, 440]],
      [[355, 440], [500, 440], [500, 835], [355, 835]],
      [[0, 835], [285, 855], [325, 885], [325, 1050], [0, 1210]],
      [[190, 1040], [360, 1040], [375, 980], [415, 980], [430, 1040], [600, 1040], [600, 1140], [190, 1140]],
      [[455, 1000], [500, 950], [600, 935], [600, 1110], [455, 1110]],
    ],
    levels: [2, 201],
  },
];

const h = maker();
const { openings, box, band, run, reveal, face, sash } = h;
const W = 7.6;
const TOP = 15.3;

const A: Spot = [0.86, 2.0];
const B: Spot = [3.25, 4.4];
const C: Spot = [5.72, 6.86];
const FLOORS = [[11.8, 13.62, 13.88], [8.4, 10.2, 10.46], [4.8, 6.94, 7.2]] as const;
for (const [foot, spring, top] of FLOORS) {
  for (const x of [A, B, C]) {
    // Behind the fire escape: borrow the clean window beside it.
    const look = x === C ? { borrow: [B[0] - C[0], 0] as [number, number] } : {};
    const o = arched(x[0], x[1], foot, spring, top);
    openings.push(o);
    reveal(o, [-0.15, 0], look);
    face(o, -0.15, look);
    box([x[0] - 0.08, x[1] + 0.08], [foot - 0.14, foot], [0, 0.1], look);
  }
}
// Ground windows: behind the truck and people.
for (const x of [A, B]) {
  const o = arched(x[0], x[1], 1.2, 3.22, 3.48);
  openings.push(o);
  reveal(o, [-0.18, 0], { tint: 70 });
  sash(x, [1.2, 3.48], -0.18, { glass: 65, wood: 80, blind: 140, shade: x === A ? 0.4 : 0.6 });
  box([x[0] - 0.08, x[1] + 0.08], [1.06, 1.2], [0, 0.1], { hidden: true, tint: 80, of: 'brownstone' });
}
// Door's foot, low step.
face(block([5.95, 7.2], [0.35, 1.1]), 0.006, { hidden: true, tint: 22, of: 'wood' });
box([5.7, 7.6], [0, 0.35], [0, 0.45], { hidden: true, tint: 80, of: 'brownstone' });
// Door hood.
band([5.8, 7.45], 3.42, 0.3, 0.2, [0, 0.28]);
for (const x of [5.75, 7.3]) box([x, x + 0.18], [3.0, 3.45], [0, 0.18]);

// Cornice and carved brackets.
run([[0, 15.05], [0.12, 15.08], [0.15, 15.2], [0.5, 15.28], [0.55, 15.52], [0, 15.56]], [0, W]);
for (const x of [0.38, 2.7, 5.1, 7.15])
  run([[0, 14.05], [0.14, 14.15], [0.2, 14.4], [0.14, 14.55], [0.34, 14.75], [0.42, 15.05], [0, 15.05]], [x - 0.17, x + 0.17]);

// Half of the central fire escape.
const iron = { hidden: true, tint: 45, of: 'iron' as const };
const OUT = 0.9;
const L = 4.9;
for (const y of [4.65, 8.1, 11.52]) {
  for (let z = 0.04; z < OUT; z += 0.13) box([L, W], [y - 0.03, y], [z, z + 0.05], iron);
  box([L, W], [y - 0.12, y - 0.06], [OUT - 0.04, OUT], iron);
  box([L, W], [y + 0.98, y + 1.02], [OUT - 0.04, OUT], iron);
  box([L, L + 0.03], [y + 0.98, y + 1.02], [0, OUT], iron);
  for (let x = L; x < W; x += 0.17) box([x, x + 0.018], [y, y + 1], [OUT - 0.025, OUT - 0.008], iron);
  for (let z = 0.05; z < OUT - 0.05; z += 0.17) box([L + 0.008, L + 0.025], [y, y + 1], [z, z + 0.018], iron);
  for (const x of [L + 0.2, W - 0.34])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.05, y - 0.08], [OUT - 0.15, y - 0.08]], [x, x + 0.04], iron);
}

// The foot of the wall is behind truck and car: clean brick from between the floors above.
const brick = (x: Spot, y: Spot, dy: number) => face(block(x, y), 0.004, { borrow: [0, dy] });
brick([0, 5.75], [0, 1.06], 7.3);
for (const x of [[0, 0.78], [2.08, 3.17], [4.48, 5.6]] as Spot[]) brick(x, [1.06, 2.05], 6.24);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
