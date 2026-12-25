/** Right half of the six-bay brick pair. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [232 + px / 1.7442, 173 + py / 1.7442];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [15.4, 1.7, 24.7],
    pairs: [at(0, 0, 0, 292, 934), at(0, 14.3, 0, 313, 300), at(7.6, 14.3, 0, 628, 243), at(7.6, 0, 0, 633, 953)],
    masks: [
      // Sky.
      poly([[0, 0], [700, 0], [690, 2], [0, 128]]),
      // Fire escape.
      poly([[0, 300], [262, 300], [298, 340], [292, 440], [0, 455]]),
      poly([[0, 575], [255, 572], [292, 600], [285, 700], [0, 720]]),
      poly([[0, 862], [250, 862], [285, 880], [278, 975], [0, 985]]),
      // Car and board.
      poly([[60, 1340], [90, 1270], [190, 1180], [330, 1170], [500, 1185], [560, 1250], [760, 1262], [800, 1340], [800, 1500], [60, 1500]]),
    ],
    levels: [8, 204],
  },
  {
    id: 'nynyma_rec0040_1_00938_0062',
    start: [14, 1.9, 22.3],
    pairs: [at(0, 0, 0, 466.2, 1020.5), at(0, 14.3, 0, 479.4, 402.9), at(7.6, 14.3, 0, 788.7, 324.1), at(7.6, 0, 0, 818.5, 1044.5)],
    masks: [
      [[0, 0], [1000, 0], [1000, 250], [460, 400], [0, 500]],
      [[440, 440], [575, 440], [575, 835], [440, 835]],
      [[455, 1000], [500, 950], [560, 930], [700, 935], [760, 975], [885, 990], [900, 1120], [455, 1120]],
      [[180, 1040], [610, 1040], [610, 1140], [180, 1140]],
    ],
    levels: [16, 200],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, sash } = h;
const W = 7.6;
const TOP = 15.2;

const C: Spot = [3.03, 4.17];
const D: Spot = [5.4, 6.54];
const B: Spot = [0.69, 1.83];
const FLOORS = [[11.8, 13.49, 13.73], [8.4, 10.17, 10.43], [4.93, 6.87, 7.13]] as const;
for (const [foot, spring, top] of FLOORS) {
  for (const x of [B, C, D]) {
    // Behind the fire escape: borrow the clean window beside it.
    const look = x === B ? { borrow: [C[0] - B[0], 0] as [number, number] } : {};
    const o = arched(x[0], x[1], foot, spring, top);
    openings.push(o);
    reveal(o, [-0.15, 0], look);
    face(o, -0.15, look);
    box([x[0] - 0.08, x[1] + 0.08], [foot - 0.14, foot], [0, 0.1], look);
  }
}
// Ground windows: their feet are behind the car in both photos.
for (const x of [C, D]) {
  const o = arched(x[0], x[1], 1.2, 3.22, 3.48);
  openings.push(o);
  reveal(o, [-0.18, 0], { tint: 70 });
  sash(x, [1.2, 3.48], -0.18, { glass: 70, wood: 85, blind: 150, shade: x === C ? 0.65 : 0.55 });
  box([x[0] - 0.08, x[1] + 0.08], [1.06, 1.2], [0, 0.1], { hidden: true, tint: 80, of: 'brownstone' });
}
// Door's foot behind the car, low step.
face(block([0.18, 1.32], [0.35, 1.3]), 0.006, { hidden: true, tint: 22, of: 'wood' });
box([0, 1.6], [0, 0.35], [0, 0.45], { hidden: true, tint: 80, of: 'brownstone' });
// Door hood.
band([0.05, 1.45], 3.42, 0.3, 0.2, [0, 0.28]);
for (const x of [0.02, 1.34]) box([x, x + 0.18], [3.0, 3.45], [0, 0.18]);

// Cornice and carved brackets.
run([[0, 14.95], [0.12, 14.98], [0.15, 15.1], [0.5, 15.18], [0.55, 15.42], [0, 15.46]], [0, W]);
for (const x of [0.5, 2.52, 4.86, 7.22])
  run([[0, 13.95], [0.14, 14.05], [0.2, 14.3], [0.14, 14.45], [0.34, 14.65], [0.42, 14.95], [0, 14.95]], [x - 0.17, x + 0.17]);

// Half of the central fire escape.
const iron = { hidden: true, tint: 45, of: 'iron' as const };
const OUT = 0.9;
const R = 2.7;
for (const y of [4.65, 8.1, 11.52]) {
  for (let z = 0.04; z < OUT; z += 0.13) box([0, R], [y - 0.03, y], [z, z + 0.05], iron);
  box([0, R], [y - 0.12, y - 0.06], [OUT - 0.04, OUT], iron);
  box([0, R], [y + 0.98, y + 1.02], [OUT - 0.04, OUT], iron);
  box([R - 0.03, R], [y + 0.98, y + 1.02], [0, OUT], iron);
  for (let x = 0.05; x < R; x += 0.17) box([x, x + 0.018], [y, y + 1], [OUT - 0.025, OUT - 0.008], iron);
  for (let z = 0.05; z < OUT - 0.05; z += 0.17) box([R - 0.025, R - 0.008], [y, y + 1], [z, z + 0.018], iron);
  for (const x of [0.3, R - 0.2])
    run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.05, y - 0.08], [OUT - 0.15, y - 0.08]], [x, x + 0.04], iron);
}
void slab;

// The foot of the wall is behind the car: clean brick from between the floors above.
const brick = (x: Spot, y: Spot, dx: number, dy: number) => face(block(x, y), 0.004, { borrow: [dx, dy] });
brick([1.45, 2.75], [0, 1.06], 2.7, 7.35);
brick([2.75, 7.6], [0, 1.06], 0, 7.35);
for (const x of [[1.45, 2.95], [4.25, 5.32], [6.62, 7.6]] as Spot[]) brick(x, [1.06, 2.05], x[0] < 2 ? 2.7 : 0, 6.29);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
