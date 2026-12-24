/** r10a-1067-29: left half of a paired brownstone, basement and four floors, high stoop. */
import type { Kit, Photo } from '../page.ts';
import { arc, arched, block, house, maker, type Spot, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 6.3;
const TOP = 16.2;
const seen = (px: number, py: number): [number, number] => [163 + px / 1.9305, 243 + py / 1.9305];
const trace = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0030',
    start: [8.3, 1.8, 35.9],
    pairs: [
      at(0, 0, 0, 223, 932),
      at(0, 16.2, 0, 278, 313),
      at(6.3, 16.2, 0, 515, 326),
      at(6.3, 0, 0, 466, 940),
    ],
    masks: [
      trace([0, 0], [795, 0], [795, 75], [232, 26], [208, 300], [170, 650], [135, 900], [112, 1090], [60, 1200], [0, 1220]),
      trace([0, 1275], [210, 1280], [300, 1288], [420, 1297], [530, 1320], [570, 1500], [0, 1500]),
      trace([55, 1262], [130, 1245], [210, 1240], [240, 1215], [320, 1210], [385, 1228], [412, 1262], [480, 1280], [540, 1300], [545, 1345], [55, 1320]),
      trace([585, 1375], [795, 1375], [795, 1500], [585, 1500]),
      trace([660, 1283], [795, 1283], [795, 1390], [650, 1390]),
      trace([592, 1228], [620, 1215], [636, 1235], [630, 1362], [585, 1362]),
    ],
    levels: [40, 217],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

// Upper floors: window, stone surround, hood and sill.
for (const [centres, foot, head] of [
  [[1.16, 3.18, 5.18], 14.05, 15.6],
  [[1.14, 3.17, 5.18], 11.05, 12.75],
  [[1.12, 3.16, 5.19], 7.55, 9.75],
] as const) {
  for (const c of centres) {
    window(c, 0.45, 0.09, [foot, head, head], -0.2, 110);
    for (const s of [-1, 1])
      box([c + s * 0.53 - 0.08, c + s * 0.53 + 0.08], [foot, head + 0.15], [0, 0.07], { tint: 80 });
    box([c - 0.61, c + 0.61], [head, head + 0.22], [0, 0.07], { tint: 82 });
    sill(c - 0.69, c + 0.69, foot - 0.03);
    run(
      [[0, head + 0.2], [0.08, head + 0.22], [0.1, head + 0.3], [0.18, head + 0.34], [0.18, head + 0.43], [0, head + 0.46]],
      [c - 0.73, c + 0.73],
      { tint: 70 }
    );
  }
}

// Parlour windows.
for (const c of [3.18, 5.21]) {
  window(c, 0.46, 0.09, [3.8, 6.35, 6.35], -0.2, 100);
  for (const s of [-1, 1])
    box([c + s * 0.54 - 0.08, c + s * 0.54 + 0.08], [3.85, 6.5], [0, 0.07], { tint: 80 });
  box([c - 0.62, c + 0.62], [6.35, 6.6], [0, 0.07], { tint: 82 });
  run(
    [[0, 6.58], [0.08, 6.6], [0.1, 6.68], [0.18, 6.72], [0.18, 6.82], [0, 6.85]],
    [c - 0.75, c + 0.75],
    { tint: 70 }
  );
}

// Arched front door, pilasters, brackets and segmental hood.
const door = arched(0.43, 1.77, 3.18, 5.7, 6.37);
openings.push(door);
reveal(door, [-0.35, 0], { tint: 60 });
face(door, -0.35, {});
box([1.085, 1.115], [3.18, 5.7], [-0.35, -0.31], { tint: 40 });
band([0.43, 1.77], 5.7, 6.37, 0.14, [0, 0.12], {});
for (const x of [0.17, 2.03]) {
  box([x - 0.17, x + 0.17], [3.18, 6.55], [0, 0.16], {});
  box([x - 0.13, x + 0.13], [5.85, 6.65], [0.16, 0.28], {});
  box([x - 0.2, x + 0.2], [3.18, 3.7], [0.16, 0.22], {});
}
box([0, 2.22], [6.55, 6.85], [0, 0.14], {});
run(
  [[0, 6.8], [0.25, 6.85], [0.35, 6.95], [0.35, 7.02], [0, 7.05]],
  [0, 2.3],
  {}
);
slab([[0, 7.0], ...arc(0, 2.3, 7.02, 7.45), [2.3, 7.0]], [0, 0.12], {});
band([0, 2.3], 7.02, 7.45, 0.13, [0, 0.33], {});

// Basement: shop door and window.
for (const [x0, x1, foot] of [
  [2.8, 3.78, 0.1],
  [4.75, 5.72, 0.75],
] as const) {
  const hole = arched(x0, x1, foot, 2.45, 2.65);
  openings.push(hole);
  reveal(hole, [-0.2, 0], { tint: 55 });
  face(hole, -0.2, {});
  band([x0, x1], 2.45, 2.65, 0.14, [0, 0.1], {});
}

// The shop sign.
box([2.2, 6.25], [2.9, 3.82], [0.05, 0.22], {});
// Signboard on the basement wall.
box([3.9, 4.65], [0.6, 2.6], [0, 0.05], {});

face(block([0, W], [0, TOP]), 0, {}, openings);
// The foot of the shop door is behind the parked car.
box([2.8, 3.78], [0.1, 1.45], [-0.2, -0.18], { hidden: true, tint: 45 });

// Cornice above the wall: frieze, panels, brackets, crown.
box([0, W], [16.15, 17.0], [-0.1, 0.12], {});
for (const [a, b] of [[0.45, 1.9], [2.4, 3.9], [4.4, 5.9]] as const)
  box([a, b], [16.35, 16.65], [0.12, 0.17], {});
for (const x of [0.18, 2.14, 4.16, 6.12])
  box([x - 0.11, x + 0.11], [16.15, 17.0], [0.12, 0.42], {});
for (let x = 0.55; x < 6; x += 0.45)
  box([x - 0.07, x + 0.07], [16.8, 16.98], [0.12, 0.38], {});
run(
  [[0, 16.98], [0.45, 17.0], [0.5, 17.1], [0.6, 17.17], [0.6, 17.3], [0, 17.33]],
  [0, W],
  {}
);

body(h, W, TOP);
stoop(h, { left: 0.1, width: 1.95, landing: 3.18, steps: 16, run: 0.26, sides: 'parapet' });

export const build = (kit: Kit) => house(kit, h, photos);
