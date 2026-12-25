/** Block 2215 lot 510: right half of a brick pair with garages and high stoops. */
import type { Kit } from '../page.ts';
import { house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 5.7;
const line: Spot[] = [
  [0, 9.23], [0.18, 9.23], [0.19, 9.38], [0.78, 9.38], [0.79, 9.23], [0.94, 9.23], [0.95, 9.12], [1.76, 9.12],
  [1.77, 9.45], [2.82, 9.73], [3.95, 9.46], [3.96, 9.13], [4.75, 9.13], [4.76, 9.23], [4.92, 9.23],
  [4.93, 9.41], [5.56, 9.41], [5.57, 9.22], [W, 9.22],
];
const seen = (px: number, py: number): [number, number] => [402 + px / 1.8382, 196 + py / 1.8382];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0510',
    start: [7.5, 2.2, 19.9],
    pairs: [
      at(0, 0, 0, 462, 920),
      at(0, 9.2, 0, 462, 311),
      at(5.7, 9.2, 0, 849, 266),
      at(5.7, 0, 0, 850, 932),
    ],
    masks: [
      // The bushes, the lopped tree, the hedge and rough wall, the board.
      [seen(-200, 1262), seen(345, 1250), seen(345, 1375), seen(300, 1510), seen(-200, 1510)],
      [seen(552, 1098), seen(596, 1098), seen(590, 1450), seen(545, 1450)],
      [
        seen(560, 1262), seen(690, 1245), seen(700, 1100), seen(690, 1050), seen(735, 1015), seen(826, 1010),
        seen(826, 920), seen(940, 920), seen(940, 1410), seen(560, 1410),
      ],
      [seen(-10, 1320), seen(310, 1320), seen(310, 1510), seen(-10, 1510)],
      // The sky and the trees beside the house.
      [seen(832, 60), seen(940, 60), seen(940, 920), seen(925, 920), seen(925, 480), seen(832, 170)],
    ],
    levels: [0, 213],
  },
];

const h = maker();
const { box, slab, run, face } = h;
const plain = (tint: number) => ({ hidden: true, tint });

// The wall up to its stepped parapet, with a stone coping.
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, []);
for (const [i, [a, y]] of line.slice(0, -1).entries()) {
  const [b, z] = line[i + 1];
  if (b - a < 0.05) continue;
  slab([[a, 8.9], [b, 8.9], [b, z], [a, y]], [-0.3, -0.01], {});
  slab([[a - 0.03, y - 0.08], [b + 0.03, z - 0.08], [b + 0.03, z], [a - 0.03, y]], [-0.33, 0.05], plain(190));
}
body(h, W, 8.9);
// The right pair of garage doors, behind tree and hedge, wears the left pair.
box([3.39, 4.66], [0.02, 2.12], [0, 0.015], { borrow: [-1.27, 0] });

// The stoop: brick steps between brick cheeks with white copings.
const LAND = 2.15;
box([0.04, 0.96], [0, LAND], [0, 0.8], plain(75));
for (let i = 1; i < 11; i++) {
  const z = 0.8 + (i - 1) * 0.24;
  const y = LAND - (i * LAND) / 11;
  box([0.04, 0.96], [0, y - 0.05], [z, z + 0.24], plain(58));
  box([0.04, 0.96], [y - 0.05, y], [z, z + 0.26], plain(98));
}
for (const x of [[-0.25, 0.05], [0.95, 1.25]] as Spot[]) {
  run([[0, 0], [0, 2.64], [0.9, 2.64], [0.9, 2.28], [2.95, 0.96], [3.25, 0.96], [3.25, 0]], x, {});
  const cap: Spot = [x[0] - 0.04, x[1] + 0.04];
  run([[0.9, 2.28], [0.9, 2.38], [2.95, 1.05], [3.3, 1.05], [3.3, 0.96], [2.95, 0.96]], cap, plain(228));
  box(cap, [2.64, 2.71], [0, 0.95], plain(185));
}

export const build = (kit: Kit) => house(kit, h, photos);

