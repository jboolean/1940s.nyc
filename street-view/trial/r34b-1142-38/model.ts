/** Block 1142 lot 38: flat brownstone front, pedimented second floor, stoop to a square hooded door at the right. */
import type { Kit, Photo } from '../page.ts';
import { block, fence, house, maker, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 5.5;
const TOP = 14.6;

const seen = (px: number, py: number): [number, number] => [506 + px / 1.5182, 67 + py / 1.5182];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01142_0137',
    start: [19.1, 1.8, 13.6],
    pairs: [at(0, 0, 0, 566, 950), at(0, 14.6, 0, 566, 275), at(5.5, 14.6, 0, 755, 137), at(5.5, 0, 0, 755, 975)],
    masks: [
      [seen(0, 0), seen(564, 0), seen(564, 35), seen(345, 35), seen(91, 300), seen(0, 370)],
      [seen(0, 1340), seen(345, 1340), seen(345, 1500), seen(0, 1500)],
      [seen(0, 1170), seen(70, 1210), seen(70, 1345), seen(0, 1345)],
      [seen(95, 1345), seen(95, 1300), seen(305, 1165), seen(365, 1165), seen(365, 1345)],
      [seen(385, 1240), seen(469, 1230), seen(469, 1450), seen(385, 1450)],
    ],
    levels: [29, 157],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, window, sill } = h;

const hood = (x0: number, x1: number, y: number) => {
  run([[0, y], [0.07, y + 0.02], [0.09, y + 0.12], [0.2, y + 0.17], [0.2, y + 0.26], [0, y + 0.3]], [x0, x1], { tint: 80 });
  for (const x of [x0 + 0.05, x1 - 0.17]) box([x, x + 0.12], [y - 0.3, y], [0, 0.1], { tint: 75 });
};

for (const [c, y0, y1] of [
  [1.03, 11.1, 12.85], [3.93, 11.1, 12.85],
  [1.12, 8.4, 10.15], [4.05, 8.4, 10.15],
  [1.22, 5.45, 7.35], [4.22, 5.45, 7.35],
] as const) {
  window(c, 0.5, 0.08, [y0, y1, y1], -0.17, 110);
  sill(c - 0.72, c + 0.72, y0 - 0.02);
  hood(c - 0.76, c + 0.76, y1 + 0.2);
  if (y0 === 5.45)
    slab([[c - 0.8, y1 + 0.48], [c + 0.8, y1 + 0.48], [c, y1 + 0.88]], [0, 0.15], { tint: 75 });
}
window(1.45, 0.48, 0.08, [2.35, 4.15, 4.15], -0.17, 80);
sill(0.75, 2.15, 2.33);
hood(0.65, 2.25, 4.4);

const door = block([3.9, 5.0], [1.9, 4.3]);
openings.push(door);
reveal(door, [-0.35, 0]);
face(door, -0.35, { tint: 55 });
for (const x of [3.55, 5.08]) box([x, x + 0.26], [1.9, 4.4], [0, 0.12], { tint: 70 });
run([[0, 4.4], [0.12, 4.45], [0.14, 4.67], [0.36, 4.75], [0.36, 4.9], [0, 4.97]], [3.35, 5.5], { tint: 75 });

// Cornice on brackets.
run([[0, 13.75], [0.15, 13.8], [0.18, 14.05], [0.5, 14.15], [0.55, 14.5], [0, 14.6]], [0, W], { tint: 110 });
for (let x = 0.1; x < W - 0.1; x += 0.24) box([x, x + 0.12], [13.55, 13.75], [0, 0.14], { tint: 100 });
for (const x of [0.06, 1.35, 2.65, 3.95, 5.26]) box([x, x + 0.18], [13.3, 13.9], [0, 0.3], { tint: 95 });

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

const before = h.parts.length;
stoop(h, { left: 3.6, width: 1.7, landing: 1.9, steps: 11, run: 0.27 });
fence(h, { from: 0, to: 3.5, posts: [0.04, 1.2, 2.35, 3.46] });
for (const p of h.parts.slice(before)) p.look = { hidden: true, tint: p.look?.tint ?? 75, of: (p.look?.tint ?? 75) < 45 ? 'iron' : 'brownstone' };

export const build = (kit: Kit) => house(kit, h, photos);
