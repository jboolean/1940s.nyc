/**
 * 27 Bowery (block 289 lot 12) in 1940: brick, four floors, a fire escape of
 * two balconies and a shop for shoes. The photos see it from the corner of
 * Bayard Street only, so what lies behind the iron is plain.
 */
import { balcony, bar, sash, shell, shot, stair } from '../b289-10/row.ts';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';

const W = 7.69;
const LEFT = 8;
const TOP = 14.29;

/** Below the first floor only the nearest photo counts. */
const LOW: [number, number][] = [
  [440, 752],
  [1000, 752],
  [1000, 1100],
  [440, 1100],
];

/** Number 29 before it: the end of its shop cornice, its wall and its roof. */
export const photos = [
  shot('0011', LEFT, [
    [
      [300, 600],
      [408, 690],
      [412, 705],
      [440, 728],
      [420, 762],
      [398, 762],
      [398, 1000],
      [300, 1000],
    ],
    // Its own fire escape, which is built.
    [
      [405, 310],
      [452, 312],
      [490, 505],
      [490, 612],
      [450, 612],
      [380, 482],
      [378, 436],
      [408, 436],
    ],
    // The standpipe and its hose.
    [
      [398, 870],
      [408, 870],
      [412, 945],
      [402, 945],
    ],
  ]),
  shot('0013', LEFT, [
    LOW,
    [
      [440, 620],
      [525, 688],
      [554, 716],
      [554, 730],
      [530, 752],
      [517, 750],
      [517, 1000],
      [400, 1000],
    ],
    [
      [519, 375],
      [552, 375],
      [592, 498],
      [596, 612],
      [560, 612],
      [488, 502],
      [488, 458],
      [530, 458],
    ],
  ]),
  shot('0012', LEFT, [
    LOW,
    [
      [400, 620],
      [488, 690],
      [520, 725],
      [520, 735],
      [495, 752],
      [481, 752],
      [481, 1000],
      [400, 1000],
    ],
    [
      [482, 375],
      [516, 375],
      [556, 500],
      [560, 612],
      [520, 612],
      [452, 502],
      [452, 458],
      [494, 458],
    ],
    [
      [481, 880],
      [490, 880],
      [505, 930],
      [490, 930],
    ],
  ]),
];

const h = maker();
const { box, face, slab, run, reveal } = h;

const bays: Spot[] = [
  [1.1, 2.42],
  [3.6, 4.74],
  [5.98, 7.14],
];
const openings = [
  [5.2, 7.48],
  [8.72, 10.8],
  [11.75, 13.25],
].flatMap((y, floor) =>
  bays.map((x) =>
    sash(h, {
      x,
      y: y as Spot,
      bars: 1,
      look: floor ? { hidden: true, tint: 96 } : { tint: 90 },
    })
  )
);
face(block([0, W], [4.5, 13.7]), 0, { tint: 104 }, openings);
run(
  [
    [0, 13.42],
    [0.07, 13.45],
    [0.08, 13.62],
    [0.04, 13.66],
    [0.04, 13.78],
    [0.2, 13.86],
    [0.22, 13.98],
    [0.36, 14.06],
    [0.38, 14.22],
    [0, 14.29],
  ],
  [0, W],
  { tint: 72, sky: 190 }
);
for (let x = 0.12; x < W - 0.15; x += 0.36)
  box([x, x + 0.14], [13.68, 13.86], [0.04, 0.17], { tint: 60, sky: 190 });
shell(h, W, [0, TOP - 0.1], 10, { hidden: true, tint: 96 });

// The lower balcony also serves a window of number 29.
balcony(h, { x: [-2.7, 6.65], y: 8.5, out: 0.93, rail: 0.8 });
balcony(h, { x: [-0.3, 6.5], y: 11.5, out: 0.9, rail: 0.75, gap: [3.6, 5.2] });
stair(h, [2.6, 8.5], [5, 11.5]);

// The shop: a pale sign board, small panes, two show windows, a door.
run(
  [
    [0, 3.96],
    [0.1, 3.98],
    [0.1, 4.44],
    [0.2, 4.48],
    [0.26, 4.58],
    [0.26, 4.66],
    [0, 4.74],
  ],
  [0, W],
  { tint: 150 }
);
const END = 6.86;
box([0.012, 0.36], [0, 3.98], [-0.2, 0.04], { tint: 140 });
box([END, END + 0.16], [0, 3.98], [-0.2, 0.04], { tint: 140 });
face(block([0.24, END], [3.24, 3.98]), -0.05, { tint: 120 });
box([0.24, END], [3.12, 3.25], [-0.1, 0.05], { tint: 120 });
box([0.24, END], [3.9, 3.98], [-0.05, 0.03], { tint: 120 });
for (const x of [1.18, 2.05, 3.2, 4.2, 5.3, 6.05])
  box([x - 0.035, x + 0.035], [3.25, 3.9], [-0.05, 0.015], { tint: 140 });
// The photos see the glass almost along it: dark panes, and on them only the
// paper and the white band that can be told apart.
for (const [x0, x1] of [
  [0.36, 2.2],
  [2.2, 4.19],
  [4.26, 5.6],
  [5.6, END],
] as Spot[])
  for (const y of [
    [0.93, 1.5],
    [1.5, 2.1],
    [2.1, 2.7],
    [2.7, 3.14],
  ] as Spot[])
    face(block([x0, x1], y), -0.08, { hidden: true, tint: 50 });
box([0.55, 2.02], [2.64, 3.1], [-0.08, -0.06], { tint: 190 });
box([2.2, 4.17], [2.72, 2.98], [-0.08, -0.06], { tint: 120 });
box([4.26, END], [2.72, 2.98], [-0.08, -0.06], { tint: 120 });
box([2.17, 2.21], [0.93, 3.14], [-0.08, -0.03], { hidden: true, tint: 120 });
box([4.19, 4.26], [0.93, 3.14], [-0.08, 0], { tint: 170 });
run(
  [
    [-0.1, 0.8],
    [0.07, 0.82],
    [0.09, 0.9],
    [-0.1, 0.94],
  ],
  [0.2, END + 0.04],
  { tint: 170 }
);
for (const [x0, x1] of [
  [0.36, 2.5],
  [2.5, 4.7],
  [4.7, END],
] as Spot[]) {
  box([x0, x1], [0, 0.82], [-0.1, 0], { hidden: true, tint: 58 });
  box([x0 + 0.15, x1 - 0.15], [0.16, 0.68], [0, 0.015], {
    hidden: true,
    tint: 66,
  });
}
// The door to the floors above.
const door: Spot = [END + 0.16, W - 0.08];
reveal(block(door, [0.12, 3.6]).reverse(), [-0.45, -0.19], {
  hidden: true,
  tint: 48,
});
face(block(door, [0.12, 3.6]), -0.45, { hidden: true, tint: 34 });
slab(
  block([door[0] + 0.06, door[1] - 0.06], [0.12, 2.5]),
  [-0.45, -0.4],
  { hidden: true, tint: 56 },
  [block([door[0] + 0.2, door[1] - 0.2], [1.05, 2.35])]
);
box(door, [2.54, 2.62], [-0.45, -0.36], { hidden: true, tint: 64 });
box(door, [0, 0.12], [-0.45, 0.1], { hidden: true, tint: 120 });
face(block(door, [3.6, 3.98]), 0.02, { hidden: true, tint: 70 });
box([W - 0.08, W - 0.012], [0, 3.98], [-0.45, 0.03], {
  hidden: true,
  tint: 78,
});
// The rain pipe between this house and number 29.
bar(h, [0.06, 1.4, 0.09], [0.06, 4, 0.09], 0.09, { hidden: true, tint: 150 });
bar(h, [0.06, 4.7, 0.07], [0.06, 12.6, 0.07], 0.1, { hidden: true, tint: 66 });

export const build = (kit: Kit) => house(kit, h, photos);
