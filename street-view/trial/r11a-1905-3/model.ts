/** 2007: brownstone over a projecting two-storey shopfront. */
import type { Kit } from '../page.ts';
import { block, house, maker } from '../parts.ts';
import type { Photo } from './cameras.ts';
import { at, body, course } from '../row.ts';

const W = 5.2;
const TOP = 14.8;

const seen = (px: number, py: number): [number, number] => [323 + px / 2.0576, 357 + py / 2.0576];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01905_0003',
    start: [6.3, 2, 35.4],
    pairs: [
      at(0, 0, 0, 383, 1006),
      at(0, 14.8, 0, 383, 437),
      at(5.2, 14.8, 0, 589, 427),
      at(5.2, 0, 0, 592, 1006),
    ],
    masks: [
      // sky
      [seen(0, 0), seen(676, 0), seen(676, 85), seen(532, 94), seen(532, 120), seen(125, 153), seen(125, 128), seen(0, 128)],
      // fire escape: balcony, stair, ladder hoops
      [seen(167, 390), seen(322, 396), seen(322, 412), seen(167, 408)],
      [seen(252, 462), seen(276, 462), seen(402, 705), seen(375, 708)],
      // board and cone
      [seen(0, 1385), seen(350, 1385), seen(382, 1332), seen(415, 1385), seen(676, 1380), seen(676, 1500), seen(0, 1500)],
    ],
    levels: [18, 209],
  },
];

const h = maker();
const { openings, box, reveal, face, window, sill, run, slab } = h;

// Upper two floors: two windows each.
for (const centre of [1.72, 3.57]) {
  for (const [foot, top] of [
    [10.9, 13.0],
    [7.6, 9.5],
  ] as const) {
    window(centre, 0.47, 0.08, [foot, top, top], -0.18, 120);
    // stone surround and hood
    for (const s of [-1, 1])
      box([centre + s * 0.47 + (s < 0 ? -0.17 : 0), centre + s * 0.47 + (s < 0 ? 0 : 0.17)], [foot, top + 0.15], [0, 0.07], {});
    box([centre - 0.7, centre + 0.7], [top + 0.15, top + 0.32], [0, 0.12], {});
    box([centre - 0.82, centre + 0.82], [top + 0.32, top + 0.47], [0, 0.22], {});
  }
}
sill(0.02, W - 0.02, 10.88);
sill(1.05, 4.25, 7.58);

// Parapet cornice with its row of little pointed arches.
box([0, W], [13.95, 14.05], [0, 0.08], {});
for (let i = 0; i < 13; i++) {
  const x = 0.04 + i * 0.394;
  slab(
    [[x, 14.05], [x + 0.08, 14.05], [x + 0.197, 14.25], [x + 0.31, 14.05], [x + 0.394, 14.05], [x + 0.394, 14.38], [x, 14.38]],
    [0, 0.12],
    {},
  );
}
box([0, W], [14.38, 14.55], [0, 0.2], {});
box([0, W], [14.55, TOP], [0, 0.12], {});

// Projecting shopfront: upper storey, its cornices and the ground floor.
const F = 0.55;
const upper = [block([0.02, 0.77], [3.8, 6.4]), block([0.87, 3.57], [3.8, 6.4]), block([3.72, 4.9], [3.8, 6.4])];
for (const o of upper) {
  reveal(o, [F - 0.15, F], { tint: 70 });
  face(o, F - 0.15, {});
}
face(block([0, W], [3.45, 6.65]), F, {}, upper);
for (const x of [0, W]) run([[0, 2.85], [F, 2.85], [F, 7.1], [0, 7.1]], x === 0 ? [0, 0.02] : [W - 0.02, W], { tint: 80 });
// cornice between storeys and the one on top
box([0, W], [2.95, 3.2], [0, F + 0.1], {});
box([0, W], [3.2, 3.45], [0, F + 0.22], {});
box([0, W], [6.65, 6.85], [0, F + 0.08], {});
box([0, W], [6.85, 7.1], [0, F + 0.2], {});

// Ground floor: door at left, shop window.
const door = block([0.1, 0.8], [0.05, 2.75]);
reveal(door, [F - 0.5, F], { tint: 50 });
face(door, F - 0.5, {});
const shop = block([0.85, 5.1], [0.35, 2.85]);
reveal(shop, [F - 0.15, F], { tint: 90 });
face(shop, F - 0.15, {});
face(block([0, W], [0, 2.95]), F, {}, [door, shop]);

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

// Fire escape: balcony at the third floor, stair to the second.
const iron = { hidden: true, tint: 45 };
box([0.5, 2.45], [10.8, 10.86], [0, 0.8], iron);
box([0.5, 2.45], [11.78, 11.82], [0.77, 0.8], iron);
for (let x = 0.5; x <= 2.46; x += 0.243) box([x - 0.01, x + 0.01], [10.86, 11.8], [0.77, 0.8], iron);
for (const x of [0.5, 2.45]) box([x - 0.015, x + 0.015], [11.78, 11.82], [0, 0.8], iron);
for (const z of [0.3, 0.72])
  slab([[1.55, 10.84], [1.7, 10.84], [3.4, 7.6], [3.25, 7.6]], [z, z + 0.04], iron);
for (let i = 1; i < 12; i++) {
  const x = 1.55 + (i * 1.7) / 12;
  const y = 10.84 - (i * 3.24) / 12;
  box([x, x + 0.18], [y - 0.02, y], [0.3, 0.76], iron);
}
box([2.7, 4.0], [7.55, 7.6], [0, 0.8], iron);
// ladder to the roof
for (const x of [0.75, 1.35]) box([x - 0.012, x + 0.012], [11.8, 15.5], [0.25, 0.28], iron);

export const build = (kit: Kit) => house(kit, h, photos);
