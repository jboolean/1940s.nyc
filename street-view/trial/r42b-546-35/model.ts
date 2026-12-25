/** 707-709 Broadway: tall loft with banded piers, giant columns below, brick side wall. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 15;
const TOP = 38;
const D = 13;
const seen = (px: number, py: number): [number, number] => [249 + px / 1.4019, 0 + py / 1.4019];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00546_0035',
    start: [56, 0.1, 25.3],
    pairs: [
      at(0, 0, 0, 309, 984),
      at(0, 38, 0, 352, 118),
      at(15, 38, 0, 529, -80),
      at(15, 0, 0, 507, 990),
    ],
    masks: [
      // the film's edge
      mask([-340, -400], [1500, -400], [1500, 42], [-340, 36]),
      // truck, cars, board, man
      mask(
        [-60, 1092], [143, 1100], [143, 1132], [178, 1142], [178, 1160], [160, 1166], [158, 1212], [212, 1212], [235, 1188],
        [256, 1204], [380, 1210], [1060, 1210], [1060, 1560], [-60, 1560]
      ),
      // the two houses to the right
      mask(
        [386, 850], [500, 815], [575, 752], [580, 525], [560, 495], [880, 332], [1060, 400], [1060, 1560], [368, 1560],
        [368, 1200], [376, 1000], [381, 900]
      ),
    ],
    levels: [74, 253],
  },
];

const h = maker();
const { openings, box, slab, face, reveal, sash } = h;

// Windows: each row's foot and head at the left and at the right end.
const HIGH: Spot[] = [[0.77, 1.97], [3.2, 4.95], [5.35, 7.0], [7.7, 9.3], [9.7, 11.25], [12.35, 13.65]];
const LOW: Spot[] = [[0.57, 1.9], [2.95, 4.82], [5.2, 6.8], [7.6, 9.15], [9.6, 11.1], [12.15, 13.65]];
const ROWS: { x: Spot[]; foot: Spot; top: Spot; lit: number }[] = [
  { x: HIGH, foot: [31.45, 31.35], top: [33.65, 33.6], lit: 1 },
  { x: HIGH, foot: [27.85, 27.7], top: [30.0, 29.85], lit: 1 },
  { x: HIGH, foot: [24.35, 24.1], top: [26.4, 26.15], lit: 1 },
  { x: LOW, foot: [20.5, 20.15], top: [22.85, 22.6], lit: 0.5 },
  { x: LOW, foot: [16.95, 16.6], top: [19.3, 18.95], lit: 0 },
  { x: LOW, foot: [13.1, 12.65], top: [15.65, 15.2], lit: 0 },
  { x: [LOW[0], LOW[5]], foot: [8.7, 8.1], top: [11.7, 11.25], lit: 0 },
];
const SHADES = [0.1, 0.45, 0.5, 0.4, 0.55, 0.15];
const pane = (x: Spot, y: Spot, i: number, lit: number) =>
  sash(x, y, -0.35, { glass: 42 + ((i * 7) % 12), wood: 70, blind: lit ? 190 : 85, shade: lit ? SHADES[i % 6] * lit : (i % 3) * 0.15 });
for (const [r, row] of ROWS.entries())
  for (const [i, x] of row.x.entries()) {
    const t = (x[0] + x[1]) / 2 / W;
    const y: Spot = [row.foot[0] + (row.foot[1] - row.foot[0]) * t, row.top[0] + (row.top[1] - row.top[0]) * t];
    const o = block(x, y);
    openings.push(o);
    reveal(o, [-0.35, 0], {});
    pane(x, y, i + r * (r > 3 ? 1 : 0), row.lit);
  }
// The top row, arched in the middle.
const crown = [
  block([0.85, 1.95], [35.3, 37.25]),
  ...([[3.5, 4.85], [5.6, 6.95], [7.95, 9.25], [9.8, 11.1]] as Spot[]).map(([a, b]) => arched(a, b, 35.5, 36.55, 37.05)),
  block([12.45, 13.65], [35.3, 37.25]),
];
for (const [i, x] of ([[0.85, 1.95], [3.5, 4.85], [5.6, 6.95], [7.95, 9.25], [9.8, 11.1], [12.45, 13.65]] as Spot[]).entries()) {
  openings.push(crown[i]);
  reveal(crown[i], [-0.35, 0], i > 2 ? { hidden: true, tint: 150, of: 'limestone' } : {});
  pane(x, [35.3, 37.25], i, 0);
}

face(block([0, W], [0, TOP]), 0, {}, openings);
// Past the film's edge the right end mirrors the left.
face([[7.2, 37.9], [15, 33.75], [15, 38], [7.2, 38]], 0.01, { twin: 7.35 }, crown.slice(3));

// Cornices; the photo's lines fall a little to the right.
const course = (l: number, r: number, high: number, z: number) =>
  slab([[0, l - high], [W, r - high], [W, r], [0, l]], [0, z], {});
course(12.7, 12.2, 0.35, 0.45);
course(12.35, 11.85, 0.35, 0.25);
course(16.65, 16.25, 0.5, 0.35);
course(23.95, 23.75, 0.5, 0.3);
course(34.85, 34.7, 0.6, 0.25);
// The balcony before the middle, on its carved consoles.
box([2.9, 11.9], [34.1, 35.05], [0, 0.5], {});
for (const x of [3.0, 4.95, 7.0, 9.25, 11.2])
  h.run([[0, 33.4], [0.14, 33.45], [0.22, 33.8], [0.44, 34.1], [0, 34.1]], [x, x + 0.4], {});
box([0, 7.35], [37.45, TOP], [0, 0.4], {});
box([7.35, W], [37.45, TOP], [0, 0.4], { twin: 7.35 });

// The foot, behind truck and cars: go on from what stands clear above it.
const STEP = 1.05;
const CLEAR = 4.8;
// left bay after the right one
face(block([0, 3.0], [CLEAR + 0.45, 8.65]), 0.01, { borrow: [11.7, -0.45] });
face(block([3.0, 5.2], [CLEAR, 7.8]), 0.01, { borrow: [4.0, 0] });
for (let k = 1; k <= 5; k++) {
  const y0 = Math.max(0, CLEAR - k * STEP);
  const y1 = CLEAR - (k - 1) * STEP;
  const dy = k * STEP;
  face(block([0, 3.0], [Math.max(0, y0 + (y0 ? 0.45 : 0)), y1 + 0.45]), 0.01, { borrow: [11.7, dy - 0.45] });
  face(block([3.0, 5.2], [y0, y1]), 0.01, { borrow: [4.0, dy] });
  face(block([5.2, W], [y0, y1]), 0.01, { borrow: [0, dy] });
}

corner(h, 'right', W, (wall) => {
  for (const [x, y] of [
    [[4.85, 5.55], [26.95, 29.1]],
    [[7.5, 8.2], [26.7, 28.8]],
  ] as [Spot, Spot][]) {
    const o = block(x, y);
    wall.openings.push(o);
    wall.reveal(o, [-0.2, 0], {});
    wall.sash(x, y, -0.2, { glass: 60, wood: 60, blind: 165, shade: 0.9 });
  }
  wall.face(block([0, D], [11.5, TOP]), 0, {}, [...wall.openings]);
  wall.face(block([0, D], [0, 11.5]), 0, { hidden: true, tint: 95, of: 'brick' });
});
body(h, W, TOP, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
