/** r40a-413-25: painted brick house, two dormers, two shopfronts with signs. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 7.9;
const TOP = 7.6;
const seen = (px: number, py: number): [number, number] => [202 + px / 1.6345, 509 + py / 1.6345];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00413_0025',
    start: [3.7, 1.8, 21],
    pairs: [
      at(0, 0, 0, 262, 1091),
      at(0, 7.6, 0, 282, 579),
      at(7.9, 7.6, 0, 808, 585),
      at(7.9, 0, 0, 815, 1100),
    ],
    masks: [
      // walkers and board
      mask([0, 690], [60, 690], [110, 990], [0, 990]),
      mask([318, 965], [745, 980], [745, 1060], [318, 1060]),
    ],
    levels: [2, 251],
  },
];

const h = maker();
const { openings, box, slab, run, face, reveal } = h;

// Upstairs glass set back: the triple window and the two narrow ones.
for (const [a, b, y0, y1] of [
  [0.7, 3.45, 3.95, 5.7],
  [4.6, 5.55, 3.85, 5.65],
  [6.45, 7.4, 3.85, 5.65],
] as const) {
  const o = block([a, b], [y0, y1]);
  reveal(o, [-0.15, 0], {});
  face(o, -0.15, {});
  openings.push(o);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// Lintels and sills.
box([0.45, 3.55], [5.73, 5.98], [0, 0.07], {});
box([0.55, 3.6], [3.8, 3.95], [0, 0.1], {});
for (const x of [4.5, 6.35]) box([x, x + 1.15], [5.7, 5.92], [0, 0.07], {});

// Shop signs, standing out from the wall.
box([0.05, 3.9], [2.8, 3.8], [0, 0.12], {});
box([4.0, 7.88], [3.2, 4.17], [0, 0.12], {});

// Awnings with their valances.
for (const [a, b, y] of [[0.3, 3.65, 2.9], [4.4, 7.55, 3.27]] as const) {
  run([[0, y], [0.45, y - 0.2], [0.45, y - 0.25], [0, y - 0.05]], [a, b], {});
  box([a, b], [y - 0.45, y - 0.2], [0.43, 0.46], {});
}

// Cornice.
run([[0, 6.85], [0.1, 6.9], [0.1, 7.1], [0.25, 7.2], [0.25, 7.35], [0.4, 7.45], [0.4, 7.6], [0, 7.65]], [0, W], {});

// Pitched roof with side gables, two dormers.
const roof: Spot[] = [[0, 7.6], [-2.6, 9.65], [-2.6, 7.5], [0, 7.5]];
run(roof, [0.02, W - 0.02], {});
for (const x of [0, W - 0.02]) run(roof, [x, x + 0.02], { hidden: true, tint: 75, of: 'brick' });
const dormer = (a: number, b: number) => {
  const mid = (a + b) / 2;
  const [base, eave, peak, front] = [7.75, 9.15, 9.55, -0.35];
  box([a, b], [base, eave], [front - 0.1, front], {});
  box([a, b], [base, eave], [-2.3, front - 0.1], { hidden: true, tint: 80, of: 'planks' });
  slab([[a, eave], [b, eave], [mid, peak]], [-2.3, front], { hidden: true, tint: 85, of: 'wood' });
  slab(
    [[a - 0.15, eave], [mid, peak + 0.14], [b + 0.15, eave], [b + 0.15, eave - 0.1], [mid, peak], [a - 0.15, eave - 0.1]],
    [-2.3, front + 0.15],
    { hidden: true, tint: 75, of: 'wood' }
  );
};
dormer(1.8, 2.95);
dormer(4.95, 6.0);

// The eagle over the right sign.
slab([[5.45, 4.25], [5.9, 4.15], [5.8, 3.95], [6.05, 3.95], [6.1, 4.15], [6.5, 4.4], [6.05, 4.4], [5.85, 4.3], [5.7, 4.4]], [0.05, 0.15], {});

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
