/** 711: P. Liebman & Son, hats and caps: two floors under a brick parapet. */
import type { Kit } from '../page.ts';
import { house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 9.7;
const seen = (px: number, py: number): [number, number] => [296 + px / 2.8736, 486 + py / 2.8736];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00546_0034',
    start: [34.7, 0.8, 28.1],
    pairs: [
      at(0, 0, 0, 356, 922),
      at(0, 10.2, 0, 372, 590),
      at(7.6, 10.2, 0, 543, 556),
      at(7.6, 0, 0, 540, 928),
    ],
    masks: [
      // cars and board
      mask([-50, 1172], [150, 1183], [218, 1300], [262, 1285], [305, 1275], [312, 1215], [348, 1215], [368, 1275], [400, 1226], [528, 1214], [526, 1184], [600, 1192], [660, 1195], [664, 1230], [720, 1290], [890, 1290], [890, 1510], [-50, 1510]),
      // the truck
      mask([-50, 935], [186, 962], [182, 985], [150, 1000], [150, 1190], [-50, 1190]),
      // the scratch
      mask([357, 0], [367, 0], [378, 370], [392, 760], [408, 1140], [418, 1300], [408, 1300], [398, 1140], [382, 760], [367, 370]),
      // the neighbour's fire escape and sign
      mask([708, 335], [800, 335], [800, 1010], [689, 1003], [690, 900], [655, 842], [655, 760], [702, 755]),
    ],
    levels: [44, 133],
  },
];

const h = maker();
const { box, slab, run, face } = h;

// The wall with its stepped parapet; windows and shop stay in the photo.
face([[0, 0], [W, 0], [W, 9.8], [6.75, 9.8], [6.75, 10.2], [0.2, 10.2], [0.2, 9.7], [0, 9.7]], 0, {});
slab([[0.2, 9.6], [W, 9.6], [W, 9.8], [6.75, 9.8], [6.75, 10.2], [0.2, 10.2]], [-0.3, -0.01], {
  hidden: true,
  tint: 105,
  of: 'brick',
});

// The shop's sign between its mouldings.
box([0, 7.0], [2.4, 3.8], [0, 0.1], {});
run([[0, 3.8], [0.18, 3.85], [0.22, 3.98], [0, 4.03]], [0, 7.05], {});
run([[0, 2.14], [0.25, 2.18], [0.3, 2.3], [0.1, 2.42], [0, 2.42]], [0, 7.05], {});

// The skylight on the roof, its dark end to the right.
const light: Spot[] = [[-0.7, 9.6], [-0.7, 10.2], [-1.7, 11.5], [-2.7, 10.2], [-2.7, 9.6]];
run(light, [3.4, 5.9], { hidden: true, tint: 88, of: 'iron' });
run([[-0.85, 9.7], [-0.85, 10.15], [-1.7, 11.3], [-2.55, 10.15], [-2.55, 9.7]], [5.9, 5.93], {
  hidden: true,
  tint: 40,
  of: 'wood',
});

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
