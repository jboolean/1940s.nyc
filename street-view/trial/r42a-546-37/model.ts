/** 705: low old brick house, dormers, two shops with signs. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 8.5;
const TOP = 6.7;
const seen = (px: number, py: number): [number, number] => [217 + px / 3.3632, 604 + py / 3.3632];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00546_0037',
    start: [37.3, 1, 14],
    pairs: [
      at(0, 0, 0, 277, 957),
      at(0, 6.7, 0, 287, 715),
      at(8.5, 6.7, 0, 424, 674),
      at(8.5, 0, 0, 409, 970),
    ],
    masks: [
      // cars, cone and board
      mask([0, 1172], [80, 1178], [130, 1206], [312, 1212], [400, 1098], [410, 1098], [470, 1188], [600, 1192], [665, 1225], [900, 1228], [900, 1500], [0, 1500]),
      // barber pole
      mask([240, 1108], [288, 1108], [292, 1215], [238, 1215]),
      // the neighbour's stone front
      mask([612, 1040], [606, 1240], [760, 1240], [760, 60], [650, 100], [640, 160], [674, 190], [660, 625], [626, 640], [626, 800]),
    ],
    levels: [76, 171],
  },
];

const h = maker();
const { openings, box, slab, run, face, reveal, sash } = h;

// Upstairs: dark sashes with something white in the lower half.
for (const [a, b, y0, y1, white] of [
  [0.13, 1.65, 3.36, 5.6, 4.1],
  [3.06, 4.52, 3.34, 5.55, 4.08],
  [6.0, 7.25, 3.32, 5.5, 4.05],
] as const) {
  const o = block([a, b], [y0, y1]);
  openings.push(o);
  reveal(o, [-0.2, 0], {});
  sash([a, b], [y0, y1], -0.2, { glass: 48, wood: 62, clear: true });
  box([a + 0.08, b - 0.08], [y0 + 0.07, white], [-0.2, -0.19], { hidden: true, tint: 205, of: 'glass' });
  if (a === 3.06)
    box([a + 0.08, b - 0.08], [4.4, 4.55], [-0.2, -0.19], { hidden: true, tint: 180, of: 'glass' });
}
face(block([0, W], [0, TOP]), 0, {}, openings);

// The left shop's front with its sign, the board of the barber, the right shop's sign.
box([0, 3.72], [1.87, 3.15], [0, 0.55], {});
box([0.9, 3.1], [1.3, 1.93], [0.5, 0.55], {});
box([3.75, 7.95], [1.75, 2.58], [0, 0.3], {});

// Cornice with its gutter.
run([[0, 6.35], [0.1, 6.4], [0.15, 6.7], [0.5, 6.82], [0.5, 7.0], [0, 7.05]], [0, W], {});

// Pitched roof, two dormers.
const roof: Spot[] = [[0, 7.0], [-3.4, 9.3], [-6.8, 7.0]];
run(roof, [0, W], { hidden: true, tint: 72, of: 'planks' });
const dormer = (a: number, b: number) => {
  const mid = (a + b) / 2;
  const [base, eave, peak, front] = [7.0, 8.35, 8.85, -0.35];
  box([a, b], [base, eave], [front - 0.06, front], {});
  slab([[a, eave], [b, eave], [mid, peak]], [front - 0.06, front], {});
  box([a, b], [base, eave], [-2.6, front - 0.06], { hidden: true, tint: 92, of: 'planks' });
  slab([[a, eave], [b, eave], [mid, peak]], [-2.6, front - 0.06], { hidden: true, tint: 92, of: 'wood' });
  slab(
    [[a - 0.15, eave - 0.05], [mid, peak + 0.14], [b + 0.15, eave - 0.05], [b + 0.15, eave - 0.15], [mid, peak + 0.02], [a - 0.15, eave - 0.15]],
    [-2.7, front + 0.2],
    { hidden: true, tint: 105, of: 'wood' }
  );
};
dormer(1.0, 2.3);
dormer(4.75, 6.1);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
