/** 7 Avenue front of a corner brownstone with a stationery shop. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Photo } from '../parts.ts';
import { at, body, course } from '../row.ts';

const W = 5.5;
const TOP = 13.1;

const seen = (px: number, py: number): [number, number] => [280 + px / 2.3585, 510 + py / 2.3585];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01905_0001',
    start: [28.5, 1.7, 29.6],
    pairs: [
      at(0, 0, 0, 340, 1062),
      at(0, 13.1, 0, 342, 615),
      at(5.5, 13.1, 0, 490, 580),
      at(5.5, 0, 0, 491, 1066),
    ],
    masks: [
      // sky
      [seen(0, 0), seen(639, 0), seen(639, 200), seen(500, 145), seen(143, 237), seen(0, 285)],
      // lamp post
      [seen(0, 590), seen(30, 600), seen(22, 1370), seen(0, 1370)],
      // board
      [seen(92, 1400), seen(550, 1390), seen(585, 1325), seen(639, 1390), seen(639, 1500), seen(92, 1500)],
    ],
    levels: [12, 184],
  },
];

const h = maker();
const { openings, box, reveal, face, window, run } = h;

// Upper floors: two hooded windows each.
for (const centre of [1.55, 3.7]) {
  for (const [foot, top, hood] of [
    [9.3, 11.35, 11.55],
    [6.1, 8.25, 8.45],
  ] as const) {
    window(centre, 0.48, 0.09, [foot, top, top], -0.18, 120);
    // architrave and hood
    for (const s of [-1, 1])
      box([centre + s * 0.55 - 0.07, centre + s * 0.55 + 0.07], [foot, top + 0.1], [0, 0.07], {});
    box([centre - 0.68, centre + 0.68], [top + 0.08, hood], [0, 0.1], {});
    box([centre - 0.9, centre + 0.9], [hood, hood + 0.2], [0, 0.28], {});
  }
}
course(h, [0, W], 9.15, 0.12);
course(h, [0, W], 5.95, 0.12);

// Second floor: one wide three-part window.
const wide = block([0.8, 4.5], [3.15, 5.2]);
openings.push(wide);
reveal(wide, [-0.22, 0], {});
face(wide, -0.22, {});
for (const x of [2.05, 3.3]) box([x - 0.07, x + 0.07], [3.15, 5.2], [-0.22, -0.08], {});
box([0.75, 4.55], [3.05, 3.17], [0, 0.14], {});
box([0.45, 4.85], [5.25, 5.55], [0, 0.14], {});
box([0.2, 4.95], [5.55, 5.8], [0, 0.34], {});
for (const x of [0.55, 4.7]) box([x - 0.12, x + 0.12], [4.85, 5.3], [0, 0.2], {});

// Sign, shop and awning.
box([0, 4.7], [2.65, 3.02], [0, 0.18], {});
const shop = block([0.9, 4.45], [0.1, 2.4]);
openings.push(shop);
reveal(shop, [-0.4, 0], {});
face(shop, -0.4, {});
box([0.9, 3.2], [0.1, 0.55], [-0.4, -0.05], {});
run([[0, 2.55], [0.75, 2.2], [0.75, 2.02], [0.7, 2.02], [0.7, 2.18], [0, 2.5]], [0.35, 4.15], {});
// Cooler box before the shop, and the stand at the corner.
box([0.2, 1.85], [0, 0.85], [0.35, 0.8], {});
box([4.5, 5.5], [0, 1.45], [0, 0.25], {});

// Cornice.
box([0, W], [12.15, 12.3], [0, 0.12], {});
box([0, W], [12.3, 12.82], [0, 0.07], {});
for (const x of [0.12, 0.5, 2.6, 2.95, 4.95, 5.35])
  box([x - 0.08, x + 0.08], [12.3, 12.82], [0, 0.2], {});
for (const [a, b] of [[0.75, 2.4], [3.15, 4.75]] as const)
  box([a, b], [12.4, 12.7], [0, 0.13], {});
box([0, W], [12.82, 12.95], [0, 0.3], {});
box([0, W], [12.95, TOP], [0, 0.45], {});

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
