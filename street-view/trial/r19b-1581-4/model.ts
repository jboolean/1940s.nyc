/** York Avenue: the plain brownstone tenement over the meat and dairy shops. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [324 + px / 1.9868, 118 + py / 1.9868];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, c: number, b: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
// The second photo's masks are in its own units.
const own = (a: number, c: number, b: number, d: number): [number, number][] => [[a, c], [b, c], [b, d], [a, d]];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01581_0004',
    start: [22.2, 1, 32.1],
    pairs: [at(0, 0, 0, 385, 790), at(0, 15, 0, 384, 243), at(7.6, 15, 0, 637, 188), at(7.6, 0, 0, 638, 793)],
    masks: [
      poly([[-20, -20], [760, -20], [610, 40], [0, 180]]),
      // The hanging board and the word it cuts in two.
      rect(112, 1040, 232, 1100),
      // Car, man, pram and the board.
      rect(505, 1280, 760, 1405), rect(190, 1260, 265, 1405), rect(155, 1270, 215, 1345), rect(385, 1330, 500, 1500),
    ],
    levels: [36, 255],
  },
  {
    id: 'nynyma_rec0040_1_01581_0003',
    start: [31.4, 1.3, 33.6],
    pairs: [at(0, 0, 0, 187, 840.5), at(0, 15, 0, 196.9, 375.6), at(7.6, 15, 0, 389.1, 338.7), at(7.6, 0, 0, 382.8, 846.7)],
    masks: [own(0, 0, 1000, 320), own(262, 798, 425, 880), own(0, 800, 52, 865), own(148, 810, 196, 862), own(178, 705, 222, 732)],
    levels: [39, 255],
  },
];

const h = maker();
const { box, run, face } = h;
const W = 7.6;

// The bracketed cornice.
run([[0, 15.85], [0.45, 15.9], [0.55, 16.1], [0.55, 16.18], [0, 16.2]], [0, W]);
box([0, W], [14.95, 15.15], [0, 0.14]);
for (const x of [0.13, 3.8, 7.47]) run([[0, 14.7], [0.2, 14.85], [0.3, 15.5], [0.55, 15.85], [0.6, 16.2], [0, 16.2]], [x - 0.13, x + 0.13]);
for (const x of [1.95, 5.6]) run([[0, 15.05], [0.14, 15.15], [0.22, 15.85], [0, 15.85]], [x - 0.1, x + 0.1]);

// The dairy's awning.
run([[0, 3.1], [1.1, 1.95], [1.1, 1.65], [1.07, 1.65], [1.07, 1.92], [0, 3.04]], [3.9, 7.35]);
for (const x of [3.9, 7.32]) run([[0, 3.07], [1.1, 1.92], [1.1, 1.68], [0, 2.6]], [x, x + 0.03]);
// The signboards' ledge and the hanging board.
box([0, W], [3.62, 3.72], [0, 0.16]);
box([0.82, 0.9], [3.0, 4.05], [0.15, 0.85], { hidden: true, tint: 215 });

face(block([0, W], [0, 16.15]), 0, {}, []);
body(h, W, 16.15);

export const build = (kit: Kit) => house(kit, h, photos);
