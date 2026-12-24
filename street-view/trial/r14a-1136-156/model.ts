import type { Kit } from '../page.ts';
import { block, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6;
const TOP = 13;

const seen = (px: number, py: number): [number, number] => [302 + px / 2.0718, 304 + py / 2.0718];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0156',
    start: [-19.5, 3, 22.2],
    pairs: [at(0, 0, 0, 362, 948), at(0, 13, 0, 362, 374), at(6, 13, 0, 538, 433), at(6, 0, 0, 536, 929)],
    masks: [
      [seen(390, 0), seen(613, 0), seen(613, 100), seen(470, 95), seen(400, 40)],
      [seen(0, 1292), seen(613, 1292), seen(613, 1500), seen(0, 1500)],
      [seen(335, 1150), seen(400, 1088), seen(470, 1150), seen(470, 1305), seen(335, 1305)],
      [seen(503, 1185), seen(613, 1185), seen(613, 1300), seen(503, 1300)],
      // Our own stoop and balcony, modelled.
      [seen(180, 1100), seen(300, 1110), seen(520, 1260), seen(520, 1300), seen(330, 1300), seen(180, 1150)],
      [seen(170, 660), seen(510, 720), seen(515, 800), seen(440, 815), seen(180, 780)],
    ],
    levels: [11, 125],
  },
];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window } = h;

/** A square-headed window with its sill and lintel. */
const win = (x0: number, x1: number, y0: number, y1: number, z = -0.2) => {
  const c = (x0 + x1) / 2;
  window(c, (x1 - x0) / 2, 0.09, [y0, y1, y1], z, 90);
  box([x0 - 0.1, x1 + 0.1], [y0 - 0.14, y0], [0, 0.15], { twin: c, tint: 80 });
  box([x0 - 0.08, x1 + 0.08], [y1, y1 + 0.2], [0, 0.08], { twin: c, tint: 70 });
};

const parlour = () => {
  const hole = block([0.4, 1.55], [2.45, 5.3]);
  openings.push(hole);
  reveal(hole, [-0.3, 0], { tint: 55 });
  face(hole, -0.3, {});
  box([0.4, 1.55], [4.7, 4.82], [-0.3, -0.18], { tint: 70 });
  box([0.28, 1.67], [5.3, 5.47], [0, 0.18], { tint: 72 });
  win(2.65, 3.8, 3.1, 5.3);
  win(4.1, 5.2, 3.1, 5.3);
  run([[0, 2.8], [0.1, 2.85], [0.12, 2.95], [0, 2.97]], [2.3, W], { tint: 66 });
  run([[0, 5.7], [0.08, 5.75], [0.14, 5.95], [0.2, 6.0], [0.2, 6.08], [0, 6.1]], [0, W], { tint: 68 });
  win(3.6, 4.8, 0.55, 1.75, -0.18);
};

const cornice = (x0: number, x1: number) => {
  run([[0, 12.2], [0.1, 12.25], [0.12, 12.42], [0.05, 12.45], [0.05, 12.75], [0.18, 12.78], [0.45, 12.85], [0.5, 13.02], [0.58, 13.1], [0.6, 13.2], [0, 13.25]], [x0, x1], { tint: 62 });
  for (let x = x0 + 0.1; x < x1 - 0.15; x += 0.5)
    run([[0.05, 12.45], [0.14, 12.47], [0.2, 12.62], [0.42, 12.72], [0.44, 12.86], [0.05, 12.86]], [x, x + 0.16], { tint: 58 });
};

/** The projecting bay of the third floor on its corbelled foot. */
const bay = () => {
  const [a, b] = [1.0, 4.8];
  const c = (a + b) / 2;
  const z = 0.75;
  const panes: Spot[] = [[1.2, 1.85], [2.15, 3.45], [3.75, 4.45]];
  const holes = panes.map(([p, q]) => block([p, q], [9.8, 11.15]));
  face(block([a, b], [9.6, 12.3]), z, {}, holes);
  for (const x of [a, b]) run([[0, 9.6], [z, 9.6], [z, 12.3], [0, 12.3]], [x - 0.005, x + 0.005], { tint: 72 });
  panes.forEach((_, i) => {
    reveal(holes[i]!, [z - 0.18, z], { tint: 55 });
    face(holes[i]!, z - 0.18, {});
  });
  for (const x of [a, 1.9, 3.5, b - 0.2]) box([x, x + 0.2], [9.8, 11.35], [z, z + 0.1], { tint: 75 });
  run([[0, 8.7], [0.3, 8.8], [0.55, 9.0], [z, 9.3], [z + 0.1, 9.4], [z + 0.1, 9.6], [z + 0.18, 9.67], [z + 0.18, 9.8], [0, 9.8]], [a - 0.05, b + 0.05], { twin: c, tint: 68 });
  run([[0, 11.35], [z + 0.06, 11.4], [z + 0.06, 11.9], [z + 0.2, 12.0], [z + 0.28, 12.2], [0, 12.2]], [a - 0.08, b + 0.08], { tint: 68 });
  run([[0, 12.2], [z, 12.2], [z, 12.75], [z + 0.35, 12.85], [z + 0.45, 13.2], [0, 13.25]], [a - 0.1, b + 0.1], { tint: 62 });
};

/** The iron balcony of the second floor on its brackets. */
const balcony = () => {
  const iron = { hidden: true, tint: 40 };
  box([0.9, 5.0], [6.34, 6.44], [0, 0.75], iron);
  for (const y of [6.6, 7.4]) box([0.9, 5.0], [y, y + 0.05], [0.71, 0.75], iron);
  for (let x = 0.9; x < 5.0; x += 0.17) box([x, x + 0.03], [6.44, 7.4], [0.72, 0.74], iron);
  for (const x of [0.9, 4.96]) {
    box([x, x + 0.04], [7.4, 7.45], [0, 0.75], iron);
    for (let z = 0.1; z < 0.7; z += 0.17) box([x, x + 0.03], [6.44, 7.4], [z, z + 0.03], iron);
  }
  for (const x of [1.1, 2.9, 4.75]) run([[0, 5.75], [0.08, 5.78], [0.7, 6.34], [0, 6.34]], [x, x + 0.08], iron);
};

parlour();
win(1.05, 2.0, 6.55, 8.45);
win(3.55, 4.5, 6.55, 8.45);
balcony();
bay();
for (const x of [[0, 0.95], [4.85, W]] as Spot[])
  run([[0, 9.82], [0.12, 9.86], [0.12, 10.0], [0, 10.04]], x, { tint: 70 });
cornice(0, 0.9);
cornice(4.9, W);
run([[0.02, 13.2], [-0.25, 14.2], [-0.55, 15.1], [-0.6, 15.3], [-0.75, 15.3], [-0.75, 13.2]], [0, W], { tint: 90 });

// The tall gabled dormer.
{
  const look = { twin: 2.9, tint: 74 };
  const holes = ([[1.4, 2.3], [3.2, 4.4]] as Spot[]).map((x) => block(x, [13.35, 14.45]));
  const outline: Spot[] = [[1.0, 13.2], [4.8, 13.2], [4.8, 14.9], [3.9, 15.0], [2.9, 16.5], [1.9, 15.0], [1.0, 14.9]];
  face(outline, 0.1, look, holes);
  reveal(outline, [-0.8, 0.1], look);
  for (const hole of holes) {
    reveal(hole, [-0.08, 0.1], { tint: 55 });
    face(hole, -0.08, {});
  }
  for (const x of [1.0, 2.45, 3.0, 4.6]) box([x, x + 0.2], [13.2, 14.85], [0.1, 0.2], look);
  box([0.9, 4.9], [14.75, 14.95], [-0.8, 0.28], look);
  slab([[1.8, 14.95], [2.9, 16.65], [4.0, 14.95], [3.8, 14.95], [2.9, 16.35], [2.0, 14.95]], [-0.8, 0.24], look);
  box([2.84, 2.96], [16.5, 17.0], [-0.06, 0.06], { tint: 60 });
}

face(block([0, W], [0, TOP + 0.2]), 0, {}, [...openings]);
body(h, W, TOP + 0.2);
const before = h.parts.length;
stoop(h, { left: 0.3, width: 1.9, landing: 2.45, steps: 13, run: 0.29, sides: 'parapet' });
for (const p of h.parts.slice(before)) p.look = { hidden: true, tint: p.look?.tint ?? 70 };

export const build = (kit: Kit) => house(kit, h, photos);
