/** Block 1009 lot 12: a dark brick carriage house, three arched doors, patterned bands, a plain side wall. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.4531, 118 + py / 1.4531];
const W = 7.6;
const TOP = 16.5;
const D = 11.1;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01009_0012',
    start: [-12.7, 0.4, 21.5],
    pairs: [
      at(0, 0, 0, 374, 1053),
      at(0, 16.5, 0, 374, 188),
      at(7.6, 16.5, 0, 665, 298),
      at(7.6, 0, 0, 697, 1044),
    ],
    masks: [
      // The sky and the houses behind.
      [
        seen(-20, -150), seen(1130, -150), seen(1130, 370), seen(962, 440), seen(950, 335), seen(958, 300), seen(952, 268),
        seen(551, 104), seen(526, 108), seen(380, 274), seen(214, 500), seen(207, 810), seen(-20, 790),
      ],
      // The low house to the left and the duct on its roof.
      [
        seen(-20, 780), seen(180, 800), seen(335, 817), seen(385, 838), seen(415, 880), seen(424, 932),
        seen(543, 942), seen(543, 1376), seen(-20, 1410),
      ],
      // The derrick.
      [seen(270, 930), seen(286, 820), seen(296, 664), seen(324, 660), seen(332, 700), seen(320, 815), seen(392, 935)],
      // The pointer of the board.
      [seen(796, 1385), seen(822, 1342), seen(846, 1385)],
    ],
    levels: [16, 237],
  },
];

const h = maker();
const { openings, box, reveal, face, run } = h;

const hole = (o: Spot[], z: number) => {
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z);
};
for (const [a, b, foot, top] of [
  [0.64, 1.74, 12.6, 14.59],
  [3.21, 4.33, 12.04, 14.54],
  [5.76, 6.86, 12.59, 14.51],
  [0.64, 1.75, 8.84, 10.95],
  [3.31, 4.43, 8.88, 11],
  [5.79, 6.89, 8.91, 10.94],
  [0.64, 1.76, 5.28, 7.5],
  [3.34, 4.45, 5.33, 7.54],
  [5.81, 6.91, 5.36, 7.54],
])
  hole(block([a, b], [foot, top]) as Spot[], -0.25);
hole(arched(0.65, 1.75, 0.06, 3, 3.21) as Spot[], -0.42);
hole(arched(2.61, 5.02, 0.02, 3.12, 3.5) as Spot[], -0.38);
hole(arched(5.84, 6.91, 0.06, 3.12, 3.3) as Spot[], -0.3);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The corbelled cornice, the coping and the band over the ground floor.
run([[0, 15.3], [0.04, 15.42], [0.14, 15.8], [0.14, 15.92], [0, 15.97]], [0, W]);
box([0, W], [16.42, 16.6], [-0.3, 0.05]);
run([[0, 3.95], [0.05, 4], [0.05, 4.35], [0.12, 4.5], [0.12, 4.66], [0, 4.7]], [0, W]);

// The side wall falls towards the yard.
corner(h, 'left', W, (wall) => {
  const low = block([-7.5, -6.8], [8.8, 10.5]);
  wall.openings.push(low);
  // The derrick hides this window: it is drawn like the one above.
  wall.reveal(low, [-0.2, 0], { hidden: true, tint: 45 });
  wall.sash([-7.5, -6.8], [8.8, 10.5], -0.2, { glass: 95, wood: 50, blind: 130, shade: 0.35 });
  wall.box([-7.6, -6.72], [8.68, 8.8], [0, 0.08], { hidden: true, tint: 75 });
  wall.face(
    [[-D, 0], [0, 0], [0, 16.6], [-0.5, 16.75], [-D, 14.72]],
    0,
    {},
    [...wall.openings]
  );
});
run([[-0.02, 14.5], [-0.02, 16.5], [-0.5, 16.73], [-D, 14.7], [-D, 14.5]], [0.02, W], { hidden: true, tint: 60 });
box([0.02, 0.6], [14.9, 16], [-9.8, -9.3], { hidden: true, tint: 80 });
box([0.02, 0.6], [15.2, 16.3], [-8, -7.5], { hidden: true, tint: 80 });
body(h, W, 14.6, D, 'left');

export const build = (kit: Kit) => house(kit, h, photos);
