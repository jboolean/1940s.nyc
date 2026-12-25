/** 402: light brick tenement over shopfronts, with its painted left wall. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.1803, 70 + py / 1.1803];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00734_0038',
    start: [-12.1, 0.9, 21.2],
    pairs: [at(0, 0, 0, 498, 1220), at(0, 19, 0, 499, 140), at(7.6, 19, 0, 818, 257), at(7.6, 0, 0, 872, 1215)],
    masks: [
      // The sky.
      poly([[-10, -10], [1110, -10], [1110, 370], [992, 370], [992, 192], [622, 2], [588, 25], [515, 78], [454, 130], [449, 195], [305, 335], [210, 418], [150, 495], [140, 700], [-10, 700]]),
      // The one-storey neighbour and the cars before it.
      poly([[-10, 972], [605, 1020], [605, 1250], [592, 1360], [590, 1460], [-10, 1460]]),
      // Stoop, fence, board and the right car.
      poly([[793, 1225], [890, 1222], [975, 1260], [975, 1360], [800, 1365]]),
      poly([[652, 1265], [800, 1270], [800, 1368], [652, 1368]]),
      poly([[682, 1355], [1000, 1360], [1000, 1455], [682, 1455]]),
      poly([[955, 1222], [1110, 1215], [1110, 1420], [955, 1400]]),
    ],
    levels: [2, 207],
  },
];

const h = maker();
const { openings, box, run, slab, face } = h;
const W = 7.6;
const TOP = 19;
const D = 23.2;

face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice.
run([[0, 19.05], [0.5, 19.08], [0.55, 19.25], [0.7, 19.4], [0.7, 19.62], [0, 19.68]], [-0.05, W + 0.05]);
box([0, W], [18.9, 19.05], [0, 0.2]);
box([0, W], [18.2, 18.9], [0, 0.07]);
box([0, W], [17.95, 18.12], [0, 0.14]);
for (const x of [0.22, 1.9, 3.77, 5.6, 7.35])
  run([[0.05, 17.85], [0.17, 17.9], [0.2, 18.3], [0.28, 18.6], [0.52, 18.8], [0.55, 19.08], [0.05, 19.08]], [x - 0.14, x + 0.14]);
for (let x = 0.65; x < W - 0.3; x += 0.42) box([x, x + 0.16], [18.86, 19.07], [0.05, 0.46]);

// The cornice over the shopfronts.
run([[0, 4.2], [0.15, 4.25], [0.18, 4.6], [0.4, 4.75], [0.4, 4.85], [0, 5.1]], [0, W]);

// The two hanging signs, framed boards on iron arms.
const iron = { hidden: true, tint: 55, of: 'iron' as const };
for (const [a, b, c, d] of [[0.28, 1.22, 4.62, 5.3], [5.98, 7.42, 4.1, 5.22]]) {
  box([a, b], [c, d], [0.87, 0.93]);
  for (const y of [c - 0.03, d]) box([a - 0.03, b + 0.03], [y, y + 0.03], [0.85, 0.95], iron);
  for (const x of [a - 0.03, b]) box([x, x + 0.03], [c, d], [0.85, 0.95], iron);
  box([(a + b) / 2 - 0.02, (a + b) / 2 + 0.02], [d + 0.1, d + 0.14], [0, 0.93], iron);
  box([(a + b) / 2 - 0.015, (a + b) / 2 + 0.015], [d, d + 0.12], [0.88, 0.91], iron);
}

// The stoop and its iron rails.
const stone = { hidden: true, tint: 85, of: 'brownstone' as const };
const rail = { hidden: true, tint: 45, of: 'iron' as const };
const [A, B] = [3.4, 5.0] as Spot;
box([A, B], [0, 1.2], [0, 0.4], stone);
for (let i = 1; i < 7; i++) box([A, B], [0, 1.2 - i * 0.17], [0.4 + (i - 1) * 0.22, 0.4 + i * 0.22], stone);
for (const x of [A + 0.04, B - 0.04]) {
  run([[0.35, 2.05], [0.4, 2.12], [1.65, 1.12], [1.65, 1.04]], [x - 0.03, x + 0.03], rail);
  box([x - 0.025, x + 0.025], [2.05, 2.12], [0, 0.4], rail);
  for (let z = 0.1; z < 1.6; z += 0.17) {
    const top = z < 0.4 ? 2.07 : 2.07 - (z - 0.4) * 0.8;
    box([x - 0.012, x + 0.012], [top - 0.88, top], [z, z + 0.022], rail);
  }
  box([x - 0.08, x + 0.08], [0, 1.15], [1.6, 1.76], rail);
  box([x - 0.11, x + 0.11], [1.15, 1.27], [1.57, 1.79], rail);
}
// The area fence.
for (const y of [0.12, 0.85]) box([0.1, 3.15], [y, y + 0.05], [1.62, 1.67], rail);
for (let x = 0.12; x < 3.15; x += 0.14) box([x, x + 0.028], [0, 0.95], [1.63, 1.66], rail);
for (const x of [0.1, 3.15]) box([x - 0.07, x + 0.07], [0, 1.2], [1.57, 1.72], rail);

// The left wall, with its stepped top.
corner(h, 'left', W, (wall) => {
  wall.face([[-D, 0], [0, 0], [0, 19.5], [-7, 19.5], [-7, 19.1], [-15, 18.9], [-D, 18.6]], 0, {}, [...wall.openings]);
  for (const [x, ys] of [[-14.05, [17.7, 14.6, 10.9, 6.95]], [-8.45, [17.3, 14.25, 10.6, 6.7]]] as [number, number[]][])
    for (const y of ys) wall.box([x - 0.55, x + 0.55], [y - 0.14, y], [0, 0.09]);
});
body(h, W, TOP, D, 'left');

export const build = (kit: Kit) => house(kit, h, photos);
