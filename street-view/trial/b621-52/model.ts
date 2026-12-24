/** 66 Perry Street (block 621 lot 52). */
import type { Kit } from '../page.ts';
import { arc, door, fence, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { tallCornice } from '../b621-46/helpers.ts';
import { at, body } from '../row.ts';

const W = 6.08;
const TOP = 15;
const BAYS = [1.0, 3.03, 5.06];

const upper = (px: number, py: number): [number, number] => [
  178 + px / 2.7829,
  132 + py / 2.7829,
];
const lower = (px: number, py: number): [number, number] => [
  178 + px / 2.7778,
  631 + py / 2.7778,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0052',
    start: [8, 1.6, 17],
    pairs: [
      at(0, 15.2, 0.62, ...upper(295, 148)),
      at(W, 15.2, 0.62, ...upper(932, 500)),
      at(0.46, 11.05, 0, ...upper(304, 805)),
      at(5.6, 11.05, 0, ...upper(828, 1007)),
      at(1.0, 13.15, 0, ...upper(366, 530)),
      at(5.06, 13.15, 0, ...upper(785, 737)),
      at(0.46, 7.37, 0, ...upper(308, 1385)),
      at(5.06, 9.62, 0, ...upper(790, 1200)),
      at(1.2, 6.02, 0, ...lower(375, 240)),
      at(3.19, 6.0, 0, ...lower(604, 300)),
      at(5.11, 6.0, 0, ...lower(808, 330)),
      at(0.02, 1.52, 4.11, ...lower(765, 950)),
      at(2.41, 1.52, 4.11, ...lower(1045, 940)),
    ],
    masks: [
      [
        upper(0, 0),
        upper(1282, 0),
        upper(1282, 560),
        upper(945, 500),
        upper(930, 480),
        upper(295, 145),
        upper(232, 178),
        upper(225, 130),
        upper(0, 0),
      ],
      [
        lower(110, 1295),
        lower(765, 1320),
        lower(835, 1200),
        lower(900, 1325),
        lower(1280, 1350),
        lower(1280, 1500),
        lower(110, 1500),
      ],
      [lower(0, 995), lower(125, 1135), lower(100, 1500), lower(0, 1500)],
    ],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

for (const centre of BAYS) {
  const x: Spot = [centre - 0.76, centre + 0.76];
  window(centre, 0.54, 0.13, [11.05, 12.93, 13.15], -0.2, 120);
  window(centre, 0.54, 0.13, [7.37, 9.4, 9.62], -0.2, 100);
  sill(...x, 11.02);
  sill(...x, 7.34);
  for (const y of [13.22, 9.68])
    band([centre - 0.7, centre + 0.7], y - 0.25, y + 0.08, 0.11, [0, 0.13], {
      twin: centre,
      tint: 70,
    });
}
for (const [centre, x0, x1] of [
  [3.19, 2.45, 3.93],
  [5.11, 4.37, 5.85],
] as const) {
  window(centre, 0.52, 0.13, [3.22, 5.72, 6.0], -0.15, 90);
  band([x0, x1], 5.82, 6.14, 0.12, [0, 0.12], { twin: centre, tint: 74 });
}
run(
  [
    [0, 3.02],
    [0.06, 3.04],
    [0.08, 3.12],
    [0.12, 3.14],
    [0.12, 3.22],
    [0, 3.24],
  ],
  [2.4, W],
  { tint: 72, sky: 105 }
);
door(h);
tallCornice(h, W);
body(h, W, TOP);

// The basement under the stoop: two barred windows.
const low: Spot[][] = [];
for (const centre of [3.4, 5.1]) {
  const hole: Spot[] = [
    [centre - 0.48, 0.7],
    [centre - 0.48, 2.15],
    [centre + 0.48, 2.15],
    [centre + 0.48, 0.7],
  ];
  low.push(hole);
  const look = { hidden: true, tint: 50 };
  reveal(hole, [-0.2, 0.05], look);
  face(hole, -0.2, { hidden: true, tint: 36 });
  for (let i = -3; i <= 3; i += 1)
    box(
      [centre + i * 0.13 - 0.012, centre + i * 0.13 + 0.012],
      [0.7, 2.15],
      [0.02, 0.045],
      { hidden: true, tint: 24 }
    );
}
face(
  [
    [0, 0],
    [2.06, 0],
    [2.06, 2.26],
    [0, 2.26],
  ],
  0,
  { hidden: true, tint: 76 }
);
face(
  [
    [2.06, 0],
    [W, 0],
    [W, 3.05],
    [2.06, 3.05],
  ],
  0,
  { hidden: true, tint: 80 },
  low
);
face(
  [
    [0, 2.26],
    [0.45, 2.26],
    ...arc(0.45, 1.93, 5.28, 6.02),
    [1.93, 2.26],
    [2.06, 2.26],
    [2.06, 3.05],
    [W, 3.05],
    [W, TOP],
    [0, TOP],
  ],
  0,
  {},
  openings
);
stoop(h);
fence(h, { from: 2.63, to: W, posts: [2.66, 3.7, 4.8, W - 0.04] });

export const build = (kit: Kit) => house(kit, h, photos);
