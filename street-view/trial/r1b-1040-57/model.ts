/** Block 1040 lot 57: a brick garage with a wide entrance, three arched windows and a parapet with piers. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  63 + px / 1.3142,
  150 + py / 1.3142,
];
const W = 12;
const TOP = 12.7;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01040_0057',
    start: [15.6, 1.6, 18.2],
    pairs: [
      at(0, 0, 0, 123, 1067),
      at(0, 12.7, 0, 166, 367),
      at(12, 12.7, 0, 813, 220),
      at(12, 0, 0, 840, 1105),
    ],
    masks: [
      // The sky.
      [
        seen(-80, -100),
        seen(989, -100),
        seen(989, 80),
        seen(964, 84),
        seen(958, 70),
        seen(934, 64),
        seen(915, 78),
        seen(914, 100),
        seen(694, 148),
        seen(693, 131),
        seen(662, 126),
        seen(652, 138),
        seen(651, 160),
        seen(393, 217),
        seen(391, 203),
        seen(362, 198),
        seen(357, 206),
        seen(356, 232),
        seen(187, 268),
        seen(186, 253),
        seen(158, 249),
        seen(154, 276),
        seen(0, 313),
        seen(-80, 330),
      ],
      // The man walking past.
      [
        seen(784, 1112),
        seen(798, 1103),
        seen(812, 1110),
        seen(844, 1126),
        seen(846, 1204),
        seen(826, 1210),
        seen(836, 1268),
        seen(762, 1262),
        seen(760, 1244),
        seen(776, 1232),
        seen(774, 1196),
        seen(790, 1180),
      ],
      // The board and its pointer.
      [
        seen(388, 1268),
        seen(586, 1266),
        seen(586, 1232),
        seen(612, 1200),
        seen(637, 1236),
        seen(636, 1264),
        seen(830, 1266),
        seen(830, 1400),
        seen(388, 1400),
      ],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, band, window } = h;

// The paired windows of the upper floor.
const UPPER: [number, number, number, number][] = [
  [1.1, 2, 8.22, 10.3],
  [2.41, 3.31, 8.22, 10.3],
  [4.5, 5.75, 8.22, 10.3],
  [6.34, 7.59, 8.22, 10.31],
  [8.77, 9.67, 8.27, 10.35],
  [10.07, 10.99, 8.3, 10.35],
];
for (const [a, b, foot, top] of UPPER) {
  window((a + b) / 2, (b - a) / 2, 0.07, [foot, top, top], -0.25, 80);
  box([a - 0.06, b + 0.05], [foot - 0.15, foot], [0, 0.1]);
}
// The shallow panel under each pair.
for (const [a, b, y] of [
  [1.1, 3.3, 7.64],
  [4.5, 7.6, 7.68],
  [8.77, 10.98, 7.72],
])
  box([a, b], [y, y + 0.07], [0, 0.05]);

// The arched windows.
const ARCHES: [number, number, number, number, number][] = [
  [1.05, 3.29, 3.6, 5.42, 6.55],
  [4.5, 7.58, 4.68, 5.42, 6.96],
  [8.78, 10.96, 4.72, 5.5, 6.6],
];
for (const [a, b, foot, spring, top] of ARCHES) {
  window((a + b) / 2, (b - a) / 2, 0.08, [foot, spring, top], -0.28, 60);
  box([a + 0.06, b - 0.06], [spring - 0.09, spring + 0.03], [-0.28, -0.2]);
  band([a, b], spring, top, 0.45, [0, 0.03]);
}
box([2.1, 2.28], [3.6, 5.36], [-0.28, -0.2]);
box([0.98, 3.34], [3.45, 3.6], [0, 0.1]);
// The course at the springing.
for (const [a, b] of [
  [0.5, 1.05],
  [3.29, 4.5],
  [7.58, 8.78],
  [10.96, 11.6],
])
  box([a, b], [5.38, 5.45], [0, 0.05]);

// The small door.
const small = block([1.1, 2.35], [0.12, 2.5]);
openings.push(small);
reveal(small, [-0.5, 0]);
face(small, -0.5);
box([0, 4.15], [0, 0.12], [0, 0.05]);

// The vehicle entrance, dark, with its posts, beam and brick front.
const wide = block([4.5, 10.87], [0, 3.32]);
openings.push(wide);
reveal(wide, [-1.2, 0]);
face(wide, -1.2);
box([4.5, 10.87], [3.29, 3.318], [-1.2, -0.01], { hidden: true, tint: 35 });
box([4.22, 4.5], [0, 3.32], [0, 0.12]);
box([10.87, 11.1], [0, 3.32], [0, 0.12]);
box([4.22, 11.27], [3.32, 3.83], [0, 0.14]);
box([4.22, 11.27], [3.83, 4.55], [0, 0.12]);
box([4.18, 11.3], [4.55, 4.66], [0, 0.2]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The parapet: a moulding, and four piers on corbels.
run(
  [
    [0, 11.18],
    [0.06, 11.22],
    [0.14, 11.3],
    [0.14, 11.36],
    [0, 11.42],
  ],
  [0, W]
);
for (const [a, b] of [
  [0.52, 0.88],
  [3.83, 4.21],
  [8.05, 8.46],
  [11.25, 11.7],
]) {
  const middle = (a + b) / 2;
  box([a, b], [11.4, 13], [-0.25, 0.25]);
  box([a - 0.1, b + 0.08], [11.28, 11.42], [0, 0.34]);
  box([a - 0.03, b + 0.02], [11.16, 11.28], [0, 0.26]);
  box([a + 0.05, b - 0.05], [11.03, 11.16], [0, 0.18]);
  box([middle - 0.09, middle + 0.09], [10.76, 11.03], [0, 0.13]);
}
for (const [a, b] of [
  [0, 0.52],
  [0.88, 3.83],
  [4.21, 8.05],
  [8.46, 11.25],
  [11.7, W],
])
  box([a, b], [TOP, TOP + 0.06], [-0.3, 0.04]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
