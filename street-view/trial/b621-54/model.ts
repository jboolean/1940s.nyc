/** 62 Perry Street (block 621 lot 54): flat lintels above, arched parlour hoods, door and stoop on the left. */
import type { Kit } from '../page.ts';
import {
  arched,
  door,
  fence,
  house,
  maker,
  type Spot,
  stoop,
} from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';
import { tallCornice } from '../b621-46/helpers.ts';

const W = 6.36;
const TOP = 15;

const upper = (px: number, py: number): [number, number] => [
  584 + px / 2.5554,
  0 + py / 2.5554,
];
const lower = (px: number, py: number): [number, number] => [
  584 + px / 2.551,
  547 + py / 2.551,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0055',
    start: [12, 1.6, 17],
    pairs: [
      at(4.7, 13.05, -0.2, ...upper(697, 400)),
      at(5.82, 13.05, -0.2, ...upper(833, 327)),
      at(5.82, 11.05, -0.2, ...upper(855, 632)),
      at(2.62, 11.05, -0.2, ...upper(470, 838)),
      at(0.55, 13.05, -0.2, ...upper(248, 692)),
      at(0.55, 7.35, -0.2, ...upper(278, 1478)),
      at(5.82, 7.35, -0.2, ...upper(893, 1240)),
      at(1.2, 6.02, 0, ...lower(360, 272)),
      at(5.83, 5.75, -0.15, ...lower(918, 180)),
      at(2.62, 2.9, -0.15, ...lower(535, 675)),
      at(-0.07, 6.55, 0.42, ...lower(165, 232)),
      at(2.57, 6.55, 0.42, ...lower(478, 140)),
    ],
    masks: [
      // sky
      [
        upper(0, 0),
        upper(640, 0),
        upper(600, 80),
        upper(200, 385),
        upper(100, 400),
        upper(0, 475),
      ],
      // the right neighbour's stoop
      [
        lower(1010, 590),
        lower(960, 597),
        lower(520, 1060),
        lower(470, 1000),
        lower(465, 1300),
        lower(1015, 1320),
      ],
      // cans
      [lower(112, 1120), lower(285, 1095), lower(300, 1262), lower(140, 1265)],
    ],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

// Two upper floors: flat lintels on small brackets.
for (const centre of [1.12, 3.19, 5.26]) {
  const x: Spot = [centre - 0.72, centre + 0.72];
  for (const [foot, top] of [
    [11.05, 13.05],
    [7.35, 9.6],
  ] as const) {
    window(centre, 0.57, 0.11, [foot, top, top], -0.2, 120);
    sill(...x, foot - 0.02);
    const y = top + 0.2;
    run(
      [
        [0, y],
        [0.07, y + 0.02],
        [0.09, y + 0.11],
        [0.18, y + 0.16],
        [0.2, y + 0.28],
        [0, y + 0.32],
      ],
      x,
      { twin: centre, tint: 70 }
    );
    for (const s of [-0.66, 0.56])
      box([centre + s, centre + s + 0.1], [y - 0.18, y], [0, 0.09], {
        twin: centre,
        tint: 66,
      });
  }
}
// Parlour windows under low arched hoods, with iron guards.
for (const centre of [3.19, 5.26]) {
  window(centre, 0.57, 0.12, [2.9, 5.75, 5.98], -0.15, 100);
  band([centre - 0.75, centre + 0.75], 6.15, 6.45, 0.14, [0, 0.18], {
    twin: centre,
    tint: 74,
  });
  sill(centre - 0.7, centre + 0.7, 2.83);
  for (let i = -4; i <= 4; i += 1)
    box(
      [centre + i * 0.13 - 0.012, centre + i * 0.13 + 0.012],
      [2.85, 3.75],
      [0.03, 0.055],
      { tint: 28 }
    );
  box([centre - 0.57, centre + 0.57], [3.55, 3.6], [0.02, 0.07], { tint: 28 });
}
run(
  [
    [0, 2.5],
    [0.06, 2.52],
    [0.08, 2.6],
    [0.12, 2.62],
    [0.12, 2.7],
    [0, 2.72],
  ],
  [2.35, W],
  { tint: 72 }
);
door(h);

// The cornice sits a little lower than the tall one of 74.
const DY = 0;
tallCornice(
  {
    ...h,
    run: (o, x, look) =>
      run(
        o.map(([z, y]): Spot => [z, y + DY]),
        x,
        look
      ),
    box: (x, [a, b], z, look) => box(x, [a + DY, b + DY], z, look),
  },
  W
);
body(h, W, TOP);

// Basement window.
const hole = arched(2.75, 3.85, 0.4, 1.65, 1.9);
reveal(hole, [-0.25, 0.02], { tint: 45 });
face(hole, -0.25, { tint: 30 });
for (let x = 2.85; x < 3.8; x += 0.14)
  box([x, x + 0.025], [0.4, 1.8], [-0.04, -0.01], { tint: 26 });

face(
  [
    [0, 0],
    [W, 0],
    [W, TOP],
    [0, TOP],
  ],
  0,
  {},
  [...openings, hole]
);
stoop(h, { steps: 11 });
// The stone wall of the areaway.
box([2.4, 3.9], [0, 1.1], [3.8, 4.05], { tint: 66 });
fence(h, { from: 3.9, to: W, posts: [3.95, 5.1, W - 0.04] });

export const build = (kit: Kit) => house(kit, h, photos);
