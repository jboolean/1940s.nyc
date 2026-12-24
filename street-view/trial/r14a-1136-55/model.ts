import type { Kit } from '../page.ts';
import { block, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6;
const TOP = 13;

const seen = (px: number, py: number): [number, number] => [218 + px / 1.9634, 308 + py / 1.9634];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-23.6, 3.1, 20.6],
    pairs: [at(0, 0, 0, 278, 992), at(0, 13, 0, 280, 378), at(6, 13, 0, 442, 440), at(6, 0, 0, 442, 972)],
    masks: [
      [seen(400, 0), seen(557, 0), seen(557, 180), seen(440, 120), seen(400, 50)],
      [seen(35, 1090), seen(125, 1090), seen(125, 1420), seen(35, 1420)],
      [seen(216, 1262), seen(520, 1262), seen(520, 1440), seen(216, 1440)],
      // Our own stoop, modelled.
      [seen(50, 1045), seen(230, 1085), seen(400, 1235), seen(400, 1270), seen(230, 1270), seen(55, 1110)],
    ],
    levels: [6, 133],
  },
  {
    id: 'nynyma_rec0040_1_01136_0055',
    start: [-30.2, 3.4, 21.1],
    pairs: [at(0, 0, 0, 508.6, 950.7), at(0, 13, 0, 491.2, 426.9), at(6, 13, 0, 616, 465.1), at(6, 0, 0, 630.2, 933.8)],
    masks: [
      [[410, 915], [805, 915], [805, 1008], [410, 1008]],
      [[565, 826], [630, 826], [630, 925], [565, 925]],
      [[763, 850], [990, 850], [990, 950], [763, 950]],
    ],
    levels: [10, 146],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

const glaze = (x: Spot, y: Spot, z: number, shade: number) =>
  sash(x, y, z, { glass: 45, wood: 85, blind: 150 + Math.round(shade * 45), shade });

/** A square-headed window with its sill and lintel. The photo is too steep for the glass. */
const win = (x0: number, x1: number, y0: number, y1: number, shade: number, z = -0.2) => {
  const c = (x0 + x1) / 2;
  const hole = block([x0, x1], [y0, y1]);
  openings.push(hole);
  reveal(hole, [z, 0], { tint: 60 });
  glaze([x0, x1], [y0, y1], z, shade);
  box([x0 - 0.1, x1 + 0.1], [y0 - 0.14, y0], [0, 0.15], { twin: c, tint: 80 });
  box([x0 - 0.08, x1 + 0.08], [y1, y1 + 0.2], [0, 0.08], { twin: c, tint: 70 });
};

const parlour = () => {
  const hole = block([0.2, 1.45], [2.55, 5.35]);
  openings.push(hole);
  reveal(hole, [-0.3, 0], { tint: 55 });
  face(hole, -0.3, {});
  box([0.2, 1.45], [4.75, 4.87], [-0.3, -0.18], { tint: 70 });
  box([0.08, 1.57], [5.35, 5.52], [0, 0.18], { tint: 72 });
  win(2.45, 3.7, 3.15, 5.3, 0.55);
  win(4.0, 5.15, 3.15, 5.3, 0.5);
  run([[0, 2.85], [0.1, 2.9], [0.12, 3.0], [0, 3.02]], [2.25, W], { tint: 66 });
  run([[0, 5.8], [0.08, 5.85], [0.14, 6.05], [0.2, 6.1], [0.2, 6.18], [0, 6.2]], [0, W], { tint: 68 });
  win(3.4, 4.6, 0.55, 1.85, 0.2, -0.18);
};

const cornice = (x0: number, x1: number) => {
  run([[0, 12.2], [0.1, 12.25], [0.12, 12.42], [0.05, 12.45], [0.05, 12.75], [0.18, 12.78], [0.45, 12.85], [0.5, 13.02], [0.58, 13.1], [0.6, 13.2], [0, 13.25]], [x0, x1], { tint: 62 });
  for (let x = x0 + 0.1; x < x1 - 0.15; x += 0.5)
    run([[0.05, 12.45], [0.14, 12.47], [0.2, 12.62], [0.42, 12.72], [0.44, 12.86], [0.05, 12.86]], [x, x + 0.16], { tint: 58 });
};

/** The projecting bay of the third floor on its corbelled foot. */
const bay = () => {
  const [a, b] = [1.0, 4.85];
  const c = (a + b) / 2;
  const z = 0.75;
  const panes: Spot[] = [[1.25, 1.9], [2.2, 3.55], [3.85, 4.55]];
  const holes = panes.map(([p, q]) => block([p, q], [9.85, 11.2]));
  face(block([a, b], [9.65, 12.3]), z, {}, holes);
  for (const x of [a, b]) run([[0, 9.65], [z, 9.65], [z, 12.3], [0, 12.3]], [x - 0.005, x + 0.005], { tint: 72 });
  panes.forEach(([p, q], i) => {
    reveal(holes[i]!, [z - 0.18, z], { tint: 55 });
    glaze([p, q], [9.85, 11.2], z - 0.18, [0.4, 0.7, 0.55][i]!);
  });
  for (const x of [a, 1.95, 3.6, b - 0.2]) box([x, x + 0.2], [9.85, 11.4], [z, z + 0.1], { tint: 75 });
  run([[0, 8.75], [0.3, 8.85], [0.55, 9.05], [z, 9.35], [z + 0.1, 9.45], [z + 0.1, 9.65], [z + 0.18, 9.72], [z + 0.18, 9.85], [0, 9.85]], [a - 0.05, b + 0.05], { twin: c, tint: 68 });
  run([[0, 11.4], [z + 0.06, 11.45], [z + 0.06, 11.9], [z + 0.2, 12.0], [z + 0.28, 12.2], [0, 12.2]], [a - 0.08, b + 0.08], { tint: 68 });
  run([[0, 12.2], [z, 12.2], [z, 12.75], [z + 0.35, 12.85], [z + 0.45, 13.2], [0, 13.25]], [a - 0.1, b + 0.1], { tint: 62 });
};

parlour();
win(1.05, 2.0, 6.65, 8.45, 0.6);
win(3.5, 4.5, 6.65, 8.45, 0.5);
box([2.15, 3.35], [6.65, 8.6], [0, 0.06], {});
box([0.95, 4.65], [6.2, 6.5], [0, 0.1], { tint: 72 });
bay();
for (const x of [[0, 0.95], [4.9, W]] as Spot[])
  run([[0, 9.82], [0.12, 9.86], [0.12, 10.0], [0, 10.04]], x, { tint: 70 });
cornice(0, 0.9);
cornice(4.95, W);
run([[0.02, 13.2], [-0.25, 14.2], [-0.55, 15.1], [-0.6, 15.3], [-0.75, 15.3], [-0.75, 13.2]], [0, W], { tint: 90 });

// The tall gabled dormer with its three windows.
{
  const look = { twin: 2.75, tint: 74 };
  const panes: Spot[] = [[1.0, 1.85], [2.35, 3.1], [3.6, 4.5]];
  const holes = panes.map((x) => block(x, [13.35, 14.4]));
  const outline: Spot[] = [[0.7, 13.2], [4.8, 13.2], [4.8, 14.8], [3.9, 14.9], [2.75, 16.4], [1.6, 14.9], [0.7, 14.8]];
  face(outline, 0.1, { ...look, sky: 185 }, holes);
  reveal(outline, [-0.8, 0.1], look);
  panes.forEach((x, i) => {
    reveal(holes[i]!, [-0.08, 0.1], { tint: 55 });
    glaze(x, [13.35, 14.4], -0.08, [0.6, 0.3, 0.5][i]!);
  });
  for (const x of [0.7, 1.95, 3.3, 4.6]) box([x, x + 0.2], [13.2, 14.75], [0.1, 0.2], look);
  box([0.6, 4.9], [14.65, 14.85], [-0.8, 0.28], look);
  slab([[1.5, 14.85], [2.75, 16.55], [4.0, 14.85], [3.8, 14.85], [2.75, 16.25], [1.7, 14.85]], [-0.8, 0.24], look);
  box([2.69, 2.81], [16.4, 16.9], [-0.06, 0.06], { tint: 60 });
}

face(block([0, W], [0, TOP + 0.2]), 0, {}, [...openings]);
body(h, W, TOP + 0.2);
const before = h.parts.length;
stoop(h, { left: 0.15, width: 2.0, landing: 2.55, steps: 13, run: 0.29, sides: 'parapet' });
for (const p of h.parts.slice(before)) p.look = { hidden: true, tint: p.look?.tint ?? 70 };

export const build = (kit: Kit) => house(kit, h, photos);
