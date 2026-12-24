/**
 * 78 Perry Street (block 621 lot 46): the same height and cornice as 74, but
 * stripped: no hoods, no stoop, the door at the street, a tall iron fence.
 */
import type { Kit } from '../page.ts';
import { block, fence, house, maker, type Spot } from '../parts.ts';
import { shot } from './cameras.ts';
import { tallCornice } from './helpers.ts';
import { body, course } from '../row.ts';

const W = 6;
const TOP = 15;

// Not _0048: it sees this front too aslant. The stoop of 76 stands before it.
export const photos = [
  shot('0046', 46, [
    [
      [325, 690],
      [430, 765],
      [470, 765],
      [500, 780],
      [500, 870],
      [325, 870],
    ],
  ]),
];

const h = maker();
const { openings, box, reveal, face, window, sill } = h;

for (const centre of [1.1, 2.98, 4.84]) {
  for (const [foot, spring, top] of [
    [10.95, 12.8, 13.02],
    [7.3, 9.3, 9.52],
  ] as const) {
    window(centre, 0.52, 0.09, [foot, spring, top], -0.18, 110);
    sill(centre - 0.68, centre + 0.68, foot - 0.02);
  }
}
for (const centre of [1.28, 3.14, 5.0])
  window(centre, 0.48, 0.1, [3.25, 5.65, 5.9], -0.15, 90);
course(h, [0, W], 3.2, 0.11);
tallCornice(h, W);
body(h, W, TOP);

// Basement: a door with a plain lintel, two low arched windows.
const low: Spot[][] = [];
for (const [x0, x1, foot, spring, top, bars] of [
  [1.15, 2.35, 0.05, 2.15, 2.18, false],
  [3.05, 3.95, 0.7, 1.85, 2.08, true],
  [4.9, 5.75, 0.7, 1.85, 2.08, true],
] as const) {
  const centre = (x0 + x1) / 2;
  const hole: Spot[] = [
    [x1, foot],
    [x0, foot],
    [x0, spring],
    [centre, top],
    [x1, spring],
  ];
  low.push(hole);
  reveal(hole, [-0.3, 0], { twin: centre, tint: 46 });
  face(hole, -0.3, { twin: centre, tint: 28 });
  if (bars)
    for (let x = x0 + 0.08; x < x1; x += 0.13)
      box([x - 0.01, x + 0.01], [foot, spring], [-0.05, -0.02], {
        hidden: true,
        tint: 24,
      });
}
box([0.95, 2.55], [2.25, 2.45], [0, 0.14], { tint: 86 });
// The photo shows the fence here: plain stone.
face(block([0, W], [0, 2.9]), 0, { hidden: true, tint: 72 }, low);
face(block([0, W], [2.9, 3.05]), 0, { tint: 82 });
face(block([0, W], [3.05, TOP]), 0, {}, openings);
fence(h, { from: 0.04, to: 1.1, out: 1.3 });
fence(h, {
  from: 2.4,
  to: W - 0.04,
  out: 1.3,
  posts: [2.43, 3.6, 4.8, W - 0.07],
});

export const build = (kit: Kit) => house(kit, h, photos);
