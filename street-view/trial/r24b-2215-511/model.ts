/** Block 2215 lot 511: left half of a brick pair, with a high stoop and a garage. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 5.7;
const TOP = 9.1;
const seen = (px: number, py: number): [number, number] => [68 + px / 1.9763, 241 + py / 1.9763];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0510',
    start: [12.8, 1.6, 19.5],
    pairs: [
      at(0, 0, 0, 128, 907),
      at(0, 9.2, 0, 141, 348),
      at(5.7, 9.2, 0, 462, 311),
      at(5.7, 0, 0, 462, 920),
    ],
    masks: [
      // What stands behind the parapet.
      [
        seen(130, 203), seen(168, 200), seen(170, 184), seen(228, 180), seen(246, 203), seen(333, 193),
        seen(333, 154), seen(454, 108), seen(588, 124), seen(588, 164), seen(670, 154), seen(698, 132),
        seen(702, 118), seen(764, 112), seen(800, 118), seen(900, 100), seen(900, -30), seen(130, -30),
      ],
      // The stoop of the next house.
      [
        seen(688, 970), seen(785, 980), seen(910, 968), seen(910, 1360), seen(535, 1360), seen(532, 1212),
        seen(580, 1210), seen(690, 1018),
      ],
      // The bush, and the board.
      [seen(365, 1260), seen(400, 1205), seen(490, 1185), seen(545, 1220), seen(545, 1365), seen(390, 1360)],
      [seen(495, 1395), seen(760, 1395), seen(780, 1330), seen(820, 1395), seen(910, 1395), seen(910, 1510), seen(495, 1510)],
    ],
    levels: [16, 220],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_02215_0511',
    start: [9.7, 1.9, 18.7],
    pairs: [
      at(0, 0, 0, 336.1, 878.4),
      at(0, 9.2, 0, 339.3, 307.7),
      at(5.7, 9.2, 0, 689.8, 260),
      at(5.7, 0, 0, 694.3, 898),
    ],
    masks: [
      [
        [338, 306], [352, 292], [388, 290], [400, 302], [444, 294], [444, 272], [510, 249], [580, 260],
        [580, 280], [628, 274], [644, 252], [700, 242], [700, 0], [338, 0],
      ],
      [[654, 700], [700, 705], [785, 700], [785, 905], [600, 905], [604, 832], [655, 735]],
      [[512, 850], [535, 820], [590, 825], [612, 850], [612, 912], [515, 910]],
      [[190, 912], [320, 912], [333, 885], [348, 912], [432, 912], [432, 970], [190, 970]],
    ],
    levels: [8, 214],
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
for (const x of [[1.4, 2.22], [2.7, 3.53], [4, 4.85]] as Spot[]) light(x, [6.04, 7.9]);
light([2.25, 4.6], [3.04, 4.92]);
light([0.35, 1.2], [2.35, 4.87], -0.15);

// The wall up to its stepped parapet, with a stone coping.
const line: Spot[] = [
  [0, 9.18], [0.25, 9.18], [0.25, 9.38], [0.88, 9.38], [0.96, 9.13], [1.8, 9.13], [1.8, 9.48], [2.88, 9.74],
  [4.03, 9.46], [4.03, 9.14], [5, 9.17], [5, 9.4], [5.55, 9.4], [5.55, 9.2], [W, 9.2],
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
const EDGE = 1.08;
const FOOT = 3;
for (const x of [[-0.1, 0.15], [1.17, 1.42]] as Spot[]) {
  run([[0, 0], [FOOT + 0.1, 0], [FOOT + 0.1, 0.97], [FOOT, 0.97], [EDGE, 2.32], [EDGE, 2.68], [0, 2.68]], x, {});
  const wide: Spot = [x[0] - 0.03, x[1] + 0.03];
  box(wide, [2.68, 2.75], [0, EDGE + 0.04], plain(165));
  run([[EDGE, 2.32], [EDGE, 2.41], [FOOT, 1.06], [FOOT + 0.25, 1.06], [FOOT + 0.25, 0.97], [FOOT, 0.97]], wide, plain(238));
}
const N = 11;
const inside: Spot = [0.15, 1.17];
box(inside, [0, LAND], [0, EDGE], plain(78));
for (let i = 1; i < N; i++) {
  const z = EDGE + (i - 1) * 0.19;
  const y = LAND - (i * LAND) / N;
  box(inside, [0, y - 0.07], [z, z + 0.19], plain(58));
  box(inside, [y - 0.07, y], [z, z + 0.21], plain(92));
}
body(h, W, 8.95);

export const build = (kit: Kit) => house(kit, h, photos);
