/**
 * 17 Bowery (block 289 lot 7): the Homer Hotel, five floors of pale brick with
 * hoods over the windows, above an empty shop. Measured in `../b289-9/row.ts`.
 */
import {
  finish,
  framed,
  frontPicture,
  LOTS,
  photosOf,
  shell,
  words,
} from '../b289-9/row.ts';
import type { Kit } from '../page.ts';
import { block, maker, type Spot } from '../parts.ts';
import { bent, type Piece } from '../wrap.ts';

export const photos = photosOf(7);
/** The front is partly made by an image model, from the photos. */
export const isRemade = true;
const front = await frontPicture('289-7-bowery.from-6');
const W = LOTS[7].width;
const TOP = 14.1;
/** The grey of its pale brick in the photos. */
const WALL = 178;
const h = maker();
const { box, face, run, openings } = h;

const CENTRES = [0.82, 2.56, 4.3, 6.02, 7.84];
const HALF = 0.53;
/** Of each floor: foot and top, and the same two in the front picture. */
const FLOORS = [
  [4.6, 6.4, 1330, 1138],
  [7.3, 9, 1025, 832],
  [9.85, 11.35, 720, 527],
  [12, 13.25, 415, 224],
] as const;
// The picture has six windows a floor, the house five: the last is left out.
CENTRES.forEach((centre, bay) => {
  const x: Spot = [centre - HALF, centre + HALF];
  const at = 128 * bay;
  for (const [floor, [foot, top, low, high]] of FLOORS.entries()) {
    framed(
      h,
      block(x, [foot, top]).reverse(),
      { front: [52 + at, high, 116 + at, low] },
      { wall: WALL }
    );
    box([x[0] - 0.16, x[1] + 0.16], [foot - 0.15, foot], [0, 0.12], {
      hidden: true,
      tint: 150,
      front: [37 + at, low, 123 + at, low + 13],
    });
    if (floor === 3) continue;
    // A hood: a moulded shelf.
    run(
      [
        [0, top + 0.02],
        [0.05, top + 0.05],
        [0.06, top + 0.17],
        [0.12, top + 0.22],
        [0.14, top + 0.33],
        [0, top + 0.37],
      ],
      [x[0] - 0.27, x[1] + 0.27],
      {
        hidden: true,
        tint: 146,
        front: [27 + at, high - 33, 133 + at, high - 3],
      }
    );
  }
});
const wall = bent(
  [
    [0, 0],
    ...CENTRES.flatMap((centre, bay): Spot[] => [
      [centre - HALF, 52 + 128 * bay],
      [centre + HALF, 116 + 128 * bay],
    ]),
    [W, 666],
  ],
  [
    [3.95, 1362],
    ...FLOORS.flatMap(([foot, top, low, high]): Spot[] => [
      [foot, low],
      [top, high],
      ...(foot < 12 ? [[top + 0.37, high - 35] as Spot] : []),
    ]),
    [13.42, 186],
    [TOP, 158],
  ]
);
face(
  block([0, W], [3.95, TOP - 0.1]),
  0,
  { hidden: true, tint: WALL, front: wall },
  openings
);
run(
  [
    [0, 13.42],
    [0.05, 13.44],
    [0.07, 13.62],
    [0.12, 13.68],
    [0.14, 13.86],
    [0.26, 13.96],
    [0.28, TOP],
    [0, TOP],
  ],
  [0, W],
  { hidden: true, tint: 150, front: [20, 2, 785, 40] }
);

// The long shelf over the shop, and its plain board.
run(
  [
    [-0.05, 3.42],
    [0.06, 3.43],
    [0.08, 3.62],
    [0.16, 3.68],
    [0.18, 3.8],
    [0.36, 3.9],
    [0.38, 4.06],
    [0, 4.16],
  ],
  [0, W],
  { hidden: true, tint: 112, front: [0, 1366, 805, 1397] }
);
/** The shop, tied to the picture at its piers and rails. */
const shop = {
  hidden: true,
  front: bent(
    [
      [-0.03, 0],
      [0.16, 22],
      [1.42, 145],
      [1.62, 162],
      [3.14, 300],
      [3.32, 321],
      [4.92, 465],
      [5.1, 485],
      [6.68, 622],
      [6.86, 642],
      [8.86, 778],
      [W + 0.03, 805],
    ],
    [
      [0, 1806],
      [0.42, 1752],
      [2.74, 1520],
      [2.84, 1508],
      [3.2, 1438],
      [3.44, 1397],
    ]
  ),
};
face(block([0, W], [3.2, 3.44]), 0.02, shop);
/** Piers with small carved capitals between the fronts. */
for (const [a, b] of [
  [0, 0.16],
  [1.42, 1.62],
  [3.14, 3.32],
  [4.92, 5.1],
  [6.68, 6.86],
  [8.86, W],
] as const) {
  box([a, b], [0, 3.2], [-0.14, 0.06], shop);
  box([a - 0.02, b + 0.02], [3.08, 3.2], [0, 0.12], shop);
  box([a + 0.02, b - 0.02], [2.92, 3.08], [0, 0.095], shop);
  box([a - 0.02, b + 0.02], [0, 0.28], [0, 0.09], shop);
}
// Two bays of panels over a rail and a plinth.
for (const x of [
  [1.62, 3.14],
  [3.32, 4.92],
] as Spot[]) {
  face(block(x, [2.82, 3.2]), -0.06, shop);
  box(x, [2.74, 2.84], [-0.1, 0.05], shop);
  face(block(x, [0.42, 2.74]), -0.06, shop);
  box(x, [0.32, 0.42], [-0.1, 0.05], shop);
  face(block(x, [0, 0.32]), -0.02, shop);
}
// The hotel's door, left, and the folding gate before a dark passage.
face(block([0.16, 1.42], [0.12, 3.2]), -0.12, shop);
box([0.16, 1.42], [0, 0.12], [-0.12, 0.08], { hidden: true, tint: 118 });
face(block([5.1, 6.68], [0.12, 3.2]), -0.12, shop);
box([5.1, 6.68], [0, 0.12], [-0.12, 0.08], { hidden: true, tint: 118 });
// The low white door, a panel over it.
const last: Spot = [6.86, 8.86];
const low = (piece: Piece) => ({ hidden: true, front: piece });
face(block(last, [2.82, 3.2]), -0.06, shop);
box(last, [2.74, 2.84], [-0.1, 0.05], shop);
face(block(last, [1.9, 2.74]), -0.06, low([648, 1512, 772, 1621]));
box([6.9, 8.82], [1.82, 1.9], [-0.1, 0.1], low([650, 1622, 774, 1632]));
face(block(last, [0, 1.82]), 0, low([645, 1633, 776, 1826]));
shell(h, W, TOP - 0.1);

export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    7,
    [
      {
        x: [0.22, 1.36],
        y: [2.36, 3.16],
        z: -0.1,
        shows: words(
          '#262522',
          [
            { text: 'HOMER', at: [0.5, 0.35, 0.22], wide: 0.78 },
            { text: 'HOTEL', at: [0.5, 0.64, 0.22], wide: 0.78 },
            { text: '17', at: [0.5, 0.9, 0.2], wide: 0.2 },
          ],
          '#8b8982'
        ),
      },
    ],
    [],
    front
  );
