import { BoxGeometry, Group, Mesh } from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';

/** 72 Perry Street as one plain box: the least that can be done. */
const WIDTH = 6.35;
const HEIGHT = 16.6;
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0049',
    start: [-8, 1.6, 14],
    pairs: [
      { at: [0, 12.8, 0], seen: [418, 225] },
      { at: [6.35, 12.8, 0], seen: [578, 310] },
      { at: [0, 0, 0], seen: [418, 905] },
      { at: [6.35, 0, 0], seen: [578, 893] },
    ],
  },
];
export const build = (kit: Kit) => {
  const house = new Group();
  const body = new Mesh(new BoxGeometry(WIDTH, HEIGHT, 10), kit.photo());
  body.position.set(WIDTH / 2, HEIGHT / 2, -5);
  house.add(body);
  return house;
};
