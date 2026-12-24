import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 11.1;
const seen = (px: number, py: number): [number, number] => [0 + px / 1.7241, 220 + py / 1.7241];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-17.3, 1.9, 16.7],
    pairs: [at(0, 0, 0, 38, 1010), at(0, 11.1, 0, 45, 290), at(6, 11.1, 0, 275, 395), at(6, 0, 0, 272, 985)],
    masks: [
      [seen(245, 0), seen(577, 0), seen(577, 200), seen(470, 120), seen(300, 60)],
      [seen(45, 1050), seen(130, 1045), seen(265, 1060), seen(400, 1210), seen(420, 1180), seen(480, 1180), seen(500, 1400), seen(40, 1400)],
    ],
    levels: [1, 89],
  },
  {
    id: 'nynyma_rec0040_1_01136_0154',
    start: [-23.8, 1.5, 17],
    pairs: [at(0, 0, 0, 404.4, 980.1), at(0, 11.1, 0, 373.1, 397.4), at(6, 11.1, 0, 535.3, 458.7), at(6, 0, 0, 561.8, 963.3)],
    masks: [
      [[300, 845], [710, 845], [710, 1500], [230, 1500], [300, 1040]],
      [[390, 852], [660, 852], [660, 975], [390, 975]],
      [[440, 0], [1000, 0], [1000, 440], [660, 400], [560, 280], [440, 270]],
    ],
    levels: [5, 139],
  },
];
