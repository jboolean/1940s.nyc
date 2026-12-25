/** Block 1009 lot 13: a painted brick garage with a hanging Packard sign and an awning. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [255 + px / 1.8450, 284 + py / 1.8450];
const W = 7.6;
const TOP = 11.8;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01009_0013',
    start: [-13.5, 1.7, 19.3],
    pairs: [
      at(0, 0, 0, 315, 1017),
      at(0, 11.8, 0, 333, 354),
      at(7.6, 11.8, 0, 617, 454),
      at(7.6, 0, 0, 619, 1001),
    ],
    masks: [
      // The awning.
      [seen(150, 1092), seen(170, 1012), seen(266, 1012), seen(296, 1094)],
      // The rod of the sign.
      [seen(412, 858), seen(580, 838), seen(580, 878), seen(560, 878), seen(560, 858), seen(430, 872), seen(414, 874)],
      // The pointer of the board.
      [seen(408, 1375), seen(430, 1326), seen(458, 1375)],
    ],
    levels: [7, 213],
  },
];

const h = maker();
const { openings, box, reveal, face, run } = h;

const hole = (x: [number, number], y: [number, number], z: number) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
};
hole([0.56, 1.41], [8.92, 10.57], -0.18);
hole([2.9, 4.7], [8.91, 10.55], -0.18);
hole([6.21, 7.06], [8.89, 10.54], -0.18);
// The hanging sign covers parts of the wall and of the third window: they wear clean like parts.
const patch = (x: [number, number], y: [number, number], borrow: [number, number], z = 0) => {
  const o = block(x, y);
  openings.push(o);
  if (z) reveal(o, [z, 0]);
  face(o, z, { borrow });
};
patch([4.35, 5.24], [4.52, 6.5], [-1.94, 0], -0.18);
patch([4.25, 5.35], [4.2, 4.52], [-1.94, 0]);
patch([4.9, 6.2], [3.42, 4.2], [-4.6, 0]);
patch([4.9, 6.2], [2.85, 3.42], [-4.6, 0.55]);
patch([5.45, 6.05], [4.2, 5.4], [0, 2.8]);
box([4.05, 4.8], [2.8, 3.14], [0, 0.012], { hidden: true, tint: 60 });
// The part of the left door that its jamb hides.
box([0.6, 0.93], [0.05, 2.42], [-0.42, -0.41], { hidden: true, tint: 200 });
for (const [a, b] of [[0.45, 1.36], [2.4, 3.31], [6.27, 7.15]])
  hole([a, b], [4.52, 6.5], -0.18);
// The doors and the vehicle entrance.
hole([0.6, 1.63], [0.05, 2.42], -0.42);
hole([2.4, 4.83], [0, 2.42], -0.4);
hole([5.67, 6.96], [0.08, 2.79], -0.23);

face(block([0, W], [0, TOP]), 0, {}, openings);
run([[0, 11.62], [0.08, 11.68], [0.12, 11.8], [0.12, 11.88], [-0.25, 11.88], [-0.25, 11.62]], [0, W]);

// The awning.
run([[0, 2.4], [0.6, 2.38], [0.6, 2.42], [0.03, 3.13], [0, 3.13]], [0.5, 1.68], { hidden: true, tint: 215 });

// The sign, square to the wall: its left side wears the photo.
const X = 3.72;
const dark = { hidden: true, tint: 45 };
box([X - 0.05, X], [3.26, 4.45], [0.53, 2.25]);
box([X, X + 0.05], [3.26, 4.45], [0.53, 2.25], dark);
box([X - 0.03, X], [2.81, 3.17], [0.53, 2.18]);
box([X, X + 0.03], [2.81, 3.17], [0.53, 2.18], { hidden: true, tint: 190 });
box([X - 0.16, X + 0.16], [4.45, 4.55], [0.42, 2.38], dark);
box([X - 0.02, X + 0.02], [4.83, 4.87], [0, 2.3], dark);
for (const z of [0.75, 2.2]) box([X - 0.012, X + 0.012], [4.55, 4.85], [z, z + 0.025], dark);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
