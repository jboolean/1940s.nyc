/** Block 1361 lot 46: stripped brownstone with a studio window on top. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6.1;
const TOP = 15.1;
const seen = (px: number, py: number): [number, number] => [135 + px / 1.4793, 206 + py / 1.4793];
const poly = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01361_0046',
    start: [0.5, -1, 22.3],
    pairs: [
      at(0, 0, 0, 195, 1140),
      at(0, 15.1, 0, 236, 276),
      at(6.1, 15.1, 0, 564, 308),
      at(6.1, 0, 0, 594, 1138),
    ],
    masks: [
      poly([0, 1320], [110, 1330], [170, 1420], [150, 1470], [0, 1470]),
      poly([140, 1420], [625, 1420], [625, 1500], [140, 1500]),
      poly([660, 1270], [730, 1270], [730, 1380], [660, 1380]),
    ],
    levels: [21, 191],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_01361_0045',
    start: [-10.1, -0.9, 23.1],
    pairs: [
      at(0, 0, 0, 689.4, 1124.1),
      at(0, 15.1, 0, 635.8, 348.9),
      at(6.1, 15.1, 0, 900.2, 381.4),
      at(6.1, 0, 0, 999.1, 1121.4),
    ],
    masks: [
      [[850, 935], [980, 935], [990, 1500], [810, 1500], [810, 1250], [870, 1100]],
      [[575, 1040], [890, 1040], [890, 1230], [575, 1230]],
      [[285, 1180], [605, 1180], [605, 1265], [285, 1265]],
    ],
    levels: [0, 206],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window } = h;

for (const x of [1.12, 3.1, 5.08]) {
  window(x, 0.42, 0.08, [9.75, 11.45, 11.65], -0.16, 100);
  window(x, 0.42, 0.08, [6.65, 8.55, 8.75], -0.16, 100);
}
for (const [x, half] of [[1.1, 0.43], [3.11, 0.45], [5.09, 0.44]] as Spot[])
  window(x, half, 0.08, [2.9, 4.95, 5.4], -0.16, 90);
// The studio window, three lights.
for (const x of [[0.52, 2.38], [2.6, 3.98], [4.2, 5.55]] as Spot[]) {
  const hole = block(x, [13.05, 14.7]);
  openings.push(hole);
  reveal(hole, [-0.16, 0], {});
  face(hole, -0.16, {});
}
face(block([0, W], [0, TOP]), 0, {}, openings);
run([[0, 14.85], [0.25, 14.92], [0.32, 15.1], [0, 15.15]], [0, W], {});
run([[0, 5.95], [0.14, 6.0], [0.16, 6.16], [0, 6.2]], [0, W], {});
// The area gate beside the door.
const iron = { hidden: true, tint: 40, of: 'iron' as const };
for (const y of [0.15, 0.95]) box([1.88, 1.92], [y, y + 0.04], [0, 1.1], iron);
for (let z = 0.05; z <= 1.1; z += 0.13) box([1.89, 1.91], [0, 1], [z, z + 0.02], iron);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
