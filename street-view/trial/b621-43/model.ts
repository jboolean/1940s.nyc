/** 84 Perry Street (block 621 lot 43). */
import type { Kit } from '../page.ts';
import {
  arc,
  arched,
  block,
  fence,
  house,
  maker,
  type Spot,
} from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6.14;
const TOP = 14.15;
const upper = (px: number, py: number): [number, number] => [
  203 + px / 2.0833,
  0 + py / 2.0833,
];
const lower = (px: number, py: number): [number, number] => [
  203 + px / 2.0833,
  494 + py / 2.0833,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0043',
    start: [-8, 1.6, 18],
    pairs: [
      at(0.52, 12.35, 0, ...upper(276, 350)),
      at(0.52, 10.45, 0, ...upper(275, 583)),
      at(5.62, 10.45, 0, ...upper(653, 748)),
      at(4.52, 12.35, 0, ...upper(595, 527)),
      at(2.52, 9.05, 0, ...upper(450, 835)),
      at(W, 14.3, 0.6, ...upper(728, 382)),
      at(0.52, 2.35, 0, ...lower(282, 615)),
      at(3.62, 5.15, 0, ...lower(522, 272)),
      at(5.07, 5.5, 0, ...lower(628, 262)),
      at(5.85, 0, 4.05, ...lower(1096, 892)),
      at(5.85, 1.05, 4.05, ...lower(1094, 795)),
    ],
    masks: [
      [
        upper(225, 55),
        upper(1300, 55),
        upper(1300, 300),
        upper(860, 160),
        upper(690, 225),
        upper(650, 235),
        upper(645, 90),
        upper(600, 75),
        upper(515, 125),
        upper(515, 235),
        upper(275, 78),
        upper(230, 98),
      ],
      [
        lower(595, 437),
        lower(628, 437),
        lower(645, 500),
        lower(648, 600),
        lower(635, 645),
        lower(595, 640),
        lower(582, 520),
      ],
      [
        lower(318, 995),
        lower(790, 995),
        lower(838, 905),
        lower(890, 995),
        lower(1245, 995),
        lower(1245, 1112),
        lower(318, 1112),
      ],
    ],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

for (const c of [1.07, 3.07, 5.07]) {
  window(c, 0.55, 0.11, [10.45, 12.35, 12.35], -0.2, 120);
  window(c, 0.55, 0.11, [6.85, 9.05, 9.05], -0.2, 110);
  sill(c - 0.67, c + 0.67, 10.42);
  sill(c - 0.67, c + 0.67, 6.82);
}
for (const c of [1.07, 3.07])
  window(c, 0.55, 0.11, [2.35, 5.15, 5.15], -0.2, 80);

// Arched door with its moulded surround.
const hole = arched(4.45, 5.7, 2.2, 5.2, 5.5);
openings.push(hole);
reveal(hole, [-0.3, 0], { tint: 70 });
face(hole, -0.3, { tint: 40 });
box([4.55, 5.6], [2.2, 4.35], [-0.3, -0.25], { tint: 30 });
box([4.55, 5.6], [4.35, 4.45], [-0.3, -0.2], { tint: 55 });
box([4.25, 4.45], [2.2, 5.2], [0, 0.1], { tint: 88 });
box([5.7, 5.9], [2.2, 5.2], [0, 0.1], { tint: 88 });
band([4.25, 5.9], 5.2, 5.55, 0.2, [0, 0.18], { tint: 92 });

// Cornice and brackets.
run(
  [
    [0, 13.0],
    [0.1, 13.05],
    [0.1, 13.2],
    [0.05, 13.25],
    [0.05, 13.7],
    [0.45, 13.8],
    [0.5, 14.0],
    [0.62, 14.1],
    [0.62, 14.3],
    [0, 14.35],
  ],
  [0, W],
  { tint: 66 }
);
for (const x of [0.15, 2.07, 4.07, 5.99])
  run(
    [
      [0, 12.75],
      [0.14, 12.85],
      [0.18, 13.25],
      [0.42, 13.55],
      [0.45, 13.8],
      [0, 13.8],
    ],
    [x - 0.11, x + 0.11],
    { tint: 55 }
  );
// Chimney at the right.
box([4.6, 5.9], [14, 16.8], [-2.2, -1.5], { tint: 90 });
body(h, W, TOP);

// Basement: arched barred windows.
const low: Spot[][] = [];
for (const c of [1.07, 3.07, 5.07]) {
  const o: Spot[] = [
    [c - 0.55, 0.3],
    ...arc(c - 0.55, c + 0.55, 1.35, 1.7),
    [c + 0.55, 0.3],
  ];
  low.push(o);
  reveal(o, [-0.25, 0], { tint: 55 });
  face(o, -0.25, { tint: 34 });
  for (let i = -3; i <= 3; i += 1)
    box(
      [c + i * 0.14 - 0.012, c + i * 0.14 + 0.012],
      [0.3, 1.6],
      [-0.05, -0.02],
      { tint: 24 }
    );
}
face(block([0, W], [0, TOP]), 0, {}, [...openings, ...low]);

// Stone steps with thin iron railings.
const RISE = 2.2 / 12;
box([4.4, 5.85], [0, 2.2], [0, 0.7], { tint: 80 });
for (let i = 1; i < 12; i += 1) {
  const z = 0.7 + (i - 1) * 0.3;
  box([4.4, 5.85], [0, 2.2 - i * RISE], [z, z + 0.3], { tint: 80 });
}
for (const x of [4.45, 5.8]) {
  run(
    [
      [0, 3.12],
      [0.7, 3.12],
      [4.0, 1.05],
      [4.0, 1.0],
      [0.7, 3.06],
      [0, 3.06],
    ],
    [x - 0.025, x + 0.025],
    { tint: 30 }
  );
  for (let z = 0.15; z < 4.0; z += 0.22) {
    const i = Math.max(0, Math.ceil((z - 0.7) / 0.3));
    const top = z < 0.7 ? 3.08 : 3.08 - (z - 0.7) * 0.627;
    box([x - 0.012, x + 0.012], [2.2 - i * RISE, top], [z - 0.012, z + 0.012], {
      tint: 30,
    });
  }
}
fence(h, { from: 0, to: 4.3, posts: [0.04, 1.45, 2.85, 4.26] });

export const build = (kit: Kit) => house(kit, h, photos);
