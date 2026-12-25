/** 404: old brick house of three floors under a slate mansard. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 11.8;
type P2 = [number, number];
const seen = (px: number, py: number): P2 => [213 + px / 1.8473, 273 + py / 1.8473];
/** From metres on the front to the photo. */
const onto = (q: P2[]) => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const [a1, a2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [b1, b2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const den = a1 * b2 - a2 * b1;
  const g = (sx * b2 - a2 * sy) / den;
  const k = (a1 * sy - sx * b1) / den;
  return (x: number, y: number): P2 => {
    const [s, t] = [x / W, y / TOP];
    const d = g * s + k * t + 1;
    return [((x1 - x0 + g * x1) * s + (x3 - x0 + k * x3) * t + x0) / d, ((y1 - y0 + g * y1) * s + (y3 - y0 + k * y3) * t + y0) / d];
  };
};
const wallAt = onto([[273, 1000], [655, 1005], [646, 432], [303, 343]]);
const up = (p: number[][]) => p.map(([x, y]) => wallAt(x / 80 - 1, 13.3 - y / 80));
const low = (p: number[][]) => p.map(([x, y]) => wallAt(x / 80 - 1, 5.3 - y / 80));
const line = (x0: number, y0: number, x1: number, y1: number, w = 3) => {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / l) * w, ((x1 - x0) / l) * w];
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
};

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00728_0041',
    start: [-7.3, -0.3, 21.4],
    pairs: [
      at(0, 0, 0, 273, 1000),
      at(0, 11.8, 0, 303, 343),
      at(7.6, 11.8, 0, 646, 432),
      at(7.6, 0, 0, 655, 1005),
    ],
    masks: [
      // The sky and the white loft behind.
      [[148, -80], [806, -80], [806, 290], [776, 272], [745, 285], [165, 128], [148, 90]].map(([x, y]) => seen(x, y)),
      // The upper stair, the decks, rails and struts.
      up([[250, 300], [282, 290], [412, 560], [385, 575]]),
      up(line(310, 300, 412, 475)),
      up([[232, 580], [272, 548], [480, 548], [478, 568], [425, 614], [412, 588], [345, 578], [270, 612], [240, 612]]),
      up(line(272, 488, 480, 493)), up(line(272, 488, 234, 520)), up(line(272, 488, 272, 552)),
      up(line(480, 493, 430, 520)), up(line(272, 520, 480, 524)),
      up([[425, 495], [480, 492], [480, 562], [425, 562]]),
      // The balcony of the dormer, where it hangs before the slates.
      up([[168, 250], [210, 208], [214, 290], [180, 312], [168, 310]]),
      up([[302, 212], [386, 214], [386, 300], [350, 312], [302, 306]]),
      up([[180, 288], [386, 288], [386, 306], [350, 312], [180, 312]]),
      // The lower stair and deck, and the ladder.
      up([[318, 566], [345, 562], [375, 640], [345, 640]]),
      low([[345, 0], [372, 0], [432, 130], [405, 140]]),
      low(line(372, 0, 440, 62)),
      low([[252, 156], [300, 134], [508, 140], [505, 152], [450, 182], [435, 160], [360, 154], [285, 182], [262, 182]]),
      low(line(303, 72, 505, 76)), low(line(303, 72, 258, 96)), low(line(303, 0, 303, 180, 5)), low(line(350, 0, 350, 180, 5)),
      low(line(300, 178, 354, 178, 4)), low(line(336, 180, 336, 246)),
      low([[258, 90], [303, 72], [303, 140], [258, 150]]),
      // Cart, barrels, crates, the man with his boards, the board.
      low([[-10, 360], [88, 340], [226, 340], [250, 366], [226, 385], [226, 408], [310, 412], [312, 450], [-10, 450]]),
      low([[426, 354], [462, 356], [530, 332], [546, 348], [548, 380], [584, 384], [584, 430], [630, 398], [632, 370], [570, 366], [570, 354], [634, 344], [620, 318], [632, 308], [648, 316], [668, 340], [716, 340], [716, 356], [684, 370], [690, 400], [668, 455], [426, 455]]),
      low([[395, 450], [424, 403], [450, 450]]),
    ],
    levels: [17, 205],
  },
];

const h = maker();
const { openings, box, run, slab, reveal, face } = h;

const glaze = (x: Spot, y: Spot, look = {}) => {
  const hole = block(x, y);
  openings.push(hole);
  reveal(hole, [-0.13, 0], look);
  face(hole, -0.13, look);
  box([x[0] - 0.07, x[1] + 0.07], [y[0] - 0.13, y[0]], [0, 0.08], look);
};
for (const y of [[6.33, 7.82], [3.57, 5.27]] as Spot[]) {
  glaze([0.74, 1.7], y);
  // The stair crosses the middle window: it wears its left neighbour.
  glaze([2.84, 3.8], y, { borrow: [-2.1, 0] });
  glaze([4.87, 5.8], [y[0] + 0.02, y[1] - 0.04]);
}
// Behind the crates and the man: the doors wear the foot of door 404.
face(block([5.38, 6.28], [0, 1.22]), 0.012, { borrow: [-2.5, 0] });
face(block([6.56, 7.44], [0, 1.36]), 0.012, { borrow: [-3.65, 0] });
face(block([4.2, 5.2], [0.12, 1.12]), 0.012, { borrow: [0, 1] });
face(block([5.2, 5.38], [0, 1.12]), 0.012, { borrow: [0, 1.12] });
face(block([6.28, 6.56], [0, 0.7]), 0.012, { borrow: [0, 1.4] });
face(block([6.28, 6.56], [0.7, 1.4]), 0.012, { borrow: [0, 0.7] });
const EAVE = 9.15;
face(block([0, W], [0, EAVE]), 0, {}, openings);
run([[0, 2.3], [0.08, 2.32], [0.08, 2.66], [0.14, 2.74], [0, 2.82]], [0, 6.52]);

// The bracketed cornice.
run([[0, 8.86], [0.42, 8.9], [0.46, 9], [0.55, 9.08], [0.55, 9.18], [0, 9.22]], [-0.02, W]);
run([[0, 8.5], [0.08, 8.52], [0.1, 8.6], [0, 8.62]], [0, W]);
for (let i = 0; i < 12; i++) {
  const x = 0.2 + i * 0.611;
  run([[0, 8.58], [0.14, 8.6], [0.2, 8.72], [0.38, 8.78], [0.42, 8.9], [0, 8.9]], [x - 0.09, x + 0.09]);
}

// The mansard, its top moulding and the party walls.
const slate = { tint: 75, of: 'brick' as const };
run([[0, EAVE], [-0.6, 12.08], [-0.7, 12.08], [-0.7, EAVE]], [0, W]);
run([[-0.62, 11.95], [-0.48, 12], [-0.44, 12.12], [-0.62, 12.16], [-0.75, 12.16], [-0.75, 11.95]], [0, W], { hidden: true, tint: 66, of: 'wood' });
for (const x of [[0, 0.1], [7.38, W]] as Spot[])
  run([[0.12, EAVE], [0.12, 9.75], [-0.42, 12.2], [-0.42, 12.32], [-1, 12.32], [-1, EAVE]], x, slate);

// The two dormers.
for (const [c, a, b] of [[2.13, 1.55, 2.76], [5.5, 4.9, 6.12]]) {
  slab(block([a, b], [EAVE, 10.95]), [-0.7, 0.02], { tint: 80, of: 'wood' });
  slab([[c - 0.78, 10.9], [c + 0.78, 10.9], [c + 0.78, 11.02], [c, 11.52], [c - 0.78, 11.02]], [-0.7, 0.16], { tint: 70, of: 'wood' });
  for (const x of [a, b - 0.14]) run([[0, 10.62], [0.06, 10.66], [0.13, 10.8], [0.13, 10.9], [0, 10.9]], [x, x + 0.14]);
}

// The fire escape and its stairs.
const iron = { hidden: true, tint: 62, of: 'iron' as const };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 1;
const DECKS: { x: Spot; y: number; well?: Spot }[] = [
  { x: [2.2, 4.72], y: 3.33 },
  { x: [1.92, 4.4], y: 6.09, well: [2.5, 3.1] },
  { x: [1.15, 3.27], y: 9.3, well: [1.8, 2.5] },
];
for (const { x: [L, R], y, well } of DECKS) {
  for (let z = 0.08; z < OUT - 0.05; z += 0.11)
    for (const [a, b] of well && z > 0.45 ? [[L, well[0]], [well[1], R]] : [[L, R]]) bar([a, b], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.07, y], [OUT - 0.04, OUT]);
  for (const x of [L, R - 0.04]) {
    bar([x, x + 0.04], [y - 0.07, y], [0, OUT]);
    if (y < 9) run([[0, y - 0.5], [0.05, y - 0.5], [OUT - 0.1, y - 0.07], [OUT - 0.18, y - 0.07]], [x, x + 0.035], iron);
    for (const u of [0.4, 0.8]) bar([x, x + 0.03], [y + u, y + u + 0.03], [0, OUT]);
    for (let z = 0.14; z < OUT; z += 0.14) bar([x, x + 0.016], [y, y + 0.8], [z, z + 0.016]);
  }
  for (const u of [0.4, 0.8]) bar([L, R], [y + u, y + u + 0.03], [OUT - 0.03, OUT]);
  for (let x = L; x < R; x += 0.14) bar([x, x + 0.016], [y, y + 0.8], [OUT - 0.022, OUT - 0.006]);
}
for (const [x0, y0, x1, y1] of [[1.85, 9.3, 3.47, 6.09], [2.6, 6.09, 3.78, 3.33]]) {
  for (const z of [0.48, 0.92]) {
    slab([[x1 - 0.06, y1], [x1 + 0.06, y1], [x0 + 0.06, y0], [x0 - 0.06, y0]], [z, z + 0.03], { ...iron, tint: 88 });
    if (z > 0.5) slab([[x1, y1 + 0.75], [x1 + 0.03, y1 + 0.75], [x0 + 0.03, y0 + 0.75], [x0, y0 + 0.75]], [z, z + 0.025], iron);
  }
  for (let i = 1; i < 13; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / 13, y0 + ((y1 - y0) * i) / 13];
    bar([x - 0.08, x + 0.06],[y - 0.025, y], [0.48, 0.94]);
  }
}
for (const x of [2.33, 2.84]) bar([x, x + 0.035], [2.9, 6.05], [OUT, OUT + 0.035]);
for (let y = 2.95; y < 6; y += 0.3) bar([2.33, 2.87], [y, y + 0.022], [OUT + 0.005, OUT + 0.027]);

body(h, W, EAVE);
box([0.02, W - 0.02], [EAVE, 12.08], [-7, -0.68], { hidden: true, tint: 75, of: 'brick' });

export const build = (kit: Kit) => house(kit, h, photos);
