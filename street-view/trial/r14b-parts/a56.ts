import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 10.7;
const seen = (px: number, py: number): [number, number] => [35 + px / 1.6949, 205 + py / 1.6949];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0156',
    start: [-14.5, 2.7, 16.8],
    pairs: [at(0, 0, 0, 95, 1010), at(0, 10.7, 0, 100, 275), at(6, 10.7, 0, 362, 375), at(6, 0, 0, 360, 975)],
    masks: [
      [seen(285, 0), seen(655, 0), seen(655, 130), seen(600, 30), seen(520, 100), seen(490, 20), seen(300, 30)],
      [seen(140, 1055), seen(340, 1055), seen(450, 1260), seen(150, 1260)],
      [seen(0, 1180), seen(440, 1180), seen(440, 1240), seen(655, 1240), seen(655, 1500), seen(0, 1500)],
    ],
    levels: [4, 141],
  },
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-24.7, 1.8, 15.3],
    pairs: [at(0, 0, 0, 442.3, 969.5), at(0, 10.7, 0, 432.1, 457.8), at(6, 10.7, 0, 565.9, 519.5), at(6, 0, 0, 568.4, 954.4)],
    masks: [
      [[325, 950], [755, 950], [755, 1040], [660, 1100], [660, 1500], [370, 1500], [400, 1040], [325, 1040]],
      [[505, 845], [570, 845], [570, 955], [505, 955]],
      [[560, 895], [760, 895], [760, 980], [560, 980]],
      [[440, 865], [600, 865], [600, 960], [440, 960]],
    ],
    levels: [12, 153],
  },
];
