/** 711 Broadway: two-floor shop, hat sign, wide window band, stepped brick parapet. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 10.2;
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
      // the scratch down the film
      mask([357, -20], [369, -20], [386, 500], [407, 1000], [420, 1240], [406, 1240], [393, 1000], [372, 500]),
      // truck, cars, people, board
      mask(
        [-60, 860], [20, 862], [80, 940], [182, 962], [182, 988], [162, 1000], [162, 1190], [215, 1300], [265, 1290], [300, 1220],
        [345, 1215], [365, 1285], [400, 1225], [535, 1215], [528, 1185], [562, 1185], [578, 1200], [630, 1195], [665, 1195],
        [672, 1230], [720, 1290], [800, 1330], [882, 1240], [1000, 1200], [1000, 1560], [-60, 1560]
      ),
      // the next house's fire escape and hanging sign
      mask([697, 335], [780, 335], [780, 452], [697, 452]),
      mask([655, 755], [760, 745], [760, 870], [682, 862], [657, 830]),
      mask([688, 900], [780, 895], [780, 1010], [688, 1008]),
    ],
    levels: [44, 133],
  },
];

const h = maker();
const { openings, box, slab, run, face, reveal } = h;

const band = block([0.03, 6.86], [4.97, 7.62]);
openings.push(band);
reveal(band, [-0.18, 0], {});
face(band, -0.18, {});

// The wall ends in a stepped parapet.
const outline: Spot[] = [[0, 0], [W, 0], [W, 9.8], [6.76, 9.8], [6.76, TOP], [0.2, TOP], [0.2, 9.7], [0, 9.7]];
face(outline, 0, {}, openings);
slab([[0, 9.5], [W, 9.5], [W, 9.8], [6.76, 9.8], [6.76, TOP], [0.2, TOP], [0.2, 9.7], [0, 9.7]], [-0.3, -0.01], { hidden: true, tint: 110, of: 'brick' });

// The foot, behind the cars: the shop's dark glass goes on down to a low bulkhead.
face(block([0, W], [0, 0.72]), 0.01, { borrow: [0, 0.74] });
for (const x of [[0.2, 2.9], [4.1, 6.9]] as Spot[])
  box(x, [0, 0.45], [0, 0.04], { hidden: true, tint: 42, of: 'wood' });

// The metal skylight on the roof.
run([[-0.5, 9.6], [-0.5, 10.2], [-1.6, 11.6], [-2.7, 10.2], [-2.7, 9.6]], [3.7, 6.0], {});

body(h, W, 9.6);

export const build = (kit: Kit) => house(kit, h, photos);
