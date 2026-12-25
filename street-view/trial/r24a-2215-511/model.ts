/** Block 2215 lot 511: left half of a brick pair with garages and high stoops. */
import type { Kit } from '../page.ts';
import { house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 5.7;
const line: Spot[] = [
  [0, 9.2], [0.25, 9.2], [0.26, 9.38], [0.8, 9.38], [0.81, 9.23], [0.95, 9.23], [0.96, 9.12], [1.81, 9.12],
  [1.82, 9.45], [2.9, 9.73], [4.05, 9.44], [4.06, 9.12], [4.78, 9.12], [4.79, 9.23], [4.98, 9.23],
  [4.99, 9.38], [5.57, 9.38], [5.58, 9.23], [W, 9.23],
];
const seen = (px: number, py: number): [number, number] => [68 + px / 1.9763, 241 + py / 1.9763];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0510',
    start: [12.8, 1.6, 19.5],
    pairs: [
      at(0, 0, 0, 128, 907),
      at(0, 9.2, 0, 141, 348),
      at(5.7, 9.2, 0, 462, 311),
      at(5.7, 0, 0, 462, 920),
    ],
    masks: [
      // The bushes, the next stoop, the board.
      [seen(375, 1225), seen(425, 1198), seen(500, 1195), seen(548, 1225), seen(548, 1365), seen(375, 1365)],
      [seen(30, 1215), seen(256, 1215), seen(256, 1345), seen(30, 1345)],
      [
        seen(686, 970), seen(786, 970), seen(900, 970), seen(900, 1400), seen(535, 1400), seen(535, 1210),
        seen(580, 1205), seen(686, 1015),
      ],
      [seen(495, 1395), seen(900, 1395), seen(900, 1510), seen(495, 1510)],
    ],
    levels: [16, 220],
  },
  {
    // The second photo: what the first does not see is taken from here.
    id: 'nynyma_rec0040_1_02215_0511',
    start: [9.7, 1.9, 18.7],
    pairs: [
      at(0, 0, 0, 336.1, 878.4),
      at(0, 9.2, 0, 339.3, 307.7),
      at(5.7, 9.2, 0, 689.8, 260),
      at(5.7, 0, 0, 694.3, 898),
    ],
    masks: [
      [[195, 885], [430, 885], [430, 970], [195, 970]],
      [[242, 832], [425, 832], [425, 900], [242, 900]],
      [[512, 835], [540, 818], [606, 830], [606, 912], [512, 912]],
      [[655, 702], [785, 702], [785, 915], [608, 915], [608, 832]],
      [[800, 730], [1000, 730], [1000, 1440], [800, 1440]],
    ],
    levels: [8, 214],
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
