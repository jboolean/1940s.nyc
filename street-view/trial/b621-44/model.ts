/** 80-82 Perry Street (block 621 lot 44): ornate brick, porch, stepped gable. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 12.45;
const TOP = 18.02;
const seen = (px: number, py: number): [number, number] => [
  259 + px / 1.5625,
  0 + py / 1.5625,
];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0044',
    start: [-28.3, 1.1, 13.9],
    pairs: [
      at(0, 0, 0, 347, 880),
      at(0, 18.1, 0, 319, 26),
      at(12.45, 18.1, 0, 519, 232),
      at(12.45, 0, 0, 538, 860),
    ],
    masks: [
      // 78: its cornice.
      [
        seen(-5, 250),
        seen(92, 318),
        seen(145, 370),
        seen(133, 402),
        seen(114, 434),
        seen(-5, 360),
      ],
      // The fences, the washing, ashcans and hydrant.
      [
        seen(-5, 1255),
        seen(168, 1262),
        seen(172, 1287),
        seen(348, 1286),
        seen(530, 1286),
        seen(530, 1420),
        seen(-5, 1440),
      ],
    ],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const BAY: Spot = [4.76, 8.08];
const PORCH: Spot = [4.75, 7.85];
const OUT = 0.12;
const DEEP = -0.1;
const FRONT = 0.35;
const bayHoles: Spot[][] = [];
const panelHoles: Spot[][] = [];
const greys = { glass: 60, wood: 95, blind: 160, shade: 0.45 };

/** A hole whose upper corners are corbelled in. */
const corbelled = ([a, b]: Spot, [low, top]: Spot, cut = 0.1): Spot[] => [
  [a, low],
  [a, top - 0.25],
  [a + cut, top - 0.12],
  [a + cut, top],
  [b - cut, top],
  [b - cut, top - 0.12],
  [b, top - 0.25],
  [b, low],
];
/** A hole that ends in three small arches. */
const scalloped = ([a, b]: Spot, [low, top]: Spot): Spot[] => {
  const wide = (b - a) / 3;
  const r = wide / 2 - 0.03;
  const foot = top - r - 0.14;
  const out: Spot[] = [[a, low]];
  for (const n of [0, 1, 2]) {
    const mid = a + (n + 0.5) * wide;
    out.push([n ? mid - r : a, foot]);
    for (let k = 0; k <= 8; k++) {
      const turn = Math.PI * (1 - k / 8);
      out.push([mid + r * Math.cos(turn), top - r + r * Math.sin(turn)]);
    }
    out.push([n < 2 ? mid + r : b, foot]);
  }
  out.push([b, low]);
  return out;
};

// Second floor.
const second: Spot[] = [
  [1.06, 2.31],
  [2.98, 4.25],
  [5.82, 6.9],
  [8.46, 9.72],
  [10.3, 11.55],
];
for (const [i, x] of second.entries()) {
  const hole = corbelled(x, [4.47, 6.5], i === 2 ? 0.01 : 0.1);
  openings.push(hole);
  reveal(hole, [-0.27, 0], {});
  sash(x, [4.47, 6.5], -0.27, greys);
}
// Third and fourth floor: the side windows lie in sunken panels.
const middle: Spot[] = [
  [1.1, 2.33],
  [3.02, 4.28],
  [5.78, 6.98],
  [8.53, 9.7],
  [10.38, 11.55],
];
for (const [i, x] of middle.entries()) {
  const wall = i === 2 ? 0 : DEEP;
  for (const y of [
    [7.6, 9.8],
    [10.93, 12.8],
  ] as Spot[]) {
    const hole = corbelled(x, y);
    (i === 2 ? openings : panelHoles).push(hole);
    reveal(hole, [wall - 0.27, wall], {});
    sash(x, y, wall - 0.27, greys);
  }
  box([x[0] - 0.05, x[1] + 0.05], [10.8, 10.93], [wall, wall + 0.08], {});
}
for (const x of [
  [0.8, 4.5],
  [8.1, 11.85],
] as Spot[]) {
  const hole = block(x, [7.5, 13.38]).reverse();
  openings.push(hole);
  reveal(hole, [DEEP, 0], {});
  face(
    block(x, [7.5, 13.38]),
    DEEP,
    {},
    panelHoles.filter((p) => p[0][0] > x[0] && p[0][0] < x[1])
  );
}
// Top floor, each window under three small arches.
const top: Spot[] = [
  [1.1, 2.4],
  [3.04, 4.35],
  [5.77, 7.06],
  [8.5, 9.75],
  [10.38, 11.63],
];
for (const [i, x] of top.entries()) {
  const out = i === 2 ? OUT : 0;
  const hole = scalloped(x, [13.8, i === 2 ? 16.15 : 16.22]);
  openings.push(hole);
  if (out) bayHoles.push(hole);
  reveal(hole, [out - 0.3, out], {});
  face(block(x, [15.7, 16.3]), out - 0.3, {});
  sash(x, [13.8, 15.75], out - 0.3, greys);
  box(x, [15.75, 15.96], [out - 0.3, out - 0.15], {});
}
// Ground floor: arched windows.
for (const x of [
  [1.06, 2.36],
  [3, 4.33],
  [8.5, 9.83],
  [10.33, 11.68],
] as Spot[]) {
  const mid = (x[0] + x[1]) / 2;
  const hole = arched(x[0], x[1], 1.12, 2.82, 3.48);
  openings.push(hole);
  reveal(hole, [-0.27, 0], {});
  face(hole, -0.3, {});
  sash(x, [1.12, 3.24], -0.27, greys);
  box([mid - 0.1, mid + 0.1], [3.4, 4.05], [-0.1, 0.07], {});
}
// The porch: an arch between two piers, the door within.
const SILL = 1.1;
const way = arched(5.22, 7.32, SILL, 2.8, 3.8);
openings.push(way);
reveal(way, [-0.15, FRONT], {});
face(way, -0.15, { hidden: true, tint: 88 });
box([5.6, 6.94], [SILL, 3.2], [-0.15, -0.12], { hidden: true, tint: 48 });
box([6.25, 6.29], [SILL, 3.2], [-0.12, -0.1], { hidden: true, tint: 30 });
slab(block(PORCH, [0, 4.05]), [0, FRONT], {}, [way]);
box([6.17, 6.39], [3.4, 4.03], [0.1, FRONT + 0.07], {});
box([PORCH[0] - 0.03, 5.25], [1.87, 2.12], [0, FRONT + 0.07], {});
box([7.29, PORCH[1] + 0.03], [1.87, 2.12], [0, FRONT + 0.07], {});

face(block([0, W], [0, TOP]), 0, {}, openings);
slab(block(BAY, [13.5, TOP]), [0, OUT], {}, bayHoles);
slab(block(BAY, [TOP, 18.25]), [-0.3, OUT], {});
box([5.08, 7.76], [18.25, 18.45], [-0.3, OUT], {});
box([5.08, 5.95], [18.45, 18.65], [-0.3, OUT + 0.03], {});
box([6.88, 7.76], [18.45, 18.65], [-0.3, OUT + 0.03], {});
box([0, 0.3], [TOP, 18.25], [-0.8, 0], {});
box([W - 0.4, W], [TOP, 18.2], [-0.4, 0.02], {});
// Carved brackets under the cornice's middle.
for (const x of [
  [4.72, 5.3],
  [7.2, 7.8],
] as Spot[])
  box(x, [12.95, 13.4], [0, 0.14], {});

/** A moulding that steps out round the middle. */
const moulding = ([low, high]: Spot, deep: number, mid: Spot, out: number) => {
  const tall = high - low;
  const part = (x: Spot, z: number) =>
    run(
      [
        [0, low],
        [z + deep * 0.3, low + tall * 0.05],
        [z + deep * 0.45, low + tall * 0.5],
        [z + deep, low + tall * 0.7],
        [z + deep, high - 0.02],
        [0, high],
      ],
      x,
      {}
    );
  part([0, mid[0]], 0);
  part(mid, out);
  part([mid[1], W], 0);
};
moulding([4, 4.24], 0.16, [4.7, 7.9], FRONT);
moulding([7.1, 7.6], 0.22, BAY, 0);
moulding([13.38, 13.8], 0.22, BAY, OUT);
moulding([16.33, 16.5], 0.06, BAY, OUT);

// Bands and spreading feet of the piers between the arched windows.
for (const x of [
  [0, 1.06],
  [2.36, 3],
  [4.33, 4.75],
  [7.85, 8.5],
  [9.83, 10.33],
  [11.68, W],
] as Spot[]) {
  box(x, [1.87, 2.12], [0, 0.07], {});
  run(
    [
      [0, 1.3],
      [0.16, 1.3],
      [0.16, 1.5],
      [0.05, 1.87],
      [0, 1.87],
    ],
    x,
    {}
  );
}
for (const x of [
  [0, 0.45],
  [W - 0.45, W],
] as Spot[]) {
  box(x, [2.12, 3.6], [0, 0.07], {});
  box(x, [3.6, 4.02], [0, 0.14], {});
}

// Steps, and the fence before the yard.
for (const n of [0, 1, 2, 3, 4, 5])
  box([5.22, 7.32], [0, SILL - 0.183 * n], [FRONT, 0.6 + 0.25 * n], {
    hidden: true,
    tint: 120,
  });
const iron = { hidden: true, tint: 38 };
for (const [a, b] of [
  [0, 5.15],
  [7.4, W],
] as Spot[]) {
  box([a, b], [0, 0.12], [1.6, 1.8], { hidden: true, tint: 110 });
  for (const y of [0.25, 1]) box([a, b], [y, y + 0.04], [1.68, 1.72], iron);
  const count = Math.round((b - a) / 0.15);
  for (let n = 0; n <= count; n++) {
    const x = a + ((b - a) * n) / count;
    const half = n % count ? 0.011 : 0.035;
    box([x - half, x + half], [0.1, 1.15], [1.7 - half, 1.7 + half], iron);
  }
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
