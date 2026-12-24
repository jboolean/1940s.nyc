/**
 * Block 141 lot 28 (no. 172): a low cast-iron front of two floors, three
 * round arches on each, with a painted sign band above either row.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  129 + px / 2.1442,
  241 + py / 2.1442,
];
const outline = (...points: Spot[]) => points.map(([x, y]) => seen(x, y));

const W = 7.6;
const TOP = 9.9;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00141_0028',
    start: [2.8, -0.5, 27.5],
    pairs: [
      at(0, 0, 0, 192, 816),
      at(0, 9.9, 0, 189, 311),
      at(7.6, 9.9, 0, 569, 319),
      at(7.6, 0, 0, 582, 808),
    ],
    masks: [
      // The sky.
      outline([-60, -60], [1160, -60], [1160, 178], [943, 175], [530, 168], [130, 157], [-60, 154]),
      // The tree: its left limb and the trunk.
      outline(
        [690, 150], [745, 212], [780, 285], [830, 355], [902, 440], [915, 600],
        [938, 700], [952, 880], [970, 1100], [985, 1404], [1055, 1404],
        [1030, 1100], [1010, 850], [985, 700], [960, 480], [1070, 150],
        [1010, 150], [945, 340], [925, 390], [890, 362], [830, 290],
        [790, 220], [765, 165]
      ),
      // Its low branches.
      outline([585, 300], [700, 340], [795, 422], [906, 485], [906, 504], [790, 452], [690, 368], [585, 316]),
      outline([635, 490], [790, 445], [790, 456], [638, 502]),
      // The car and the board.
      outline(
        [590, 1290], [612, 1080], [660, 1068], [812, 1068], [828, 1145],
        [862, 1145], [862, 1200], [908, 1215], [905, 1350], [630, 1362]
      ),
      outline([514, 1144], [862, 1144], [862, 1220], [514, 1220]),
      // The truck.
      outline(
        [-60, 862], [312, 846], [352, 880], [408, 908], [424, 1000],
        [432, 1180], [390, 1345], [-60, 1404]
      ),
    ],
    levels: [9, 205],
  },
];

const h = maker();
const { openings, box, reveal, face, run, window, band } = h;

// The upper floor: three arched windows under fanlights.
const UPPER: { x: Spot; bars: number[] }[] = [
  { x: [0.53, 2.46], bars: [1.15, 1.85] },
  { x: [2.92, 4.81], bars: [3.56, 4.18] },
  { x: [5.27, 7.12], bars: [5.9, 6.5] },
];
const SPRING = 7.7;
for (const { x, bars } of UPPER) {
  const [a, b] = x;
  const c = (a + b) / 2;
  window(c, (b - a) / 2, 0.06, [5.6, SPRING, 8.55], -0.3, 60);
  box([a, b], [7.46, 7.6], [-0.3, -0.16]);
  box([a, b], [6.49, 6.54], [-0.3, -0.24]);
  for (const bar of bars)
    box([bar - 0.02, bar + 0.02], [5.65, 7.46], [-0.3, -0.25]);
  band(x, SPRING, 8.55, 0.1, [0, 0.07], {});
  band([a - 0.1, b + 0.1], SPRING, 8.65, 0.12, [0, 0.15], {});
  // The sill and the framed panel with its boss below.
  box([a, b], [5.46, 5.6], [-0.05, 0.12]);
  box([a + 0.05, b - 0.05], [5.4, 5.44], [0, 0.06]);
  box([a + 0.05, b - 0.05], [5.17, 5.21], [0, 0.06]);
  box([a + 0.08, c - 0.16], [5.25, 5.35], [0, 0.05]);
  box([c + 0.16, b - 0.08], [5.25, 5.35], [0, 0.05]);
  box([c - 0.08, c + 0.08], [5.22, 5.38], [0, 0.07]);
}
// The piers between them, each with a cap, a foot and a pedestal.
for (const [a, b] of [
  [0.1, 0.5],
  [2.48, 2.9],
  [4.83, 5.25],
  [7.14, 7.55],
]) {
  box([a + 0.04, b - 0.04], [5.6, SPRING], [0, 0.07]);
  box([a, b], [7.7, 7.8], [0, 0.16]);
  box([a + 0.02, b - 0.02], [7.45, 7.51], [0, 0.1]);
  box([a, b], [5.55, 5.7], [0, 0.13]);
  box([a - 0.03, b + 0.03], [5.45, 5.55], [0, 0.18]);
  box([a, b], [5.15, 5.45], [0, 0.12]);
  box([a + 0.09, b - 0.09], [5.25, 5.36], [0.12, 0.15]);
}

// The ground floor. The first arch is behind a truck.
const HEAD = 4.05;
const RISE = 3.14;
const FLOOR = 0.08;
const LOWER: Spot[] = [
  [0.66, 2.56],
  [3.02, 4.87],
  [5.35, 7.19],
];
const PLAIN = { hidden: true, tint: 55 };
for (const [i, [a, b]] of LOWER.entries()) {
  const way = arched(a, b, FLOOR, RISE, HEAD);
  openings.push(way);
  reveal(way, [-0.3, 0], i === 0 ? { tint: 55 } : {});
  face(arched(a, b, 2.5, RISE, HEAD), -0.3, {});
  band([a, b], RISE, HEAD, 0.1, [0, 0.07], {});
  band([a - 0.1, b + 0.1], RISE, HEAD + 0.1, 0.12, [0, 0.15], {});
  // The board over the door.
  box([a, b], [2.15, 2.52], [-0.3, -0.12], i === 0 ? PLAIN : {});
}
for (const x of [3.38, 3.9, 4.41, 5.69, 6.22, 6.73]) {
  const middle = x < 5 ? 3.945 : 6.27;
  const top = Math.abs(x - middle) < 0.2 ? 4 : 3.82;
  box([x - 0.04, x + 0.04], [2.52, top], [-0.3, -0.22]);
}
// The middle way stands open.
const open = block([3.02, 4.87], [FLOOR, 2.15]);
reveal(open, [-0.75, -0.3], { hidden: true, tint: 34 });
box([3.02, 4.87], [FLOOR, 2.15], [-0.8, -0.75], { hidden: true, tint: 24 });
// A shop window and a door beside it; the first arch wears those of the third.
for (const dx of [0, -4.66]) {
  const look = dx ? { borrow: [-dx, 0] as Spot } : {};
  const a = 5.35 + dx;
  const b = 7.19 + dx;
  face(block([a, b + 0.06], [FLOOR, 2.15]), -0.3, look);
  box([a - 0.03, a + 0.05], [FLOOR, 2.15], [-0.3, -0.2], look);
  box([6.12 + dx, 6.34 + dx], [FLOOR, 2.15], [-0.3, -0.18], look);
  box([b - 0.08, b + 0.03], [FLOOR, 2.15], [-0.3, -0.2], look);
  box([a - 0.03, 6.12 + dx], [FLOOR, 0.75], [-0.3, -0.2], PLAIN);
  box([6.34 + dx, b - 0.08], [0.68, 0.8], [-0.3, -0.24], look);
}
// The piers with their leafy capitals.
for (const [a, b, dx] of [
  [0.18, 0.62, 7],
  [2.58, 3, 4.6],
  [4.89, 5.33, 0],
  [7.2, 7.58, 0],
]) {
  const look = dx ? { borrow: [dx, 0] as Spot } : {};
  const cap = a < 1 ? look : {};
  box([a + 0.04, b - 0.04], [0.5, 2.84], [0, 0.1], look);
  box([a, b], [FLOOR, 0.5], [0, 0.16], look);
  box([a + 0.02, b - 0.02], [0.5, 0.6], [0, 0.13], look);
  box([a, b], [2.8, 2.86], [0, 0.14], cap);
  box([a + 0.01, b - 0.01], [2.86, 3.06], [0, 0.17], cap);
  box([a - 0.05, b + 0.05], [3.06, 3.15], [0, 0.22], cap);
}
// The upright sign on the third pier.
box([4.95, 5.31], [1.49, 2.68], [0.1, 0.16]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The sign over the ground floor and the cornice above it.
box([0.08, W], [4.38, 4.93], [0, 0.22]);
box([0.05, W], [4.34, 4.39], [0, 0.26]);
run(
  [
    [0, 4.9],
    [0.24, 4.91],
    [0.28, 5],
    [0.38, 5.04],
    [0.4, 5.12],
    [0, 5.17],
  ],
  [0, W]
);
// The moulding and the sign along the top.
run(
  [
    [0, 8.98],
    [0.08, 9],
    [0.12, 9.07],
    [0.22, 9.1],
    [0.22, 9.15],
    [0, 9.17],
  ],
  [0, W]
);
box([0, W], [9.14, TOP], [0, 0.12]);

// The low platform along the front.
box([0, W], [-0.4, FLOOR], [0, 0.9], { hidden: true, tint: 95 });
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
