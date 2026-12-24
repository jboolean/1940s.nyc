import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6;
const TOP = 13;

const seen = (px: number, py: number): [number, number] => [35 + px / 1.7857, 215 + py / 1.7857];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0156',
    start: [-8.4, 2.4, 20.2],
    pairs: [at(0, 0, 0, 95, 975), at(0, 13, 0, 98, 285), at(6, 13, 0, 362, 374), at(6, 0, 0, 362, 948)],
    masks: [
      [seen(400, 0), seen(691, 0), seen(691, 200), seen(560, 40), seen(520, 130), seen(400, 20)],
      [seen(0, 1145), seen(130, 1145), seen(130, 1500), seen(0, 1500)],
      [seen(215, 1262), seen(691, 1262), seen(691, 1500), seen(215, 1500)],
      // Our own stoop, modelled.
      [seen(170, 1050), seen(330, 1085), seen(455, 1235), seen(455, 1262), seen(340, 1262), seen(150, 1100)],
    ],
    levels: [6, 139],
  },
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-24.9, 1.5, 21.9],
    pairs: [at(0, 0, 0, 440, 950), at(0, 13, 0, 432.5, 466.1), at(6, 13, 0, 565.7, 520.5), at(6, 0, 0, 569.2, 937.7)],
    masks: [
      [[325, 945], [755, 945], [755, 1042], [325, 1042]],
      [[503, 843], [570, 843], [570, 950], [503, 950]],
      [[563, 895], [700, 895], [700, 955], [563, 955]],
    ],
    levels: [24, 152],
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
  const hole = block([0.55, 1.8], [2.45, 5.3]);
  openings.push(hole);
  reveal(hole, [-0.3, 0], { tint: 55 });
  face(hole, -0.3, {});
  box([0.55, 1.8], [4.7, 4.82], [-0.3, -0.18], { tint: 70 });
  box([0.43, 1.92], [5.3, 5.47], [0, 0.18], { tint: 72 });
  win(2.65, 3.75, 3.1, 5.25);
  win(4.05, 5.15, 3.1, 5.25);
  run([[0, 2.8], [0.1, 2.85], [0.12, 2.95], [0, 2.97]], [2.45, W], { tint: 66 });
  run([[0, 5.75], [0.08, 5.8], [0.14, 6.0], [0.2, 6.05], [0.2, 6.13], [0, 6.15]], [0, W], { tint: 68 });
  win(4.2, 5.3, 0.5, 1.75, -0.18);
};

const cornice = () => {
  run([[0, 12.2], [0.1, 12.25], [0.12, 12.42], [0.05, 12.45], [0.05, 12.75], [0.18, 12.78], [0.45, 12.85], [0.5, 13.02], [0.58, 13.1], [0.6, 13.2], [0, 13.25]], [0, W], { tint: 62 });
  for (let x = 0.1; x < W - 0.15; x += 0.72)
    run([[0.05, 12.45], [0.14, 12.47], [0.2, 12.62], [0.42, 12.72], [0.44, 12.86], [0.05, 12.86]], [x, x + 0.16], { tint: 58 });
};

const mansard = () => {
  run([[0.02, 13.2], [-0.25, 14.2], [-0.55, 15.1], [-0.6, 15.3], [-0.75, 15.3], [-0.75, 13.2]], [0, W], { tint: 90 });
};

/** A gabled dormer with an arched window and a finial. */
const dormer = (x0: number, x1: number, eave: number, peak: number, [a, b]: Spot) => {
  const c = (x0 + x1) / 2;
  const look = { twin: c, tint: 74 };
  const hole = arched(a, b, 13.35, 14.1, 14.5);
  const outline: Spot[] = [[x0, 13.2], [x1, 13.2], [x1, eave], [c, peak], [x0, eave]];
  face(outline, 0.1, look, [hole]);
  reveal(outline, [-0.8, 0.1], look);
  reveal(hole, [-0.08, 0.1], { tint: 55 });
  face(hole, -0.08, { tint: 140 });
  for (const x of [x0, x1 - 0.14]) box([x, x + 0.14], [13.2, eave], [0.1, 0.18], look);
  box([x0 - 0.1, x1 + 0.1], [eave - 0.12, eave + 0.04], [-0.8, 0.28], look);
  slab([[x0 - 0.1, eave], [c, peak + 0.14], [x1 + 0.1, eave], [x1 - 0.08, eave], [c, peak - 0.08], [x0 + 0.08, eave]], [-0.8, 0.24], look);
  box([c - 0.06, c + 0.06], [peak, peak + 0.45], [-0.06, 0.06], { tint: 60 });
};

/** The great round arch of the second floor, two arched windows deep inside. */
const greatArch = (x0: number, x1: number) => {
  const c = (x0 + x1) / 2;
  const hole = arched(x0, x1, 6.6, 7.9, 9.3);
  openings.push(hole);
  reveal(hole, [-0.4, 0], { tint: 55 });
  const panes: Spot[] = [[x0 + 0.05, c - 0.17], [c + 0.17, x1 - 0.05]];
  const holes = panes.map(([a, b]) => arched(a, b, 6.65, 7.7, 8.3));
  face(hole, -0.4, {}, holes);
  for (const p of holes) {
    reveal(p, [-0.55, -0.4], { tint: 55 });
    face(p, -0.55, {});
  }
  box([c - 0.09, c + 0.09], [6.65, 7.85], [-0.4, -0.26], { tint: 75 });
  band([x0 - 0.45, x1 + 0.45], 7.9, 9.75, 0.45, [0, 0.14], { twin: c });
  box([c - 0.2, c + 0.2], [9.25, 9.8], [0, 0.22], {});
  for (const x of [x0 - 0.55, x1 + 0.05]) box([x, x + 0.5], [7.75, 8.0], [0, 0.18], { tint: 65 });
  box([x0 - 0.15, x1 + 0.15], [6.45, 6.61], [0, 0.18], { tint: 75 });
  box([x0, c - 0.1], [6.22, 6.4], [0, 0.06], {});
  box([c + 0.1, x1], [6.22, 6.4], [0, 0.06], {});
};

parlour();
greatArch(1.3, 4.5);
win(0.9, 1.85, 10.05, 11.85);
win(3.85, 4.8, 10.05, 11.85);
for (const [a, b] of [[0, 0.75], [2.0, 3.7], [4.95, 6]] as Spot[]) box([a, b], [11.35, 11.49], [0, 0.07], { tint: 70 });
run([[0, 9.82], [0.14, 9.86], [0.14, 10.0], [0, 10.04]], [0, W], { tint: 70 });
cornice();
mansard();
dormer(0.55, 2.1, 14.75, 15.7, [0.85, 1.8]);
dormer(3.45, 5.0, 14.75, 15.7, [3.75, 4.7]);

face(block([0, W], [0, TOP + 0.2]), 0, {}, [...openings]);
body(h, W, TOP + 0.2);
const before = h.parts.length;
stoop(h, { left: 0.45, width: 1.9, landing: 2.45, steps: 13, run: 0.29, sides: 'parapet' });
for (const p of h.parts.slice(before)) p.look = { hidden: true, tint: p.look?.tint ?? 70 };

export const build = (kit: Kit) => house(kit, h, photos);
