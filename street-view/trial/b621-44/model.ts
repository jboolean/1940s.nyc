/** 80-82 Perry Street (block 621 lot 44): ornate brick, porch, stepped gable. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 12.45;
const TOP = 20.3;
const upper = (px: number, py: number): [number, number] => [251 + px / 2.9412, 0 + py / 2.9412];
const lower = (px: number, py: number): [number, number] => [251 + px / 2.9354, 470 + py / 2.9354];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0044',
    start: [-32, 1.8, 14],
    pairs: [
      at(0.78, 7.27, 0, ...lower(322, 315)),
      at(5.72, 7.27, 0, ...lower(567, 397)),
      at(10.42, 7.27, 0, ...lower(755, 457)),
      at(5.72, 5.15, 0, ...lower(570, 632)),
      at(0.78, 14.2, 0, ...upper(289, 862)),
      at(10.42, 14.2, 0, ...upper(726, 1180)),
      at(0.78, 17.45, 0, ...upper(286, 482)),
      at(10.42, 17.45, 0, ...upper(721, 880)),
      at(0, TOP, 0, ...upper(238, 115)),
      at(W, TOP, 0, ...upper(784, 670)),
      at(W, 1.6, 0, ...lower(858, 1032)),
      at(4.8, 4.95, 0.3, ...lower(565, 650)),
      at(0, 0.1, 1.6, ...lower(510, 1265)),
    ],
    masks: [
      // 78: its cornice, wall and fence.
      [
        upper(-60, 420), upper(0, 462), upper(298, 688), upper(272, 765),
        upper(238, 808), upper(250, 1200), lower(258, 130), lower(276, 640),
        lower(290, 975), lower(343, 975), lower(345, 1038), lower(510, 1042),
        lower(510, 1275), lower(390, 1300), lower(-60, 1345),
      ],
      // Ashcans; washing on the fence; the board.
      [lower(843, 1140), lower(925, 1112), lower(990, 1140), lower(990, 1250), lower(843, 1236)],
      [lower(682, 1036), lower(725, 1045), lower(738, 1165), lower(700, 1180)],
      [
        lower(-60, 1425), lower(730, 1415), lower(800, 1280), lower(875, 1415),
        lower(1200, 1415), lower(1200, 1600), lower(-60, 1600),
      ],
    ],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face } = h;
const BAY: Spot = [4.65, 7.8];
const PORCH: Spot = [4.78, 7.65];
const OUT = 0.12;
const bayHoles: Spot[][] = [];

const hollow = (hole: Spot[], deep: number, front = 0) => {
  openings.push(hole);
  if (front) bayHoles.push(hole);
  reveal(hole, [deep, front], {});
  face(hole, deep, {});
};
const bays: Spot[] = [[0.78, 2], [2.78, 4.02], [5.72, 6.72], [8.43, 9.67], [10.42, 11.67]];
for (const [i, x] of bays.entries()) {
  const out = i === 2 ? OUT : 0;
  for (const y of [[5.15, 7.27], [8.66, 10.9], [12.15, 14.2], [15.5, 17.45]] as Spot[]) {
    hollow(block(x, y).reverse(), -0.2, y[0] > 8 ? out : 0);
    const middle = (y[0] + y[1]) / 2;
    box(x, [middle - 0.04, middle + 0.04], [-0.2, -0.15], {});
  }
  box([x[0] - 0.06, x[1] + 0.06], [12.02, 12.15], [0, out + 0.08], {});
  // Three small arches over each top window.
  const wide = (x[1] - x[0]) / 3;
  for (const n of [0, 1, 2]) {
    const from = x[0] + n * wide;
    hollow(arched(from + 0.03, from + wide - 0.03, 17.72, 17.95, 18.13), -0.14, out);
  }
  if (i === 2) continue;
  hollow(arched(x[0], x[1] + 0.08, 1.6, 3.3, 4), -0.27);
  const key = (x[0] + x[1]) / 2 + 0.04;
  box([key - 0.09, key + 0.09], [3.8, 4.55], [-0.1, 0.06], {});
}
// The porch: an arch between two piers, the door within.
const SILL = 0.72;
const way = arched(5.1, 7.3, SILL, 3.35, 4.42);
hollow(way, -0.15);
reveal(way, [0, 0.3], {});
slab(block(PORCH, [0, 4.64]), [0, 0.3], {}, [way]);
box([6.1, 6.32], [3.75, 4.62], [-0.15, 0.36], {});
box([PORCH[0] - 0.03, 5.13], [2.55, 2.9], [0, 0.36], {});
box([7.27, PORCH[1] + 0.03], [2.55, 2.9], [0, 0.36], {});

face(block([0, W], [0, TOP]), 0, {}, openings);
slab(block(BAY, [8.6, TOP]), [0, OUT], {}, bayHoles);
slab(block(BAY, [TOP, 20.8]), [-0.3, OUT], {});
box([4.75, 5.75], [20.8, 21.1], [-0.3, OUT + 0.04], {});
box([6.7, 7.6], [20.8, 21.1], [-0.3, OUT + 0.04], {});
box([0, 0.4], [TOP, 21.2], [-1.1, -0.05], {});

/** A moulding that steps out round the middle. */
const moulding = ([low, top]: Spot, deep: number, mid: Spot, out: number) => {
  const high = top - low;
  const part = (x: Spot, z: number) =>
    run(
      [
        [0, low], [z + deep * 0.3, low + high * 0.05], [z + deep * 0.45, low + high * 0.5],
        [z + deep, low + high * 0.7], [z + deep, top - 0.02], [0, top],
      ],
      x,
      {}
    );
  part([0, mid[0]], 0);
  part(mid, out);
  part([mid[1], W], 0);
};
moulding([4.62, 4.98], 0.17, [4.72, 7.71], 0.3);
moulding([8.1, 8.64], 0.22, BAY, 0);
moulding([14.9, 15.4], 0.24, BAY, OUT);
moulding([18.42, 18.6], 0.06, BAY, OUT);

// Bands and spreading feet of the piers between the arched windows.
for (const x of [
  [0, 0.78], [2.08, 2.78], [4.1, 4.78], [7.65, 8.43], [9.75, 10.42], [11.75, W],
] as Spot[]) {
  box(x, [2.55, 2.9], [0, 0.06], {});
  run([[0, 1.6], [0.16, 1.6], [0.16, 2.05], [0.05, 2.5], [0, 2.5]], x, {});
}
for (const x of [[0, 0.4], [W - 0.4, W]] as Spot[]) {
  box(x, [2.9, 4.1], [0, 0.07], {});
  box(x, [4.1, 4.64], [0, 0.16], {});
}

// Steps, and the fence before the yard.
for (const n of [0, 1, 2, 3])
  box([5.1, 7.3], [0, SILL - 0.18 * n], [0.3, 0.55 + 0.28 * n], { hidden: true, tint: 120 });
const iron = { hidden: true, tint: 38 };
for (const [a, b] of [[0, 5.05], [7.35, W]] as Spot[]) {
  box([a, b], [1.45, 1.6], [0, 0.14], {});
  box([a, b], [0, 0.12], [1.5, 1.7], {});
  for (const y of [0.3, 1.38]) box([a, b], [y, y + 0.04], [1.58, 1.62], iron);
  const count = Math.round((b - a) / 0.15);
  for (let n = 0; n <= count; n++) {
    const x = a + ((b - a) * n) / count;
    const half = n % count ? 0.011 : 0.035;
    box([x - half, x + half], [0.1, 1.55], [1.6 - half, 1.6 + half], iron);
  }
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
