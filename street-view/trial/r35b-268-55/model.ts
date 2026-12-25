/** r35b-268-55: boarded brick house, two dormers, high stoop at right. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 7.6;
const TOP = 10.3;
const seen = (px: number, py: number): [number, number] => [206 + px / 2.069, 360 + py / 2.069];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00268_0055',
    start: [24.2, 1.4, 17.9],
    pairs: [
      at(0, 0, 0, 266, 985),
      at(0, 10.3, 0, 285, 510),
      at(7.6, 10.3, 0, 540, 430),
      at(7.6, 0, 0, 531, 1005),
    ],
    masks: [
      // Stoop, rails, fence, ashcan, snow and board.
      mask([0, 1140], [280, 1145], [400, 1100], [455, 1060], [530, 1040], [560, 1100], [600, 1040], [665, 1040], [670, 1165], [830, 1165], [830, 1500], [0, 1500]),
    ],
    levels: [35, 206],
  },
];

const h = maker();
const { openings, box, slab, run, face } = h;

face(block([0, W], [0, TOP]), 0, {}, openings);

// Cornice.
run([[0, 10.15], [0.15, 10.2], [0.2, 10.32], [0.38, 10.37], [0.42, 10.55], [0, 10.6]], [0, W], {});

// Pitched roof behind it, and the two pedimented dormers.
run([[0, 10.5], [-2.6, 12.45], [-2.6, 10.3], [0, 10.3]], [0.02, W - 0.02], {});
for (const x of [0, W - 0.02])
  run([[0, 10.5], [-2.6, 12.45], [-2.6, 10.3], [0, 10.3]], [x, x + 0.02], { hidden: true, tint: 75, of: 'brick' });
const dormer = (a: number, b: number) => {
  const mid = (a + b) / 2;
  const [base, eave, peak, front] = [10.45, 12.5, 12.95, -0.4];
  slab([[a, base], [b, base], [b, eave], [mid, peak], [a, eave]], [front - 0.1, front], { twin: mid });
  box([a, b], [base, eave], [-2.3, front - 0.1], { hidden: true, tint: 70, of: 'planks' });
  slab(
    [[a - 0.15, eave], [mid, peak + 0.14], [b + 0.15, eave], [b + 0.15, eave - 0.1], [mid, peak], [a - 0.15, eave - 0.1]],
    [-2.3, front + 0.15],
    { twin: mid, tint: 75 }
  );
};
dormer(1.55, 3.0);
dormer(4.65, 6.05);

// High stoop to the door, with iron rails.
const stone = { hidden: true, tint: 75, of: 'brownstone' as const };
const iron = { hidden: true, tint: 40, of: 'iron' as const };
for (let n = 0; n < 7; n++)
  box([5.7, 7.15], [0, 1.45 - 0.207 * n], [n ? 0.15 + 0.27 * n : 0, 0.42 + 0.27 * n], stone);
for (const x of [5.73, 7.09]) {
  run([[0.05, 2.35], [0.45, 2.35], [2.0, 1.1], [2.0, 1.05], [0.45, 2.3], [0.05, 2.3]], [x, x + 0.04], iron);
  for (let n = 0; n < 7; n++) {
    const z = 0.2 + 0.27 * n;
    const foot = 1.45 - 0.207 * n;
    box([x + 0.01, x + 0.03], [foot, Math.min(2.32, 2.32 - (z - 0.45) * 0.8)], [z, z + 0.02], iron);
  }
}
for (const [a, b] of [[0.08, 5.6], [7.25, 7.55]] as Spot[]) {
  box([a, b], [0, 0.12], [1.85, 2.05], stone);
  for (const y of [0.25, 1.05]) box([a, b], [y, y + 0.04], [1.93, 1.97], iron);
  const count = Math.max(1, Math.round((b - a) / 0.16));
  for (let n = 0; n <= count; n++) {
    const x = a + ((b - a) * n) / count;
    const half = n % count ? 0.011 : 0.04;
    box([x - half, x + half], [0.1, n % count ? 1.25 : 1.5], [1.95 - half, 1.95 + half], iron);
  }
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
