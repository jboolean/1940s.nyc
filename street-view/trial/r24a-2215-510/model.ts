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
      [seen(-10, 1250), seen(345, 1250), seen(345, 1375), seen(-10, 1375)],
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

