/**
 * 21 Bowery (block 289 lot 9): the Comfort Hotel, three floors of arched
 * windows, over Tom Lee's laundry in the cellar. Measured in `row.ts`.
 */
import type { Kit } from '../page.ts';
import { arc, arched, block, maker, type Spot } from '../parts.ts';
import { bent, type Patch, type Piece } from '../wrap.ts';
import {
  finish,
  framed,
  frontPicture,
  LOTS,
  photosOf,
  shell,
  words,
} from './row.ts';

export const photos = photosOf(9);
/** The front is partly made by an image model, from the photos. */
export const isRemade = true;
const front = await frontPicture('289-9-bowery');
const W = LOTS[9].width;
const TOP = 13.8;
const h = maker();
const { box, slab, face, run, band, openings } = h;
const dark = (tint: number) => ({ hidden: true, tint });
const WALL = 138;

const CENTRES = [1.95, 4.85, 7.65];
const HALF = 0.86;
const like = (piece: Piece, tint?: number) => ({
  hidden: true,
  tint,
  front: piece,
});
/** Of each floor: foot, spring and top, and the window in the picture. */
const FLOORS = [
  [5.15, 6.4, 7.05, 1372, 1566],
  [8.4, 9.25, 9.95, 1004, 1200],
  [11, 11.8, 12.42, 262, 470],
] as const;
CENTRES.forEach((centre, bay) => {
  const at = 287 * bay;
  for (const [floor, [foot, spring, top, high, low]] of FLOORS.entries()) {
    const x: Spot = [centre - HALF, centre + HALF];
    framed(
      h,
      arched(...x, foot, spring, top),
      { tint: 52, front: undefined },
      { deep: 0.36, wall: WALL }
    );
    // Two lights with a slim column between, a dark board in the arch.
    face(
      block([x[0] + 0.1, x[1] - 0.1], [foot, spring + 0.1]),
      -0.3,
      like([112 + at, high, 250 + at, low])
    );
    slab(
      [[x[0], spring], ...arc(...x, spring, top), [x[1], spring]],
      [-0.36, -0.28],
      like([112 + at, 600, 250 + at, 625], 56)
    );
    band(
      [x[0] - 0.2, x[1] + 0.2],
      spring,
      top + 0.2,
      0.2,
      [0, 0.05],
      like([20, 30, 230, 110], WALL * 0.86)
    );
    // Slim columns with leaf capitals beside and between the two lights.
    for (const place of [x[0] + 0.08, centre, x[1] - 0.08]) {
      box(
        [place - 0.05, place + 0.05],
        [foot, spring - 0.2],
        [-0.3, -0.16],
        like([87, 1412, 101, 1550], 128)
      );
      box(
        [place - 0.08, place + 0.08],
        [spring - 0.2, spring],
        [-0.32, -0.12],
        like([84, 1384, 104, 1410], 112)
      );
    }
    if (floor < 2)
      box(
        [x[0] - 0.14, x[1] + 0.14],
        [foot - 0.12, foot],
        [0, 0.12],
        like([90, 1206, 280, 1220], 146)
      );
  }
});
/** Between the windows as the picture has it; plain brick over them. */
const wall: Patch[] = FLOORS.flatMap(
  ([foot, spring, , , low], floor): Patch[] => {
    const next = [7.6, 10.75, 13][floor]!;
    const below = [4.9, 8.2, 10.85][floor]!;
    const sides = [
      [0, 80],
      [277, 372],
      [565, 658],
      [852, 936],
    ] as Spot[];
    return [
      ...sides.map(([left, right], i): Patch => ({
        x: [i ? CENTRES[i - 1]! + HALF : 0, i < 3 ? CENTRES[i]! - HALF : W],
        y: [below, spring],
        shows: [left, low - (spring - foot) * 98, right, low + 6],
        tint: WALL,
      })),
      {
        x: [0, W],
        y: [below, foot],
        shows: [0, 540, 936, 552],
      },
      {
        x: [0, W],
        y: [spring, next],
        shows: floor === 1 ? [936, 24, 0, 146] : [0, 24, 936, 146],
        tint: WALL,
      },
    ];
  }
);
face(
  block([0, W], [4.95, TOP - 0.1]),
  0,
  { hidden: true, tint: WALL, front: wall },
  openings
);
// The belt of mouldings with a band of leaves, and the roof cornice.
run(
  [
    [0, 7.5],
    [0.08, 7.52],
    [0.09, 7.6],
    [0.04, 7.64],
    [0.04, 7.84],
    [0.1, 7.88],
    [0.12, 7.96],
    [0.24, 8.04],
    [0.26, 8.16],
    [0, 8.26],
  ],
  [0, W],
  like([0, 1222, 936, 1268], 112)
);
run(
  [
    [0, 10.68],
    [0.07, 10.7],
    [0.1, 10.86],
    [0, 10.92],
  ],
  [0, W],
  like([0, 490, 936, 538], 118)
);
run(
  [
    [0, 12.95],
    [0.06, 12.97],
    [0.08, 13.3],
    [0.2, 13.4],
    [0.22, 13.55],
    [0.34, 13.62],
    [0.36, TOP],
    [0, TOP],
  ],
  [0, W],
  like([20, 1604, 920, 1690], 120)
);

// The deep iron cornice of the shop with a block at each end.
run(
  [
    [-0.05, 3.88],
    [0.1, 3.89],
    [0.12, 4.02],
    [0.2, 4.08],
    [0.24, 4.4],
    [0.36, 4.62],
    [0.52, 4.72],
    [0.54, 4.86],
    [0.6, 4.94],
    [0, 5.06],
  ],
  [0.36, W - 0.36],
  like([42, 1604, 895, 1692], 66)
);
for (const [a, b] of [
  [0, 0.4],
  [W - 0.4, W],
] as const) {
  box([a, b], [3.86, 4.3], [0, 0.42], like([22, 1660, 40, 1690], 94));
  box([a, b], [4.3, 4.72], [0, 0.56], like([22, 1630, 40, 1660], 86));
  box([a, b], [4.72, 4.96], [0, 0.68], like([0, 1604, 30, 1626], 100));
}
const iron = 84;
/** A fluted pier on a block. */
const pier = ([a, b]: Spot) => {
  box([a, b], [0, 3.88], [-0.3, 0.06], like([888, 1745, 922, 1900], iron));
  const many = Math.max(2, Math.round((b - a) / 0.115));
  const wide = (b - a) / many;
  for (let i = 0; i < many; i += 1)
    box(
      [a + (i + 0.22) * wide, a + (i + 0.78) * wide],
      [0.62, 3.62],
      [0.06, 0.1],
      like([855, 1740, 877, 2070], iron * 1.25)
    );
  box(
    [a - 0.02, b + 0.02],
    [0, 0.55],
    [0, 0.14],
    like([890, 1760, 920, 1800], iron * 0.9)
  );
  box(
    [a - 0.02, b + 0.02],
    [3.66, 3.88],
    [0, 0.14],
    like([890, 1880, 920, 1900], iron * 1.1)
  );
};
pier([0.06, 0.6]);
pier([5.12, 6.22]);
pier([7.76, 9.12]);
box([W - 0.24, W], [0, 3.88], [-0.3, 0.03], dark(iron));
box([0, 0.06], [0, 3.88], [-0.3, 0.02], dark(iron));
// Two show windows under small lights, a slim post between.
const shop = bent(
  [
    [0.6, 57],
    [2.92, 252],
  ],
  [
    [1.34, 1999],
    [3.18, 1794],
    [3.88, 1700],
  ]
);
const second = bent(
  [
    [2.92, 432],
    [3.1, 440],
    [5.12, 640],
  ],
  [
    [1.34, 1996],
    [3.18, 1794],
    [3.88, 1700],
  ]
);
face(block([0.6, 2.92], [1.3, 3.88]), -0.06, {
  hidden: true,
  // The picture's own lettering is garbled: dark glass goes over it.
  front: [
    { x: [1.17, 2.24], y: [2.14, 2.86], shows: [198, 1806, 246, 1860] },
    ...shop,
  ],
});
face(block([2.92, 5.12], [1.3, 3.88]), -0.06, { hidden: true, front: second });
box(
  [0.6, 5.12],
  [3.14, 3.22],
  [-0.06, 0.02],
  like([445, 1789, 635, 1796], 122)
);
box(
  [2.94, 3.06],
  [1.2, 3.88],
  [-0.12, 0.04],
  like([430, 1800, 440, 1990], 118)
);
box([0.6, 5.12], [1.2, 1.34], [-0.1, 0.12], like([70, 1999, 200, 2005], 104));
// Under the windows, behind the hatch: the way down to the laundry.
face(block([0.6, 5.12], [0, 1.2]), -0.02, like([280, 30, 730, 140], 62));
face(block([0.95, 2.1], [0, 1.2]), 0, dark(24));
// The hotel's door between the fluted piers.
const door: Spot = [6.22, 7.76];
for (const x of door) box([x - 0.02, x + 0.02], [0, 3.88], [-0.5, 0], dark(64));
box(door, [0, 0.16], [-0.5, 0.1], like([690, 2088, 840, 2100], 112));
face(block(door, [0.16, 3.88]), -0.45, like([679, 1702, 840, 2086]));

/** The cellar hatch: a kerb, slanting boards with the laundry's name. */
const hatch: Spot = [1.42, 3.9];
box([0.5, 4.2], [0, 0.16], [0.95, 1.1], dark(120));
box([4.1, 4.2], [0, 0.16], [0, 1.1], dark(120));
box([0.5, 0.6], [0, 0.16], [0, 1.1], dark(120));
face(block([0.6, 4.1], [0.02, 0.04]), 1, dark(40));
box([0.6, 4.1], [0, 0.03], [0, 0.95], dark(26));
for (const x of [hatch[0], hatch[1]])
  box([x - 0.02, x + 0.02], [0.16, 1.32], [0.02, 0.06], dark(60));
for (const y of [0.9, 1.32]) {
  box([hatch[1], 4.2], [y - 0.02, y + 0.02], [0.02, 0.06], dark(60));
  box([4.16, 4.2], [y - 0.02, y + 0.02], [0.04, 1.04], dark(60));
}
box([4.16, 4.2], [0, 1.34], [1, 1.04], dark(60));
// Its board stands square to the wall, to be read from up and down the street.
box([1.32, 1.4], [1.22, 1.27], [0.1, 1.06], dark(110));
for (const z of [0.2, 1.02])
  box([1.34, 1.38], [0.03, 0.68], [z - 0.02, z + 0.02], dark(90));
shell(h, W, TOP - 0.1, { left: 150 });

export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    9,
    [
      {
        x: [1.42, 2.5],
        y: [2.2, 2.72],
        z: -0.05,
        isClear: true,
        shows: words('transparent', [
          { text: 'COMFORT', at: [0.5, 0.34, 0.24], wide: 0.86, arch: 0.08 },
          { text: '21', at: [0.5, 0.62, 0.2], wide: 0.16 },
          { text: 'HOTEL', at: [0.5, 0.94, 0.26], wide: 0.86 },
        ]),
      },
    ],
    [],
    front
  );
