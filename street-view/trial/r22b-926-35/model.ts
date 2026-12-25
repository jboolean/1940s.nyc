/** Brick house with arched top windows, pedimented centre and an awninged fruit shop. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [362 + px / 1.5152, 5 + py / 1.5152];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00926_0035',
    start: [-25.8, 2, 9.1],
    pairs: [at(0, 0, 0, 422, 915), at(0, 16.2, 0, 450, 75), at(10.4, 16.2, 0, 574, 271), at(10.4, 0, 0, 560.5, 890)],
    masks: [
      // Sky.
      poly([[248, 0], [412, 0], [412, 1150], [326, 1150], [320, 620], [368, 350], [250, 25]]),
      // The neighbour's cornice.
      poly([[0, 150], [152, 395], [155, 420], [115, 460], [100, 800], [92, 1070], [0, 1070]]),
      // The awning, the people, the board and the stoop rails.
      poly([[94, 1075], [160, 1090], [310, 1245], [305, 1255], [96, 1222]]),
      poly([[85, 1240], [180, 1240], [185, 1390], [75, 1390]]),
      poly([[195, 1265], [355, 1265], [360, 1420], [412, 1500], [0, 1500], [0, 1400], [185, 1385]]),
    ],
    levels: [4, 255],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, sash, add } = h;
const W = 10.4;
const TOP = 16.4;

const blind = (i: number): [number, number, number] =>
  [[0.45, 150, 45], [0.3, 120, 38], [0.55, 135, 50], [0.2, 110, 35], [0.4, 165, 55], [0.35, 100, 40], [0.5, 125, 42]][i % 7] as [number, number, number];
let n = 0;
const glaze = (x: Spot, y: Spot) => {
  const [shade, grey, glass] = blind((n += 3));
  sash(x, y, -0.2, { shade, blind: grey, glass, wood: 75 });
};

// The three floors of square windows; the courses fall a little to the right, as photographed.
const ROWS: { xs: Spot[]; foot: number[]; top: number[] }[] = [
  { xs: [[0.45, 1.15], [2.1, 2.8], [3.95, 4.55], [5.2, 5.8], [6.9, 7.45], [8.3, 8.9]], foot: [4.95, 4.88, 4.75, 4.68, 4.6, 4.55], top: [6.75, 6.65, 6.55, 6.45, 6.32, 6.22] },
  { xs: [[0.55, 1.3], [2.15, 2.95], [4.0, 4.65], [5.25, 5.9], [6.95, 7.55], [8.35, 8.95]], foot: [8.15, 8.0, 7.87, 7.75, 7.6, 7.48], top: [9.9, 9.75, 9.6, 9.45, 9.3, 9.15] },
  { xs: [[0.65, 1.4], [2.3, 3.0], [4.1, 4.85], [5.25, 5.95], [7.0, 7.6], [8.4, 9.0]], foot: [11.3, 11.15, 10.98, 10.82, 10.65, 10.5], top: [13.0, 12.85, 12.65, 12.5, 12.33, 12.15] },
];
for (const r of ROWS)
  r.xs.forEach(([a, b], i) => {
    const hole = block([a, b], [r.foot[i], r.top[i]]);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    glaze([a, b], [r.foot[i], r.top[i]]);
    box([a - 0.08, b + 0.08], [r.foot[i] - 0.14, r.foot[i]], [0, 0.11]);
    box([a - 0.08, b + 0.08], [r.top[i], r.top[i] + 0.18], [0, 0.09]);
  });

// The arched windows of the top floor.
[1.28, 2.9, 4.56, 5.98, 7.5, 9.0].forEach((x, i) => {
  const foot = 14.85 - i * 0.2;
  const top = 16.1 - i * 0.2;
  const [a, b] = [x - 0.4, x + 0.4];
  const hole = arched(a, b, foot, top - 0.4, top);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  glaze([a, b], [foot, top]);
  band([a - 0.2, b + 0.2], top - 0.4, top + 0.2, 0.2, [0, 0.11]);
});

// A sloping moulding between two points.
const sloped = (x0: number, y0: number, x1: number, y1: number, t: number, z: number) =>
  slab([[x0, y0], [x1, y1], [x1, y1 + t], [x0, y0 + t]], [0, z]);
// The cornice under the top floor and the pediment of the middle bay.
sloped(0, 14.0, W, 12.85, 0.22, 0.14);
sloped(0, 14.35, W, 13.2, 0.2, 0.34);
slab([[3.75, 13.6], [7.25, 13.25], [5.7, 14.2]], [0, 0.22]);
sloped(3.6, 13.55, 7.4, 13.18, 0.14, 0.36);
// Sill courses and the piers of the middle bay.
sloped(0.3, 10.95, 9.7, 10.05, 0.14, 0.12);
sloped(0.3, 7.75, 9.7, 6.95, 0.14, 0.12);
for (const x of [3.55, 6.25]) box([x, x + 0.28], [x < 5 ? 4.6 : 4.4, x < 5 ? 13.4 : 13.1], [0, 0.1]);

// The shopfront, its cornice and the stoop door.
const shop = block([0.3, 5.4], [0.2, 3.6]);
openings.push(shop);
reveal(shop, [-0.3, 0]);
face(shop, -0.3);
run([[0, 3.95], [0.22, 4.02], [0.42, 4.3], [0.42, 4.45], [0, 4.5]], [0, W]);
box([0, W], [3.65, 3.95], [0, 0.14]);
for (const x of [0, 5.5, 7.0, 10.15]) box([x, x + 0.25], [0, 3.65], [0, 0.14]);
const way = block([7.5, 8.9], [1.2, 3.6]);
openings.push(way);
reveal(way, [-0.5, 0]);
face(way, -0.5);

// The awning, with sloping cloth, side cheeks and a hanging flap.
const cloth = { tint: 112, hidden: true };
const [A, B] = [0.15, 4.5];
run([[0.05, 3.75], [0.05, 3.8], [1.7, 2.55], [1.7, 2.5]], [A, B], cloth);
for (const x of [A, B - 0.03]) run([[0.05, 2.8], [0.05, 3.75], [1.7, 2.5], [1.7, 2.35]], [x, x + 0.03], cloth);
box([A, B], [2.25, 2.5], [1.68, 1.72], { tint: 125, hidden: true });

// The stoop and its iron rails.
const stone = { hidden: true, tint: 105 };
for (let i = 0; i < 6; i++) box([7.5, 8.9], [0, 1.2 - i * 0.2], [i * 0.3, (i + 1) * 0.3], stone);
const iron = { hidden: true, tint: 38 };
for (const x of [7.5, 8.86]) {
  run([[0, 2.05], [0, 2.1], [1.8, 0.9], [1.8, 0.85]], [x, x + 0.04], iron);
  for (let i = 0; i < 7; i++) box([x, x + 0.025], [Math.max(0, 1.2 - i * 0.2), 2.07 - i * 0.2], [i * 0.3, i * 0.3 + 0.025], iron);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The heavy bracketed cornice.
const C = 16.2;
box([0, W], [C, C + 0.35], [0, 0.14]);
run([[0, C + 0.65], [0.6, C + 0.7], [0.65, C + 0.85], [0.8, C + 1.0], [0.8, C + 1.1], [0, C + 1.15]], [0, W]);
box([0, W], [C + 0.35, C + 0.68], [0, 0.18]);
for (let i = 0; i < 13; i++) {
  const x = 0.15 + (i * (W - 0.3)) / 12;
  run([[0.05, C + 0.05], [0.2, C + 0.1], [0.3, C + 0.4], [0.6, C + 0.52], [0.62, C + 0.7], [0.05, C + 0.7]], [x - 0.11, x + 0.11]);
}
void add;
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
