/** Light brick and stone, low stoop, door at left. */
import type { Kit, Photo } from '../page.ts';
import { arc, block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 5.2;
const TOP = 14.4;
const seen = (px: number, py: number): [number, number] => [107 + px / 1.4178, 162 + py / 1.4178];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01405_0062',
    start: [-15.8, 1.8, 16.2],
    pairs: [at(0, 0, 0, 167, 1140), at(0, 14.4, 0, 173, 232), at(5.2, 14.4, 0, 370, 345), at(5.2, 0, 0, 383, 1113)],
    masks: [
      [seen(0, 1285), seen(90, 1295), seen(200, 1370), seen(280, 1440), seen(280, 1500), seen(0, 1500)],
      [seen(80, 1275), seen(185, 1270), seen(320, 1345), seen(440, 1400), seen(440, 1500), seen(280, 1500), seen(180, 1360)],
      [seen(380, 1340), seen(476, 1320), seen(476, 1500), seen(380, 1500)],
    ],
    levels: [15, 172],
  },
  {
    id: 'nynyma_rec0040_1_01405_0061',
    start: [-20.1, 2, 17.6],
    pairs: [at(0, 0, 0, 737.6, 1072.6), at(0, 14.4, 0, 676.2, 310.2), at(5.2, 14.4, 0, 843.2, 369.4), at(5.2, 0, 0, 907.4, 1051.9)],
    masks: [
      [[770, 785], [815, 785], [815, 870], [775, 870]],
      [[535, 1015], [925, 1010], [925, 1150], [535, 1160]],
    ],
    levels: [7, 166],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, window, sill } = h;

// [left, right, foot, top]
for (const [x0, x1, foot, top] of [
  [0.48, 1.55, 10.8, 12.6], [2.02, 3.14, 10.8, 12.6], [3.58, 4.7, 10.8, 12.6],
  [0.48, 1.55, 7.62, 9.35], [2.04, 3.14, 7.62, 9.35], [3.6, 4.7, 7.62, 9.35],
  [0.5, 1.5, 4.28, 6.42], [2.12, 3.1, 4.28, 6.42], [3.74, 4.72, 4.28, 6.42],
  [2.22, 3.2, 1.02, 3.02], [3.8, 4.78, 1.02, 3.02],
] as const)
  window((x0 + x1) / 2, (x1 - x0) / 2, 0.08, [foot, top, top], -0.2, 90);

for (const c of [1.02, 2.6, 4.16]) {
  sill(c - 0.65, c + 0.65, 10.78);
  // Flat arch above the top windows.
  slab([[c - 0.6, 12.62], [c + 0.6, 12.62], [c + 0.72, 13.02], [c - 0.72, 13.02]], [0, 0.05]);
}
box([0.3, 4.9], [7.45, 7.6], [0, 0.1]);
// Cornice on consoles over the third floor.
run([[0, 9.45], [0.12, 9.5], [0.2, 9.68], [0, 9.72]], [0.15, 5.05]);
for (const x of [0.3, 1.7, 1.88, 3.28, 3.46, 4.9]) box([x - 0.07, x + 0.07], [9.0, 9.48], [0, 0.14]);
// Second floor: moulded frames, entablature and shell pediment.
for (const [a, b] of [[0.5, 1.5], [2.12, 3.1], [3.74, 4.72]]) {
  box([a - 0.16, a], [4.28, 6.55], [0, 0.07]);
  box([b, b + 0.16], [4.28, 6.55], [0, 0.07]);
  box([a, b], [6.42, 6.55], [0, 0.07]);
}
run([[0, 6.65], [0.15, 6.72], [0.2, 6.85], [0, 6.88]], [0.2, 5.0]);
slab([[2.07, 6.88], ...arc(2.07, 3.17, 6.92, 7.5)], [0, 0.14]);
run([[0, 3.75], [0.1, 3.8], [0.18, 4.1], [0.2, 4.22], [0, 4.25]], [0, W]);

// Door with hood.
const door = block([0.42, 1.5], [1.1, 3.1]);
openings.push(door);
reveal(door, [-0.3, 0], { tint: 50 });
face(door, -0.3, {});
box([0.22, 0.42], [1.1, 3.25], [0, 0.08]);
box([1.5, 1.72], [1.1, 3.25], [0, 0.08]);
run([[0, 3.4], [0.35, 3.5], [0.45, 3.65], [0, 3.7]], [0.05, 2.0]);
for (const x of [0.25, 1.7]) box([x - 0.09, x + 0.09], [2.8, 3.45], [0, 0.22]);

// Window grilles.
const iron = { hidden: true, tint: 35 };
for (const c of [2.71, 4.29]) {
  for (let x = c - 0.52; x <= c + 0.53; x += 0.17) box([x - 0.012, x + 0.012], [1.0, 3.0], [0.1, 0.12], iron);
  for (const y of [1.0, 2.7]) box([c - 0.54, c + 0.54], [y, y + 0.035], [0.09, 0.13], iron);
}

// Cornice.
box([0, W], [13.35, 13.5], [0, 0.16]);
run([[0, 14.3], [0.15, 14.35], [0.18, 14.55], [0.55, 14.7], [0.65, 15.0], [0.7, 15.15], [0, 15.2]], [0, W], { sky: 215 });
for (let x = 0.2; x < W; x += 0.48) box([x - 0.08, x + 0.08], [14.4, 14.72], [0.15, 0.5]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

// Low stoop between two scrolled parapets.
const stone = { hidden: true, tint: 120 };
const RISE = 1.1 / 6;
box([0.4, 1.6], [0, 1.1], [0, 0.7], stone);
for (let i = 1; i < 6; i++) box([0.4, 1.6], [0, 1.1 - i * RISE], [0.7 + (i - 1) * 0.3, 0.7 + i * 0.3], stone);
for (const [a, b] of [[0.12, 0.4], [1.6, 1.88]])
  run([[0, 0], [2.3, 0], [2.3, 0.35], [1.9, 0.45], [0.8, 1.3], [0.45, 1.4], [0.3, 1.7], [0, 1.75]], [a, b], stone);
for (const x of [0.45, 1.55]) {
  run([[0.6, 1.95], [2.2, 1.0], [2.2, 0.95], [0.6, 1.9]], [x - 0.025, x + 0.025], iron);
  for (const [z, y] of [[0.65, 1.9], [1.4, 1.45], [2.15, 0.98]]) box([x - 0.015, x + 0.015], [0.2, y], [z, z + 0.03], iron);
}

export const build = (kit: Kit) => house(kit, h, photos);
