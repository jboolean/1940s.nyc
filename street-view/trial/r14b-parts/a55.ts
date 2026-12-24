import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 11.7;
const seen = (px: number, py: number): [number, number] => [212 + px / 2.027, 325 + py / 2.027];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-21.7, 2.4, 18],
    pairs: [at(0, 0, 0, 272, 985), at(0, 11.7, 0, 275, 395), at(6, 11.7, 0, 440, 465), at(6, 0, 0, 440, 965)],
    masks: [
      [[350, 865], [455, 935], [455, 975], [355, 975]],
      [seen(430, 0), seen(583, 0), seen(583, 140), seen(480, 100), seen(420, 30)],
      [seen(135, 1095), seen(330, 1095), seen(500, 1240), seen(500, 1280), seen(240, 1280), seen(140, 1150)],
      [seen(35, 1150), seen(145, 1150), seen(145, 1340), seen(35, 1340)],
      [seen(225, 1265), seen(583, 1265), seen(583, 1480), seen(225, 1480)],
    ],
    levels: [7, 120],
  },
  {
    id: 'nynyma_rec0040_1_01136_0055',
    start: [-28, 2.6, 18.8],
    pairs: [at(0, 0, 0, 503.5, 943.9), at(0, 11.7, 0, 488, 443), at(6, 11.7, 0, 615.1, 487.3), at(6, 0, 0, 627.8, 927.5)],
    masks: [
      [[405, 825], [805, 825], [805, 1500], [190, 1500], [300, 1200], [405, 990]],
      [[500, 830], [720, 830], [720, 945], [500, 945]],
      [[760, 860], [1000, 860], [1000, 955], [760, 955]],
    ],
    levels: [11, 146],
  },
];
