/** 926/39: tall brick tenement with fire escapes and hooded windows. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [427 + px / 1.6094, py / 1.6094];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00926_0039',
    start: [0.2, 3.1, 0.6],
    pairs: [at(0, 0, 0, 490, 852), at(0, 20.5, 0, 487, 22), at(7.6, 20.5, 0, 690, 369), at(7.6, 0, 0, 678, 843)],
    masks: [
      // The fire escapes.
      poly([[192, 235], [262, 235], [310, 500], [310, 1135], [268, 1140], [200, 905], [195, 650]]),
      poly([[305, 480], [355, 500], [392, 800], [395, 1175], [345, 1165], [308, 850]]),
      // The billboard, the cans, the board, the car and the woman.
      poly([[0, 1030], [100, 1030], [105, 1345], [0, 1345]]),
      poly([[98, 1335], [290, 1345], [290, 1420], [98, 1410]]),
      poly([[105, 1500], [108, 1415], [150, 1362], [200, 1415], [215, 1500]]),
      poly([[420, 1290], [470, 1290], [470, 1410], [420, 1410]]),
      poly([[465, 1160], [519, 1150], [519, 1500], [450, 1500]]),
    ],
    levels: [28, 244],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const W = 7.6;
const TOP = 20.5;

const COLS: Spot[] = [[0.25, 0.85], [1.15, 1.75], [2.55, 3.2], [4.0, 4.65], [5.55, 6.2], [6.65, 7.3]];
const FLOORS: Spot[] = [[5.4, 7.7], [8.95, 11.15], [12.35, 14.5], [15.7, 17.8], [18.3, 19.4]];
const SHADES = [0.5, 0.3, 0.6, 0.4, 0.2, 0.45, 0.55, 0.35];
for (const [f, [foot, top]] of FLOORS.entries())
  for (const [c, [a, b]] of COLS.entries()) {
    const hole = block([a, b], [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.2, 0]);
    const k = (f * 5 + c * 3) % 8;
    sash([a, b], [foot, top], -0.2, { shade: SHADES[k], blind: 105 + k * 10, glass: 40 + (k % 3) * 8, wood: 100 });
    // The hood with its carved crest, and the sill on two little blocks.
    box([a - 0.1, b + 0.1], [top, top + 0.16], [0, 0.18]);
    run([[0, top + 0.16], [0.22, top + 0.18], [0.24, top + 0.26], [0, top + 0.3]], [a - 0.13, b + 0.13]);
    h.slab([[a + 0.08, top + 0.28], [b - 0.08, top + 0.28], [(a + b) / 2, top + 0.5]], [0, 0.1]);
    box([a - 0.08, b + 0.08], [foot - 0.13, foot], [0, 0.14]);
    for (const x of [a - 0.04, b - 0.08]) box([x, x + 0.12], [foot - 0.28, foot - 0.13], [0, 0.09]);
  }

// Two fire escapes.
const iron = { hidden: true, tint: 48 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const OUT = 0.85;
const feet = FLOORS.map(([y]) => y - 0.25);
for (const [L, R] of [[0.95, 3.4], [4.4, 6.85]]) {
  for (const [i, y] of feet.entries()) {
    for (let z = 0.08; z < OUT; z += 0.13) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
    bar([L, R], [y - 0.12, y - 0.07], [OUT - 0.04, OUT]);
    for (const up of [0, 0.9]) {
      bar([L, R], [y + up, y + up + 0.04], [OUT - 0.03, OUT]);
      for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.04], [0, OUT]);
    }
    for (let x = L; x < R; x += 0.18) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.02, OUT - 0.005]);
    for (const x of [L, R - 0.03]) {
      for (let z = 0.05; z < OUT; z += 0.2) bar([x, x + 0.02], [y, y + 0.9], [z, z + 0.018]);
      run([[0, y - 0.75], [0.05, y - 0.75], [OUT - 0.05, y - 0.1], [OUT - 0.15, y - 0.1]], [x, x + 0.035], iron);
    }
    if (i === 0) continue;
    // The stair down to the balcony below, slanting along the front.
    const low = feet[i - 1];
    for (const z of [0.3, 0.7])
      h.slab([[L + 0.45, y], [L + 0.53, y], [R - 0.45, low], [R - 0.53, low]], [z, z + 0.035], iron);
    for (let s = 1; s < 11; s++) {
      const x = L + 0.49 + ((R - L - 0.98) * s) / 11;
      const tread = y - ((y - low) * s) / 11;
      bar([x - 0.08, x + 0.08], [tread, tread + 0.025], [0.3, 0.73]);
    }
  }
}

// The string course over the second floor.
box([0, W], [8.3, 8.5], [0, 0.14]);
box([0, W], [8.5, 8.6], [0, 0.22]);

// The shopfront: recessed, its cornice and the sagging awning.
for (const [a, b] of [[0.35, 3.6], [4.0, 7.3]]) {
  const hole = block([a, b], [0.3, 3.55]);
  openings.push(hole);
  reveal(hole, [-0.3, 0]);
  face(hole, -0.3);
}
for (const x of [0, 3.65, W - 0.3]) box([x, x + 0.3], [0, 3.7], [0, 0.14]);
box([0, W], [3.7, 4.2], [0, 0.18]);
run([[0, 4.2], [0.3, 4.25], [0.5, 4.55], [0.52, 4.7], [0, 4.8]], [0, W]);
const cloth = { hidden: true, tint: 62 };
run([[0.1, 3.65], [0.65, 3.18], [1.25, 2.95], [1.25, 2.72], [1.21, 2.72], [1.21, 2.9], [0.63, 3.12], [0.1, 3.58]], [0.9, 5.2], cloth);
// Its sagging cheeks and the two struts.
for (const x of [0.9, 5.17]) {
  run([[0.1, 3.6], [1.21, 2.92], [0.65, 2.65], [0.1, 2.9]], [x, x + 0.03], cloth);
  run([[0.05, 1.9], [0.05, 1.96], [1.23, 2.94], [1.23, 2.88]], [x, x + 0.04], iron);
}
// The cellar hatch.
run([[0, 0], [1.1, 0], [1.1, 0.35], [0, 0.8]], [0.2, 3.4], { hidden: true, tint: 95 });

// The bracketed cornice.
const C = 19.75;
box([0, W], [C, C + 0.45], [0, 0.12]);
box([0, W], [C + 0.45, C + 0.55], [0, 0.2]);
run([[0, C + 0.55], [0.55, C + 0.6], [0.7, C + 0.82], [0.7, C + 0.92], [0, C + 0.98]], [0, W]);
for (let i = 0; i < 10; i++) {
  const x = 0.14 + (i * (W - 0.28)) / 9;
  run([[0.05, C - 0.25], [0.18, C - 0.18], [0.24, C + 0.2], [0.55, C + 0.4], [0.57, C + 0.58], [0.05, C + 0.58]], [x - 0.1, x + 0.1]);
}

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
