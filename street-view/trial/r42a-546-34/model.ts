/** r42a-546-34 (711): two-floor hat shop with a panelled brick parapet. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 9.75;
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
      // the scratch
      mask([357, 0], [368, 0], [384, 500], [401, 900], [426, 1500], [414, 1500], [390, 900], [373, 500]),
      // truck
      mask([-50, 850], [185, 962], [185, 985], [150, 1000], [150, 1190], [-50, 1190]),
      // the neighbour's fire escape and sign
      mask([654, 755], [720, 745], [720, 860], [680, 855], [656, 842]),
      mask([686, 900], [730, 900], [730, 1010], [686, 1005]),
      mask([694, 340], [730, 340], [730, 440], [694, 435]),
      // cars, cone, board
      mask([-50, 1165], [130, 1180], [190, 1235], [230, 1280], [300, 1270], [300, 1215], [350, 1212], [375, 1250], [420, 1215], [522, 1210], [530, 1185], [660, 1192], [690, 1230], [760, 1300], [882, 1230], [882, 1550], [-50, 1550]),
    ],
    levels: [44, 133],
  },
];

const h = maker();
const { box, slab, run, face } = h;

// The front, window band and shop included, wears the photo.
const top: Spot[] = [[W, 9.8], [6.85, 9.8], [6.85, 10.2], [0.2, 10.2], [0.2, 9.75], [0, 9.75]];
face([[0, 0], [W, 0], ...top], 0, {});
slab([[0, 9.5], [W, 9.5], ...top], [-0.3, -0.01], { hidden: true, tint: 105, of: 'brick' });

// Ledge under the sign, its cap, and the window sill.
box([0, 7.05], [2.17, 2.4], [0, 0.16], {});
box([0, 7.05], [3.88, 4.0], [0, 0.1], {});

// The shop's foot, behind the cars.
box([0, 6.95], [0, 0.45], [0, 0.03], { hidden: true, tint: 30, of: 'wood' });

// The tin-roofed skylight.
const light: Spot[] = [[-0.7, 9.7], [-0.7, 9.95], [-2.1, 11.4], [-3, 9.7]];
run(light, [3, 5.5], { hidden: true, tint: 78, of: 'planks' });
run(light, [5.5, 5.52], { hidden: true, tint: 30, of: 'wood' });

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
