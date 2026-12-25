import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 14.9;
const TOP = 25.2;
const seen = (px: number, py: number): [number, number] => [24 + px / 1.4749, 0 + py / 1.4749];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01140_0039',
    start: [41.3, 0.7, 17.1],
    pairs: [
      at(0, 0, 0, 84, 933),
      at(0, 25.2, 0, 93, 130),
      at(14.9, 25.2, 0, 348, -142),
      at(14.9, 0, 0, 357, 937),
    ],
    masks: [
      // The edge of the film.
      [seen(-40, -300), seen(620, -300), seen(620, 32), seen(-40, 32)],
      // The sky and the houses to the left.
      [seen(-40, 0), seen(290, 0), seen(250, 32), seen(101, 188), seen(113, 228), seen(105, 440), seen(96, 900), seen(89, 1180), seen(87, 1300), seen(-40, 1300)],
      // The cars.
      [seen(-40, 1245), seen(60, 1250), seen(130, 1268), seen(220, 1280), seen(232, 1355), seen(395, 1385), seen(395, 1510), seen(-40, 1510)],
      [seen(125, 1238), seen(174, 1238), seen(174, 1285), seen(125, 1285)],
      // The door surround, modelled.
      [seen(203, 1173), seen(301, 1164), seen(301, 1215), seen(296, 1375), seen(214, 1375), seen(203, 1215)],
      // The next stoop and the board.
      [seen(392, 1350), seen(404, 1300), seen(480, 1245), seen(600, 1180), seen(600, 1510), seen(392, 1510)],
    ],
    levels: [0, 218],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const pale = { hidden: true, tint: 165, of: 'limestone' as const };
const wood = { hidden: true, tint: 88, of: 'wood' as const };
const iron = { hidden: true, tint: 40, of: 'iron' as const };
const Z = -0.2;

const panes = (x: Spot, y: Spot, shade: number, blind: number, glass: number) => {
  sash(x, y, Z, { glass, wood: 88, blind, shade });
  // Six panes in the upper sash.
  const mid = (y[0] + y[1]) / 2;
  const w = x[1] - x[0];
  for (const k of [1, 2])
    box([x[0] + (w * k) / 3 - 0.012, x[0] + (w * k) / 3 + 0.012], [mid, y[1] - 0.04], [Z, Z + 0.05], wood);
  box([x[0] + 0.03, x[1] - 0.03], [(mid + y[1]) / 2 - 0.012, (mid + y[1]) / 2 + 0.012], [Z, Z + 0.05], wood);
};

/** From the top floor down: left edge of the four pairs, head and foot at the left and at the right. */
const FLOORS: { x: number[]; head: Spot; foot: Spot; shade: number[]; sill: boolean }[] = [
  { x: [225, 497, 768, 1040], head: [23.32, 23.15], foot: [21.76, 21.66], shade: [0.5, 0.55, 0.5, 0.5, 0.6, 0.5, 0.5, 0.6], sill: true },
  { x: [215, 489, 760, 1029], head: [20.9, 20.82], foot: [19.45, 19.4], shade: [0.55, 0.7, 0.6, 0.5, 0.45, 0.5, 0.6, 0.5], sill: false },
  { x: [210, 484, 757, 1029], head: [18.45, 18.4], foot: [16.97, 16.86], shade: [0.5, 0.75, 0.75, 0.5, 0.5, 0.6, 0.5, 0.5], sill: true },
  { x: [205, 482, 753, 1027], head: [15.95, 15.9], foot: [14.4, 14.35], shade: [0.55, 0.5, 0.5, 0.6, 0.5, 0.5, 0.65, 0.5], sill: true },
  { x: [202, 480, 752, 1025], head: [13.42, 13.37], foot: [11.85, 11.8], shade: [0.5, 0.8, 0.5, 0.5, 0.6, 0.5, 0.5, 0.5], sill: true },
  { x: [197, 476, 750, 1023], head: [10.86, 10.82], foot: [9.34, 9.32], shade: [0.5, 0.5, 0.85, 0.7, 0.5, 0.5, 0.5, 0.6], sill: false },
  { x: [190, 470, 746, 1021], head: [8.3, 8.27], foot: [6.72, 6.67], shade: [0.65, 0.65, 0.65, 0.65, 0.5, 0.6, 0.35, 0.5], sill: true },
  { x: [187, 466, 744, 1021], head: [5.67, 5.62], foot: [4.12, 4.08], shade: [0.5, 0.5, 0.5, 0.45, 0.4, 0.5, 0.5, 0.3], sill: false },
];
FLOORS.forEach((floor, f) => {
  floor.x.forEach((px, i) => {
    const a = px / 80 - 1;
    const b = a + 1.84;
    const y: Spot = [
      floor.foot[0] + ((floor.foot[1] - floor.foot[0]) * i) / 3,
      floor.head[0] + ((floor.head[1] - floor.head[0]) * i) / 3,
    ];
    const o = block([a, b], y);
    openings.push(o);
    reveal(o, [Z, 0], { hidden: true, tint: 82, of: 'brick' });
    const blind = f < 6 ? 212 : 150;
    const glass = f < 6 ? 135 : 80;
    panes([a, a + 0.8], y, floor.shade[2 * i]!, blind, glass);
    panes([b - 0.8, b], y, floor.shade[2 * i + 1]!, blind - 8, glass + 25);
    box([a + 0.8, b - 0.8], y, [Z, Z + 0.09], { ...wood, tint: 98 });
    if (floor.sill) box([a - 0.08, b + 0.05], [y[0] - 0.12, y[0]], [0, 0.07], { hidden: true, tint: 112, of: 'limestone' });
  });
});

// The ground floor.
for (const [i, x] of ([[1.8, 2.95], [4.7, 5.85], [9.02, 10.15], [12.12, 13.28]] as Spot[]).entries()) {
  const y: Spot = [1.45, 3.08];
  const o = block(x, y);
  openings.push(o);
  reveal(o, [Z, 0], { hidden: true, tint: 72, of: 'brick' });
  panes(x, y, [0.4, 0.5, 0.5, 0.55][i]!, 125, 58);
  box([x[0] - 0.1, x[1] + 0.05], [1.35, 1.45], [0, 0.08], { ...pale, tint: 140 });
}

// The stone door surround.
const DOOR: Spot = [6.75, 8.45];
const way = block(DOOR, [0.2, 2.88]);
openings.push(way);
reveal(way, [-0.45, 0.12], { ...pale, tint: 140 });
face(way, -0.45, { hidden: true, tint: 34, of: 'wood' });
box([7.57, 7.63], [0.2, 2.35], [-0.45, -0.4], { hidden: true, tint: 22, of: 'wood' });
for (const x of [[6.85, 7.5], [7.7, 8.35]] as Spot[])
  for (const y of [[0.35, 1.05], [1.2, 2.25]] as Spot[]) box(x, y, [-0.45, -0.42], { hidden: true, tint: 48, of: 'wood' });
box(DOOR, [2.35, 2.45], [-0.45, -0.38], { hidden: true, tint: 55, of: 'wood' });
box(DOOR, [0, 0.2], [-0.45, 0.15], { ...pale, tint: 130 });
const door = { ...pale, tint: 142 };
for (const x of [[6.28, 6.75], [8.45, 8.92]] as Spot[]) {
  box(x, [0, 2.75], [0, 0.12], door);
  box([x[0] - 0.03, x[1] + 0.03], [0, 0.28], [0, 0.16], door);
  box([x[0] + 0.1, x[1] - 0.1], [0.45, 2.55], [0.12, 0.14], { ...door, tint: 152 });
  run([[0, 2.72], [0.14, 2.74], [0.2, 2.86], [0, 2.88]], [x[0] - 0.04, x[1] + 0.04], door);
}
box([6.28, 8.92], [2.88, 3.4], [0, 0.13], door);
run([[0, 3.36], [0.15, 3.38], [0.2, 3.46], [0.36, 3.52], [0.4, 3.62], [0, 3.68]], [6.08, 9.12], door);
// A lantern on either side.
for (const x of [6.5, 8.68]) {
  box([x - 0.02, x + 0.02], [2.3, 2.36], [0.12, 0.32], iron);
  box([x - 0.08, x + 0.08], [2.2, 2.46], [0.24, 0.4], { hidden: true, tint: 120, of: 'glass' });
  box([x - 0.1, x + 0.1], [2.46, 2.52], [0.22, 0.42], iron);
  box([x - 0.05, x + 0.05], [2.52, 2.6], [0.27, 0.37], iron);
  box([x - 0.05, x + 0.05], [2.1, 2.2], [0.27, 0.37], iron);
}

// The pale base, the bands and the cornice.
for (const x of [[0, 6.25], [8.95, W]] as Spot[]) box(x, [0, 0.82], [0, 0.05], pale);
box([9.35, 10.2], [0.28, 0.52], [0.05, 0.06], iron);
box([0, W], [3.9, 4.08], [0, 0.07], pale);
run([[0, 8.7], [0.05, 8.72], [0.05, 9.05], [0.14, 9.1], [0.18, 9.28], [0, 9.32]], [0, W], {});
run([[0, 19.02], [0.06, 19.05], [0.08, 19.2], [0.14, 19.24], [0.14, 19.36], [0, 19.4]], [0, W], {});
run([[0, 23.95], [0.08, 24.0], [0.1, 24.35], [0.28, 24.45], [0.4, 24.75], [0.5, 24.85], [0.5, 25.12], [0, 25.25]], [0, W], { hidden: true, tint: 108, of: 'limestone' });
for (let x = 0.1; x < W - 0.1; x += 0.36) box([x, x + 0.16], [24.22, 24.42], [0.08, 0.24], { hidden: true, tint: 100, of: 'limestone' });

face(block([0, W], [0, TOP]), 0, {}, [...openings]);
body(h, W, TOP);
// The upper string course turns the corner above the next roofs.
box([W, W + 0.07], [19.02, 19.4], [-2.4, 0], { ...pale, tint: 135 });

export const build = (kit: Kit) => house(kit, h, photos);
