/** Block 821 lot 34: painted brick house, raised shopfront over a basement entry, stoop at left. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [156 + px / 1.6630, 370 + py / 1.6630];
const W = 7.6;
const TOP = 13.5;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00821_0034',
    start: [4.5, 1.4, 22],
    pairs: [
      at(0, 0, 0, 216, 1192),
      at(0, 13.5, 0, 255, 440),
      at(7.6, 13.5, 0, 649, 440),
      at(7.6, 0, 0, 684, 1192),
    ],
    masks: [
      // Left truck.
      [seen(-20, 975), seen(108, 978), seen(126, 1040), seen(108, 1330), seen(60, 1440), seen(-20, 1440)],
      // Right truck.
      [seen(797, 1105), seen(800, 990), seen(830, 952), seen(990, 948), seen(990, 1440), seen(800, 1440)],
      // Front truck and its load.
      [seen(432, 1390), seen(442, 1262), seen(480, 1245), seen(655, 1240), seen(685, 1175), seen(690, 1110), seen(805, 1105), seen(830, 1390)],
      // Board and pointer.
      [seen(245, 1376), seen(498, 1362), seen(522, 1305), seen(548, 1360), seen(788, 1354), seen(798, 1500), seen(245, 1500)],
      // The stoop and its rail.
      [seen(88, 1400), seen(105, 1182), seen(250, 1180), seen(262, 1108), seen(282, 1102), seen(286, 1400)],
    ],
    levels: [9, 198],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_00821_0034a',
    start: [14.6, 2.5, 21.7],
    pairs: [
      at(0, 0, 0, 369.5, 1057.7),
      at(0, 13.5, 0, 367.8, 438.3),
      at(7.6, 13.5, 0, 699, 355),
      at(7.6, 0, 0, 727.1, 1074.1),
    ],
    masks: [
      // Cars, man and board.
      [[590, 935], [770, 915], [770, 1000], [590, 1000]],
      [[0, 975], [1000, 965], [1000, 1500], [0, 1500]],
      // The white card and the hanging signs.
      [[443, 905], [477, 905], [477, 958], [443, 958]],
      [[668, 805], [712, 805], [712, 900], [668, 900]],
    ],
    levels: [77, 241],
  },
];

const h = maker();
const { openings, box, reveal, face, run, window, band, sill } = h;

const ACROSS: Spot[] = [
  [0.82, 1.87],
  [3.08, 4.13],
  [5.45, 6.52],
];
for (const [a, b] of ACROSS) {
  // Top floor, arched, under curved hoods.
  window((a + b) / 2, (b - a) / 2, 0.07, [10.0, 11.56, 11.76], -0.18);
  sill(a - 0.12, b + 0.12, 10.0);
  band([a - 0.14, b + 0.14], 11.66, 11.87, 0.16, [0, 0.13]);
  for (const x of [a - 0.14, b - 0.02])
    box([x, x + 0.16], [11.62, 11.74], [0, 0.13]);
  // Middle floor, flat lintels.
  const w = block([a, b], [6.55, 8.54]);
  openings.push(w);
  reveal(w, [-0.18, 0]);
  face(w, -0.18);
  box([a - 0.05, b + 0.05], [7.5, 7.57], [-0.18, -0.13]);
  sill(a - 0.12, b + 0.12, 6.55);
  box([a - 0.13, b + 0.13], [8.56, 8.8], [0, 0.08]);
  box([a - 0.18, b + 0.18], [8.8, 8.93], [0, 0.17]);
}

// The plain cornice.
run([[0, 12.45], [0.08, 12.48], [0.1, 12.6], [0, 12.62]], [0, W]);
box([0, W], [12.6, 13.18], [0, 0.07]);
run([[0, 13.15], [0.4, 13.2], [0.45, 13.38], [0.5, 13.5], [0, 13.54]], [0, W]);

// The downpipe at the right.
box([7.38, 7.48], [6.45, 12.3], [0.02, 0.12]);

// The shopfront cornice.
box([0, W], [5.56, 6.1], [0, 0.1]);
run([[0, 6.08], [0.25, 6.12], [0.34, 6.36], [0.36, 6.45], [0, 6.48]], [0, W]);
box([0, W], [5.56, 5.66], [0.1, 0.15]);

const dark = { hidden: true, tint: 30 };
// The door at the head of the stoop.
const door = block([0.03, 1.5], [1.75, 5.54]);
openings.push(door);
reveal(door, [-0.9, 0]);
face(door, -0.9);

// The shop window.
const shop = block([1.78, 7.42], [2.08, 5.54]);
openings.push(shop);
reveal(shop, [-0.18, 0]);
face(shop, -0.18);
box([1.78, 7.42], [4.66, 4.73], [-0.18, -0.1]);
for (const x of [3.06, 6.22]) box([x - 0.035, x + 0.035], [2.08, 5.54], [-0.18, -0.09]);
box([1.72, 7.48], [1.96, 2.08], [0, 0.13]);
box([1.5, 1.76], [1.75, 5.56], [0, 0.1]);
box([7.42, W], [0, 5.56], [0, 0.1]);
// The panelled front under it.
box([1.76, 7.42], [1.12, 1.22], [0, 0.09]);
box([3.2, 3.36], [0, 1.96], [0, 0.07]);

// The basement entry.
const low = block([1.8, 3.18], [0.01, 1.1]);
openings.push(low);
reveal(low, [-0.8, 0], dark);
face(low, -0.8, dark);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The stoop: eight steps, hidden under plain grey.
const stone = { hidden: true, tint: 75 };
const iron = { hidden: true, tint: 55 };
const N = 8;
const RISE = 1.75 / N;
const RUN = 0.28;
const EDGE = 0.25;
for (let i = 0; i < N; i++) {
  const y = 1.75 - i * RISE;
  const z = EDGE + i * RUN;
  box([0.02, 1.55], [0, y - 0.05], [i ? z - RUN : 0, z], stone);
  box([0.02, 1.58], [y - 0.05, y], [i ? z - RUN : 0, z + 0.03], { hidden: true, tint: 105 });
}
const END = EDGE + (N - 1) * RUN;
for (const x of [0.06, 1.5]) {
  run([[0, 2.67], [EDGE, 2.67], [END, 1.14], [END, 1.2], [EDGE, 2.73], [0, 2.73]], [x, x + 0.05], iron);
  box([x - 0.01, x + 0.07], [0, 1.25], [END - 0.08, END], iron);
  for (let i = 0; i < N - 1; i++) {
    const z = EDGE + i * RUN - 0.12;
    const y = 1.75 - i * RISE;
    box([x + 0.01, x + 0.04], [y, y + 0.92], [z, z + 0.03], iron);
  }
}
// The rail beside the basement steps.
box([3.25, 3.29], [0, 0.95], [1.0, 1.04], iron);
box([3.25, 3.29], [0.91, 0.95], [0, 1.04], iron);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
