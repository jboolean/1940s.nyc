/** Block 1415 lot 19: a brownstone, its two lower floors replaced by a projecting brick laundry front. */
import type { Kit } from '../page.ts';
import { block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from './../page.ts';

const W = 6.1;
const TOP = 12.1;
const seen = (px: number, py: number): [number, number] => [228 + px / 1.7182, 380 + py / 1.7182];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01415_0019',
    start: [4.4, 0.6, 20.8],
    pairs: [
      at(0, 0, 0, 288, 1168),
      at(0, 12.1, 0, 344, 450),
      at(6.1, 12.1, 0, 680, 450),
      at(6.1, 0, 0, 689, 1173),
    ],
    masks: [
      // sky
      [seen(180, -20), seen(900, -20), seen(900, 30), seen(230, 15)],
      // board and its post
      [seen(196, 1352), seen(408, 1352), seen(410, 1290), seen(432, 1280), seen(455, 1295), seen(455, 1358), seen(650, 1364), seen(650, 1462), seen(196, 1448)],
      // trash can
      [seen(733, 1303), seen(786, 1303), seen(786, 1388), seen(736, 1388)],
    ],
    levels: [5, 212],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sash, sill, slab } = h;

// Upper floors: three windows each, with moulded frames, cornice hoods and sills.
for (const [foot, top, sills] of [
  [9.65, 11.25, true],
  [6.35, 8.3, false],
] as const) {
  for (const c of [1.3, 3.15, 5.05]) {
    window(c, 0.38, 0.07, [foot, top, top], -0.18, 110);
    for (const s of [-1, 1])
      box([c + s * 0.49 - 0.11, c + s * 0.49 + 0.11], [foot, top + 0.16], [0, 0.07], {});
    box([c - 0.6, c + 0.6], [top, top + 0.2], [0, 0.1], {});
    box([c - 0.64, c + 0.64], [top + 0.2, top + 0.34], [0, 0.11], {});
    box([c - 0.69, c + 0.69], [top + 0.34, top + 0.46], [0, 0.2], {});
    if (sills) {
      sill(c - 0.65, c + 0.65, foot - 0.02);
      for (const s of [-1, 1])
        box([c + s * 0.5 - 0.07, c + s * 0.5 + 0.07], [foot - 0.3, foot - 0.12], [0, 0.1], {});
    }
  }
}

// Cornice: frieze, brackets, dentils, crown.
box([0, W], [12.1, 12.55], [0, 0.08], {});
box([0, W], [12.95, 13.1], [0, 0.45], {});
run(
  [
    [0, 13.1],
    [0.48, 13.1],
    [0.6, 13.22],
    [0, 13.22],
  ],
  [0, W],
  {},
);
for (let i = 0; i < 7; i++) {
  const x = 0.3 + i * 0.915;
  for (const d of [-0.11, 0.11])
    run(
      [
        [0.08, 12.2],
        [0.18, 12.2],
        [0.42, 12.75],
        [0.42, 12.95],
        [0.08, 12.95],
      ],
      [x + d - 0.065, x + d + 0.065],
      {},
    );
}
for (let x = 0.62; x < W - 0.2; x += 0.228)
  if (Math.abs(((x - 0.3) % 0.915) - 0.457) < 0.25)
    box([x, x + 0.11], [12.72, 12.95], [0.08, 0.24], {});

// The projecting brick front.
const D = 0.6;
const FH = 6.0;
const big = block([0.5, 5.65], [3.2, 5.35]);
const doorL = block([0.45, 1.6], [0.02, 2.5]);
const shop = block([1.7, 4.35], [0.4, 2.5]);
const doorR = block([4.4, 5.6], [0.02, 2.5]);
face(block([0, W], [0, FH]), D, {}, [big, doorL, shop, doorR]);
box([0, 0.01], [0, FH], [0, D], { tint: 55 });
box([W - 0.01, W], [0, FH], [0, D], { tint: 55 });
box([0, W], [FH - 0.02, FH], [0, D], { tint: 80 });
box([0, W], [FH - 0.1, FH + 0.03], [D, D + 0.05], {});
// diamonds in the brick
for (const c of [1.1, 3.1, 5.1])
  slab(
    [
      [c - 0.22, 5.62],
      [c, 5.4],
      [c + 0.22, 5.62],
      [c, 5.84],
    ],
    [D, D + 0.025],
    {},
  );
// soldier course and sill of the wide window
box([0.45, 5.7], [5.35, 5.55], [D, D + 0.02], {});
box([0.45, 5.7], [3.08, 3.2], [D, D + 0.08], {});

// Wide second-floor window: three lights.
reveal(big, [D - 0.2, D], { tint: 50 });
face(big, D - 0.2, {});
for (const x of [0.52, 1.73, 4.37, 5.63])
  box([x - 0.035, x + 0.035], [3.2, 5.35], [D - 0.2, D - 0.14], {});
for (const y of [3.23, 5.32]) box([0.5, 5.65], [y - 0.03, y + 0.03], [D - 0.2, D - 0.15], {});

// Doors, deep set; shop window.
for (const d of [doorL, doorR]) {
  reveal(d, [D - 0.35, D], { tint: 35 });
  face(d, D - 0.35, {});
}
reveal(shop, [D - 0.15, D], { tint: 40 });
face(shop, D - 0.15, {});
box([1.65, 4.4], [0.32, 0.42], [D, D + 0.07], {});
for (const x of [1.7, 4.35]) box([x - 0.05, x + 0.05], [0.4, 2.5], [D - 0.15, D + 0.02], {});

// Signs.
box([1.82, 4.32], [2.55, 3.2], [D, D + 0.14], {});
box([0.12, 0.18], [2.7, 3.55], [D, D + 0.5], { tint: 190 });

body(h, W, 13.1);
face(block([0, W], [0, 13.1]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
