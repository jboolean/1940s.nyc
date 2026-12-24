import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot, stoop } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 6;
const TOP = 13;

const seen = (px: number, py: number): [number, number] => [0 + px / 1.7162, 218 + py / 1.7162];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-16.7, 1.9, 21.5],
    pairs: [at(0, 0, 0, 42, 1012), at(0, 13, 0, 45, 288), at(6, 13, 0, 280, 378), at(6, 0, 0, 278, 992)],
    masks: [
      [seen(150, 0), seen(583, 0), seen(583, 250), seen(500, 130), seen(430, 120), seen(330, 50), seen(240, 0)],
      [seen(45, 1045), seen(125, 1100), seen(250, 1105), seen(410, 1240), seen(410, 1365), seen(235, 1365), seen(225, 1295), seen(50, 1110)],
      [seen(425, 1160), seen(465, 1160), seen(480, 1200), seen(470, 1400), seen(415, 1400), seen(405, 1250)],
    ],
    levels: [1, 89],
  },
  {
    id: 'nynyma_rec0040_1_01136_0154',
    start: [-24.8, 1.6, 22.2],
    pairs: [at(0, 0, 0, 406.6, 982.5), at(0, 13, 0, 372.4, 394.2), at(6, 13, 0, 538.2, 444.4), at(6, 0, 0, 566.2, 968)],
    masks: [
      [[303, 945], [710, 945], [710, 1040], [303, 1040]],
      [[470, 848], [532, 848], [532, 950], [470, 950]],
      [[553, 885], [678, 885], [678, 950], [553, 950]],
    ],
    levels: [5, 140],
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
  const hole = block([0.15, 1.35], [2.55, 5.35]);
  openings.push(hole);
  reveal(hole, [-0.3, 0], { tint: 55 });
  face(hole, -0.3, {});
  box([0.15, 1.35], [4.75, 4.87], [-0.3, -0.18], { tint: 70 });
  box([0.03, 1.47], [5.35, 5.52], [0, 0.18], { tint: 72 });
  win(2.3, 3.5, 3.15, 5.3);
  win(3.8, 4.95, 3.15, 5.3);
  run([[0, 2.85], [0.1, 2.9], [0.12, 3.0], [0, 3.02]], [2.15, W], { tint: 66 });
  run([[0, 5.8], [0.08, 5.85], [0.14, 6.05], [0.2, 6.1], [0.2, 6.18], [0, 6.2]], [0, W], { tint: 68 });
  win(3.4, 4.6, 0.55, 1.85, -0.18);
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
  const hole = arched(x0, x1, 6.65, 7.9, 9.35);
  openings.push(hole);
  reveal(hole, [-0.4, 0], { tint: 55 });
  const panes: Spot[] = [[x0 + 0.05, c - 0.17], [c + 0.17, x1 - 0.05]];
  const holes = panes.map(([a, b]) => arched(a, b, 6.7, 7.75, 8.35));
  face(hole, -0.4, {}, holes);
  for (const p of holes) {
    reveal(p, [-0.55, -0.4], { tint: 55 });
    face(p, -0.55, {});
  }
  box([c - 0.09, c + 0.09], [6.7, 7.9], [-0.4, -0.26], { tint: 75 });
  band([x0 - 0.45, x1 + 0.45], 7.9, 9.8, 0.45, [0, 0.14], { twin: c });
  box([c - 0.2, c + 0.2], [9.3, 9.85], [0, 0.22], {});
  for (const x of [x0 - 0.55, x1 + 0.05]) box([x, x + 0.5], [7.75, 8.0], [0, 0.18], { tint: 65 });
  box([x0 - 0.15, x1 + 0.15], [6.5, 6.66], [0, 0.18], { tint: 75 });
  box([x0, c - 0.1], [6.25, 6.45], [0, 0.06], {});
  box([c + 0.1, x1], [6.25, 6.45], [0, 0.06], {});
};

parlour();
greatArch(1.25, 4.45);
win(0.7, 1.75, 10.05, 11.8);
win(3.85, 4.9, 10.05, 11.8);
for (const [a, b] of [[0, 0.8], [4.95, 6]] as Spot[]) box([a, b], [8.85, 8.99], [0, 0.07], { tint: 70 });
for (const [a, b] of [[0, 0.55], [1.9, 3.7], [5.05, 6]] as Spot[]) box([a, b], [11.35, 11.49], [0, 0.07], { tint: 70 });
run([[0, 9.82], [0.14, 9.86], [0.14, 10.0], [0, 10.04]], [0, W], { tint: 70 });
cornice();
mansard();
dormer(0.45, 2.1, 15.2, 16.4, [0.8, 1.75]);
dormer(3.55, 5.2, 14.75, 15.7, [3.9, 4.85]);

face(block([0, W], [0, TOP + 0.2]), 0, {}, [...openings]);
body(h, W, TOP + 0.2);
const before = h.parts.length;
stoop(h, { left: 0.05, width: 2.0, landing: 2.55, steps: 13, run: 0.29, sides: 'parapet' });
for (const p of h.parts.slice(before)) p.look = { hidden: true, tint: p.look?.tint ?? 70 };

export const build = (kit: Kit) => house(kit, h, photos);
