/** 926/35: five-floor brick tenement, arched top windows, awninged fruit shop. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [362 + px / 1.5152, 5 + py / 1.5152];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00926_0035',
    start: [-25.8, 2, 9.1],
    pairs: [at(0, 0, 0, 422, 915), at(0, 16.2, 0, 450, 75), at(10.4, 16.2, 0, 574, 271), at(10.4, 0, 0, 560.5, 890)],
    masks: [
      // The neighbour's cornice.
      poly([[0, 150], [152, 398], [155, 420], [120, 455], [105, 480], [0, 480]]),
      // People, the board and its sign.
      poly([[90, 1262], [125, 1245], [185, 1250], [182, 1392], [78, 1392], [80, 1325]]),
      poly([[188, 1445], [190, 1340], [230, 1278], [272, 1340], [272, 1445]]),
      poly([[0, 1425], [412, 1425], [412, 1500], [0, 1500]]),
      // The signs beyond the house.
      poly([[303, 1065], [412, 1065], [412, 1340], [345, 1300], [305, 1215]]),
      // The sky.
      poly([[250, 20], [412, 20], [412, 1060], [310, 1040], [325, 620], [325, 390], [366, 350]]),
    ],
    levels: [4, 255],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, sash } = h;
const W = 10.4;
const TOP = 16.2;
// A line that falls from the left end to the right, as the photo has it.
const line = (l: number, r: number) => (x: number) => l + ((r - l) * x) / W;
const sloped = (x0: number, x1: number, lo: (x: number) => number, up: (x: number) => number, z: Spot) =>
  slab([[x0, lo(x0)], [x1, lo(x1)], [x1, up(x1)], [x0, up(x0)]], z);

// Each window: [x0, x1, foot, top, shade, blind, glass], read one by one.
type Win = [number, number, number, number, number, number, number];
const ARCHED: Win[] = [
  [0.8, 1.6, 14.85, 16.25, 0.55, 130, 40], [2.4, 3.2, 14.75, 16.05, 0.5, 115, 38], [4.05, 4.8, 14.6, 15.85, 0.5, 105, 35],
  [5.45, 6.25, 14.4, 15.65, 0.2, 80, 30], [7.05, 7.8, 14.2, 15.4, 0.3, 90, 35], [8.55, 9.3, 14.0, 15.2, 0.35, 90, 35],
];
const SQUARE: Win[] = [
  [0.7, 1.4, 11.3, 13.0, 0.45, 100, 40], [2.3, 3.0, 11.1, 12.9, 0.55, 95, 38], [4.05, 4.65, 10.9, 12.7, 0.6, 100, 40],
  [5.3, 5.95, 10.8, 12.55, 0.6, 100, 40], [7.0, 7.55, 10.6, 12.3, 0.45, 90, 38], [8.4, 9.0, 10.5, 12.15, 0.3, 90, 40],
  [0.55, 1.35, 8.15, 9.95, 0.55, 185, 50], [2.15, 2.9, 7.95, 9.75, 0.55, 165, 45], [4.0, 4.65, 7.75, 9.6, 0.5, 95, 40],
  [5.25, 5.9, 7.6, 9.45, 0.55, 95, 40], [7.0, 7.55, 7.45, 9.3, 0.4, 90, 40], [8.4, 9.0, 7.35, 9.15, 0.55, 145, 45],
  [0.45, 1.2, 5.0, 6.8, 0.6, 190, 45], [2.1, 2.8, 4.9, 6.7, 0.6, 185, 45], [3.9, 4.55, 4.75, 6.55, 0.4, 95, 38],
  [5.2, 5.85, 4.7, 6.5, 0.45, 95, 38], [6.9, 7.5, 4.6, 6.35, 0.35, 90, 38], [8.3, 8.95, 4.55, 6.25, 0.35, 90, 38],
];
for (const [list, round] of [[ARCHED, true], [SQUARE, false]] as const)
  for (const [a, b, foot, top, shade, blind, glass] of list) {
    const r = (b - a) / 2;
    const hole = round ? arched(a, b, foot, top - r, top) : block([a, b], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.22, 0]);
    sash([a, b], [foot, top], -0.22, { shade, blind, glass, wood: 85 });
    if (round) band([a - 0.2, b + 0.2], top - r, top + 0.22, 0.2, [0, 0.12]);
    else box([a - 0.1, b + 0.1], [top, top + 0.18], [0, 0.12]);
    box([a - 0.1, b + 0.1], [foot - 0.15, foot], [0, 0.14]);
  }

// Cornice under the arched floor, broken by the pediment.
const mid = line(14.45, 13.15);
for (const [a, b] of [[0, 3.8], [7.8, W]]) {
  sloped(a, b, (x) => mid(x) - 0.1, (x) => mid(x) + 0.15, [0, 0.25]);
  sloped(a, b, (x) => mid(x) + 0.15, (x) => mid(x) + 0.42, [0, 0.5]);
}
slab([[3.8, 13.55], [7.8, 12.95], [7.8, 13.3], [5.9, 14.3], [3.8, 13.95]], [0, 0.35]);
// The stone frame of the middle bay.
for (const x of [3.6, 6.35]) box([x, x + 0.25], [4.7, x < 5 ? 13.45 : 13.1], [0, 0.12]);

// The top cornice and its brackets.
const C = line(17.05, 15.95);
sloped(0, W, (x) => C(x) - 0.05, (x) => C(x) + 0.22, [0, 0.18]);
sloped(0, W, (x) => C(x) + 0.22, (x) => C(x) + 0.45, [0, 0.14]);
sloped(0, W, (x) => C(x) + 0.45, (x) => C(x) + 0.75, [0, 0.8]);
for (let i = 0; i < 14; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 13;
  const y = C(x);
  run([[0.05, y - 0.1], [0.2, y - 0.05], [0.3, y + 0.25], [0.65, y + 0.33], [0.7, y + 0.46], [0.05, y + 0.46]], [x - 0.11, x + 0.11]);
}

// The shop's cornice.
run([[0, 3.95], [0.2, 4.0], [0.4, 4.35], [0.45, 4.6], [0, 4.7]], [0, W]);
// The awning over the fruit stand, wearing the photo, with its cheeks.
run([[0, 3.75], [1.7, 2.35], [1.7, 1.95], [1.64, 1.95], [1.64, 2.32], [0, 3.68]], [0.05, 6.2]);
for (const x of [0.05, 6.17]) run([[0, 3.7], [1.68, 2.33], [0, 2.4]], [x, x + 0.03]);

// Shop door and window.
const shop = block([0.2, 4.6], [0.1, 3.4]);
openings.push(shop);
reveal(shop, [-0.3, 0]);
face(shop, -0.3);
// The stoop with its iron rails.
const stone = { hidden: true, tint: 105 };
for (let i = 0; i < 7; i++) box([6.3, 8.0], [0, 1.3 - i * 0.185], [i * 0.3, (i + 1) * 0.3], stone);
const iron = { hidden: true, tint: 40 };
for (const x of [6.3, 7.96]) {
  run([[0, 2.2], [0, 2.26], [2.1, 1.0], [2.1, 0.94]], [x, x + 0.045], iron);
  for (let i = 0; i < 8; i++) {
    const z = 0.08 + i * 0.26;
    box([x + 0.01, x + 0.035], [Math.max(0, 1.3 - Math.floor(z / 0.3) * 0.185), 2.22 - z * 0.6], [z, z + 0.025], iron);
  }
  box([x - 0.03, x + 0.08], [0, 1.15], [2.08, 2.18], iron);
}

face([[0, 0], [W, 0], [W, C(W) + 0.3], [0, C(0) + 0.3]], 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
