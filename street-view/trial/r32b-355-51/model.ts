/** 355-51: dark brick, three bays over a raised basement, stoop on the left, bracketed cornice. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, course } from '../row.ts';

const W = 5.8;
const TOP = 11.8;

const seen = (px: number, py: number): [number, number] => [249 + px / 1.7442, 140 + py / 1.7442];
const area = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00355_0051',
    start: [14.9, 0.8, 22.5],
    pairs: [
      at(0, 0, 0, 309, 916),
      at(0, 11.8, 0, 321, 266),
      at(5.8, 11.8, 0, 617, 210),
      at(5.8, 0, 0, 609, 920),
    ],
    masks: [
      // sky
      area([0, 0], [520, 0], [110, 98], [0, 140]),
      // board, passer-by
      area([95, 1305], [385, 1305], [385, 1400], [95, 1400]),
      area([325, 1205], [430, 1205], [430, 1405], [325, 1405]),
      // stoop and rails
      area([0, 1190], [110, 1145], [255, 1145], [255, 1335], [0, 1345]),
    ],
    levels: [3, 204],
  },
  {
    id: 'nynyma_rec0040_1_00355_0052',
    start: [13.8, 0.6, 20.2],
    pairs: [
      at(0, 0, 0, 586.1, 920),
      at(0, 11.8, 0, 568.5, 262.4),
      at(5.8, 11.8, 0, 880, 156.3),
      at(5.8, 0, 0, 907.4, 918.9),
    ],
    masks: [
      [
        [0, 0],
        [1000, 0],
        [1000, 20],
        [870, 60],
        [560, 195],
        [0, 300],
      ],
      [
        [525, 850],
        [590, 800],
        [668, 800],
        [668, 925],
        [525, 925],
      ],
    ],
    levels: [0, 194],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill, slab } = h;

const BAYS = [1.08, 3.05, 4.77];
for (const c of BAYS) {
  window(c, 0.47, 0.08, [9.0, 10.48, 10.95], -0.18, 110);
  window(c === 1.08 ? 1.03 : c === 3.05 ? 3.04 : c, 0.43, 0.08, [5.68, 7.7, 7.7], -0.18, 110);
}
for (const c of [2.9, 4.78]) window(c, 0.45, 0.08, [2.05, 4.25, 4.25], -0.18, 90);
sill(0.05, W - 0.05, 8.93);
for (const c of [1.03, 3.04, 4.77]) sill(c - 0.52, c + 0.52, 5.65);
sill(2.05, 5.65, 1.98);
course(h, [0, W], 5.3, 0.16);

// Door, set deep, in its carved stone frame.
const door = block([0.4, 1.58], [1.25, 4.5]);
openings.push(door);
reveal(door, [-0.45, 0], {});
face(door, -0.45, {});
for (const x of [0.08, 1.66]) box([x, x + 0.26], [1.25, 4.6], [0, 0.14], {});
box([0.04, 1.96], [4.6, 5.0], [0, 0.14], {});
box([0.0, 2.02], [5.12, 5.3], [0, 0.34], {});
for (const x of [0.1, 0.9, 1.72]) box([x, x + 0.18], [4.72, 5.12], [0.1, 0.28], {});

// Hood over the basement front.
box([1.75, 5.65], [1.45, 1.62], [0, 0.35], {});

// Cornice on its brackets.
run(
  [
    [0, 11.8],
    [0.08, 11.85],
    [0.1, 12.05],
    [0.14, 12.1],
    [0.14, 12.85],
    [0.5, 12.9],
    [0.55, 13.15],
    [-0.3, 13.2],
  ],
  [0, W],
  { sky: 185 }
);
for (let x = 0.04; x < W - 0.1; x += 0.79) {
  slab(
    [
      [x, 12.15],
      [x + 0.17, 12.15],
      [x + 0.17, 12.9],
      [x, 12.9],
    ],
    [0.1, 0.42],
    {}
  );
}

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

const before = h.parts.length;
stoop(h, { left: 0.2, width: 1.6, landing: 1.25, steps: 6, run: 0.3, edge: 0.4 });
for (const p of h.parts.slice(before))
  p.look = { hidden: true, tint: (p.look?.tint ?? 90) < 55 ? 40 : 82, of: (p.look?.tint ?? 90) < 55 ? 'iron' : 'brownstone' };

export const build = (kit: Kit) => house(kit, h, photos);
