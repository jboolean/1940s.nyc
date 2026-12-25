/** Block 2215 lot 510: right half of a brick pair, with a high stoop and a garage. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 5.7;
const D = 12;
const seen = (px: number, py: number): [number, number] => [402 + px / 1.8382, 196 + py / 1.8382];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0510',
    start: [7.5, 2.2, 19.9],
    pairs: [
      at(0, 0, 0, 462, 920),
      at(0, 9.2, 0, 462, 311),
      at(5.7, 9.2, 0, 849, 266),
      at(5.7, 0, 0, 850, 932),
    ],
    masks: [
      // The sky and the trees.
      [
        seen(-30, 230), seen(36, 208), seen(94, 200), seen(130, 192), seen(196, 178), seen(220, 200), seen(314, 192),
        seen(312, 152), seen(444, 100), seen(588, 116), seen(588, 156), seen(690, 146), seen(714, 108),
        seen(798, 98), seen(830, 118), seen(880, 260), seen(926, 470), seen(960, 480), seen(960, -30), seen(-30, -30),
      ],
      // The stump, the hedge, the bush and the stones.
      [seen(545, 1100), seen(596, 1095), seen(588, 1445), seen(545, 1445)],
      [seen(570, 1262), seen(725, 1245), seen(725, 1385), seen(570, 1385)],
      [
        seen(684, 1070), seen(740, 1010), seen(822, 1000), seen(822, 920), seen(960, 920), seen(960, 1400),
        seen(715, 1400), seen(722, 1240), seen(690, 1140),
      ],
      // The board.
      [seen(-30, 1385), seen(90, 1385), seen(118, 1322), seen(145, 1385), seen(310, 1385), seen(310, 1510), seen(-30, 1510)],
    ],
    levels: [0, 213],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face } = h;
const plain = (tint: number) => ({ hidden: true, tint });

/** A hole whose glass, a little back, wears the photo. */
const light = (x: Spot, y: Spot, back = -0.12) => {
  const hole = block(x, y);
  openings.push(hole);
  reveal(hole, [back, 0], plain(120));
  face(hole, back, {});
};
for (const x of [[1.25, 2.1], [2.62, 3.46], [4, 4.85]] as Spot[]) light(x, [6.07, 7.9]);
light([2.22, 4.66], [3.01, 4.89]);
light([0.12, 1.02], [2.35, 4.87], -0.15);

// The wall up to its stepped parapet, with a stone coping.
const line: Spot[] = [
  [0, 9.18], [0.18, 9.18], [0.18, 9.37], [0.8, 9.37], [0.93, 9.13], [1.75, 9.13], [1.75, 9.46], [2.82, 9.75],
  [3.95, 9.48], [3.95, 9.14], [4.75, 9.14], [4.75, 9.24], [4.95, 9.24], [4.95, 9.43], [5.55, 9.43], [5.55, 9.22], [W, 9.22],
];
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, openings);
for (const [i, [a, y]] of line.slice(0, -1).entries()) {
  const [b, z] = line[i + 1];
  if (b - a < 0.1) continue;
  slab([[a, 8.9], [b, 8.9], [b, z], [a, y]], [-0.28, -0.01], plain(80));
  slab([[a, y - 0.08], [b, z - 0.08], [b, z], [a, y]], [-0.31, 0.05], plain(195));
}

// The stoop: brick steps between brick walls with a white coping.
const LAND = 2.3;
const EDGE = 1;
const FOOT = 3.05;
for (const x of [[-0.03, 0.2], [1.04, 1.28]] as Spot[]) {
  run([[0, 0], [FOOT + 0.1, 0], [FOOT + 0.1, 0.97], [FOOT, 0.97], [EDGE, 2.32], [EDGE, 2.68], [0, 2.68]], x, {});
  const wide: Spot = [x[0] - 0.03, x[1] + 0.03];
  box(wide, [2.68, 2.75], [0, EDGE + 0.04], plain(165));
  run([[EDGE, 2.32], [EDGE, 2.41], [FOOT, 1.06], [FOOT + 0.25, 1.06], [FOOT + 0.25, 0.97], [FOOT, 0.97]], wide, plain(238));
}
const N = 11;
const inside: Spot = [0.2, 1.04];
box(inside, [0, LAND], [0, EDGE], plain(78));
for (let i = 1; i < N; i++) {
  const z = EDGE + (i - 1) * 0.2;
  const y = LAND - (i * LAND) / N;
  box(inside, [0, y - 0.07], [z, z + 0.2], plain(58));
  box(inside, [y - 0.07, y], [z, z + 0.22], plain(92));
}

// The plain brick side.
corner(h, 'right', W, (wall) => {
  wall.face(block([0, D], [0, 9.15]), 0, {}, [...wall.openings]);
  wall.box([0, D], [9.1, 9.2], [-0.28, 0.04], plain(120));
});
body(h, W, 8.95, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
