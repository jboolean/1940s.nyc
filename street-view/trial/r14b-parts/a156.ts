import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 11.4;
const seen = (px: number, py: number): [number, number] => [300 + px / 2, 305 + py / 2];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0156',
    start: [-21.6, 2.9, 18.8],
    pairs: [at(0, 0, 0, 360, 975), at(0, 11.4, 0, 362, 375), at(6, 11.4, 0, 540, 437), at(6, 0, 0, 540, 955)],
    masks: [
      [seen(440, 1075), seen(540, 1100), seen(540, 1210), seen(440, 1200)],
      [seen(385, 0), seen(600, 0), seen(600, 60), seen(500, 100), seen(390, 105)],
      [seen(120, 1080), seen(300, 1080), seen(400, 1250), seen(100, 1250)],
      [seen(0, 1250), seen(600, 1240), seen(600, 1500), seen(0, 1500)],
      [seen(325, 1045), seen(450, 1045), seen(450, 1255), seen(325, 1255)],
      [seen(490, 1160), seen(600, 1160), seen(600, 1260), seen(490, 1260)],
      [seen(170, 645), seen(500, 700), seen(500, 790), seen(170, 770)],
    ],
    levels: [3, 128],
  },
];
