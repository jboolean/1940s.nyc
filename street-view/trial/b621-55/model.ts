/** 60 Perry Street (block 621 lot 55): no stoop, a balustraded balcony over the door. */
import type { Kit } from '../page.ts';
import { block, fence, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, course } from '../row.ts';

const W = 6.16;
const TOP = 13.6;
const upper = (px: number, py: number): [number, number] => [
  151 + px / 2.8791,
  0 + py / 2.8791,
];
const lower = (px: number, py: number): [number, number] => [
  151 + px / 2.8791,
  481 + py / 2.8791,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0054',
    start: [-8, 1.6, 17],
    pairs: [
      at(1.43, 12.1, 0, ...upper(305, 298)),
      at(1.43, 10.37, 0, ...upper(306, 632)),
      at(5.05, 12.1, 0, ...upper(687, 466)),
      at(5.05, 10.37, 0, ...upper(688, 764)),
      at(1.43, 8.97, 0, ...upper(317, 894)),
      at(1.43, 7.0, 0, ...upper(319, 1272)),
      at(5.05, 7.0, 0, ...upper(703, 1360)),
      at(5.05, 3.07, 0, ...lower(718, 668)),
      at(3.99, 3.07, 0, ...lower(597, 665)),
      at(0.0, 4.1, 0.5, ...lower(182, 442)),
      at(2.8, 4.1, 0.5, ...lower(522, 480)),
      at(2.6, 2.9, 0.28, ...lower(515, 700)),
    ],
    masks: [
      [upper(0, 0), upper(927, 0), upper(927, 68), upper(0, 75)],
      [
        upper(775, 68),
        upper(927, 68),
        upper(927, 235),
        upper(835, 180),
        upper(785, 195),
        upper(820, 100),
      ],
      [
        lower(0, 1045),
        lower(345, 1040),
        lower(360, 1000),
        lower(378, 1040),
        lower(465, 1040),
        lower(480, 1285),
        lower(0, 1300),
      ],
      [lower(625, 1375), lower(927, 1375), lower(927, 1500), lower(625, 1500)],
      [lower(0, 1330), lower(60, 1370), lower(150, 1500), lower(0, 1500)],
    ],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

/** A flat bracketed lintel. */
const lintel = (c: number, y: number) => {
  box([c - 0.72, c + 0.72], [y, y + 0.22], [0, 0.05], { tint: 80 });
  run(
    [
      [0, y + 0.22],
      [0.12, y + 0.25],
      [0.22, y + 0.34],
      [0.24, y + 0.46],
      [0, y + 0.5],
    ],
    [c - 0.92, c + 0.92],
    { tint: 70 }
  );
};

for (const c of [1.96, 4.52]) {
  for (const [foot, top] of [
    [10.37, 12.1],
    [7.0, 8.97],
  ] as const) {
    window(c, 0.53, 0.09, [foot, top, top], -0.18, 120);
    sill(c - 0.72, c + 0.72, foot);
    lintel(c, top + 0.08);
  }
  const foot = c < 3 ? 3.3 : 3.07;
  window(c, 0.53, 0.09, [foot, 5.3, 5.5], -0.18, 110);
  band([c - 0.72, c + 0.72], 5.45, 5.68, 0.14, [0, 0.1], { tint: 80 });
  band([c - 0.92, c + 0.92], 5.6, 5.85, 0.14, [0, 0.24], { tint: 72 });
}
sill(3.8, 5.25, 3.07);
course(h, [2.85, W], 2.85, 0.04);

// The balcony: slab, brackets, balusters and rail.
box([0, 2.8], [2.9, 3.12], [0, 0.45], { tint: 90 });
box([0, 2.85], [3.12, 3.3], [0, 0.5], { tint: 96 });
box([0, 2.8], [3.94, 4.1], [0.3, 0.5], { tint: 94 });
for (let x = 0.17; x < 2.75; x += 0.4) {
  box([x - 0.05, x + 0.05], [3.3, 3.94], [0.34, 0.45], { tint: 84 });
  box([x - 0.1, x + 0.1], [3.4, 3.62], [0.31, 0.48], { tint: 84 });
}
for (const x of [0.12, 2.4])
  box([x, x + 0.22], [2.35, 2.9], [0, 0.28], { tint: 80 });

// The door and its frame.
const door = block([0.6, 2.3], [0.1, 2.55]);
openings.push(door);
reveal(door, [-0.35, 0], { tint: 56 });
face(door, -0.35, { tint: 32 });
for (const x of [0.3, 2.3])
  box([x, x + 0.3], [0, 2.9], [0, 0.12], { tint: 76 });

// The basement window behind the iron fence.
const hole: Spot[] = [
  [5.05, 0.4],
  [3.95, 0.4],
  [3.95, 1.82],
  [4.5, 1.98],
  [5.05, 1.82],
];
openings.push(hole);
reveal(hole, [-0.25, 0], { tint: 50 });
face(hole, -0.25, { tint: 70 });
face(block([0, W], [0, TOP]), 0, {}, openings);
fence(h, { from: 3.0, to: W - 0.04, out: 0.9, posts: [3.03, 4.5, W - 0.07] });

// The cornice.
run(
  [
    [-0.5, 13.0],
    [0, 13.0],
    [0.08, 13.06],
    [0.08, 13.3],
    [0.04, 13.35],
    [0.04, 13.9],
    [0.2, 13.96],
    [0.24, 14.08],
    [0.5, 14.12],
    [0.55, 14.4],
    [-0.5, 14.45],
  ],
  [0, W],
  { tint: 62, sky: 170 }
);
for (const x of [0.02, 2.0, 3.95, W - 0.24])
  run(
    [
      [0.04, 13.1],
      [0.12, 13.14],
      [0.18, 13.5],
      [0.45, 13.9],
      [0.48, 14.12],
      [0.04, 14.12],
    ],
    [x, x + 0.22],
    { tint: 66 }
  );
for (let x = 0.4; x < W - 0.4; x += 0.28)
  box([x, x + 0.13], [13.92, 14.1], [0.04, 0.36], { tint: 56 });
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
