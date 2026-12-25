/** Block 2215 lot 515: Queen Anne frame house with a columned porch, gables and a turret. */
import { ConeGeometry, CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, corner } from '../row.ts';

/** The house's right side stands a little within its 12 m. */
const W = 11.5;
const D = 15;
const seen = (px: number, py: number): [number, number] => [0 + px / 1.1000, 345 + py / 1.1000];
/** A mask along a branch: half its width, and its middle line. */
const limb = (half: number, ...line: Spot[]): Spot[] => [
  ...line.map(([x, y]) => seen(x - half, y)),
  ...[...line].reverse().map(([x, y]) => seen(x + half, y)),
];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0515',
    start: [19.4, 1, 23.8],
    pairs: [
      at(0, 0, 0, 22, 875),
      at(0, 8, 0, 30, 465),
      at(12, 8, 0, 622, 415),
      at(12, 0, 0, 602, 890),
    ],
    masks: [
      // The street tree and its limbs.
      limb(17, [477, 700], [480, 460]),
      limb(11, [478, 470], [462, 300], [458, 120], [462, -60]),
      limb(9, [492, 460], [535, 330], [572, 150], [590, -40]),
      limb(5, [468, 335], [380, 240], [270, 130], [190, -10]),
      limb(5, [455, 130], [400, 0]),
      limb(5, [12, 395], [60, 290], [95, 130], [150, -10]),
      limb(4, [95, 330], [200, 150], [275, 60]),
      // The board, the hedge and its fence, the drain pipe.
      [seen(8, 426), seen(60, 426), seen(60, 472), seen(8, 472)],
      [seen(0, 552), seen(365, 552), seen(365, 700), seen(0, 700)],
      [seen(365, 562), seen(515, 562), seen(515, 700), seen(365, 700)],
      limb(4, [148, 270], [142, 420], [134, 550]),
      // The garage and the houses behind.
      [
        seen(694, 498), seen(870, 402), seen(1050, 490), seen(1050, 700), seen(660, 700), seen(668, 590), seen(694, 590),
      ],
      [
        seen(832, 55), seen(806, 55), seen(806, -100), seen(1100, -100), seen(1100, 500), seen(868, 400), seen(868, 270),
      ],
      // The sky.
      [seen(698, 72), seen(702, 40), seen(690, -5), seen(806, -5), seen(806, 58)],
      [seen(236, -5), seen(318, -5), seen(288, 42)],
      [seen(0, -100), seen(52, -5), seen(24, 90), seen(26, 128), seen(0, 128)],
    ],
    levels: [16, 196],
  },
];

const h = maker();
const { box, slab, run, face, add } = h;
const plain = (tint: number) => ({ hidden: true, tint });

// The body of the house, and the front wall that wears the photo.
face(block([0, 10.4], [0, 7.8]), 0, {}, []);
box([0, 10.3], [0, 6.6], [-D, -0.05], {});
box([10.3, W - 0.02], [0, 6.6], [-D, -1.05], {});
box([0, 9.3], [6.6, 7.8], [-12, -0.05], {});

/** A gable to the street: its wall, its roof behind and its rakes. */
const gable = (a: number, b: number, x: number, top: number, back: number) => {
  slab([[a, 7.8], [b, 7.8], [x, top]], [back, 0.12], {});
  slab([[a - 0.25, 7.72], [x, top], [x, top + 0.2], [a - 0.45, 7.8]], [back, 0.42], {});
  slab([[b + 0.25, 7.72], [b + 0.45, 7.8], [x, top + 0.2], [x, top]], [back, 0.42], {});
};
gable(0.75, 4.4, 2.55, 9.95, -9);
gable(4.4, 9.0, 6.7, 10.9, -12);
// The eaves under them.
run([[0, 7.6], [0.15, 7.62], [0.38, 7.78], [0.45, 7.95], [0.1, 8]], [0.4, 9.3], {});

/** Eight sided turret, from its plan as x and z. */
const PLAN: Spot[] = [
  [9.1, 0.03], [10.4, 0.03], [W, -1], [W, -2.4], [10.4, -3.4], [9.1, -3.4], [8.2, -2.4], [8.2, -1],
];
const ring = (grow: number, [low, top]: Spot) => {
  const shape = new Shape();
  for (const [i, [x, z]] of PLAN.entries()) {
    const px = 9.85 + (x - 9.85) * grow;
    const py = 1.7 - (z + 1.7) * grow;
    if (i) shape.lineTo(px, py);
    else shape.moveTo(px, py);
  }
  const solid = new ExtrudeGeometry(shape, { depth: top - low, bevelEnabled: false });
  solid.rotateX(-Math.PI / 2);
  solid.translate(0, low, 0);
  return solid;
};
add(ring(1, [0, 9]), {});
add(ring(1.06, [8.9, 9.12]), {});
add(ring(1.14, [9.12, 9.4]), {});
const spire = new ConeGeometry(2.12, 3, 8);
spire.rotateY(Math.PI / 8);
spire.translate(9.85, 10.9, -1.7);
add(spire, {});
// The small tower at the left corner.
box([0, 1.5], [7.7, 9], [-2.4, -0.4], {});
box([-0.15, 1.65], [9, 9.25], [-2.55, -0.25], {});
const cap = new ConeGeometry(1.3, 1.9, 4);
cap.rotateY(Math.PI / 4);
cap.translate(0.75, 10.2, -1.4);
add(cap, {});

// The porch: clapboard foot, columns, beam and roof. Its right part stands further out.
const RAIL = 2.44;
const LEFT = 9.15;
const RIGHT = 11.45;
box([0, 2.25], [0, RAIL], [2.8, 3], { borrow: [4.1, 0] });
box([2.25, LEFT], [0, RAIL], [2.8, 3], {});
box([LEFT, RIGHT], [0, RAIL], [4.05, 4.25], {});
box([LEFT, LEFT + 0.2], [0, RAIL], [2.8, 4.05], {});
box([RIGHT - 0.2, RIGHT], [0, RAIL], [2.4, 4.05], {});
box([0, 0.2], [0, RAIL], [0, 2.8], plain(150));
box([0, LEFT], [RAIL, RAIL + 0.06], [2.72, 3.08], plain(95));
box([LEFT - 0.05, RIGHT + 0.05], [RAIL, RAIL + 0.06], [3.97, 4.33], plain(95));
box([RIGHT - 0.28, RIGHT + 0.05], [RAIL, RAIL + 0.06], [2.4, 3.97], plain(95));
box([0.1, RIGHT - 0.1], [1.6, 1.75], [0, 2.8], plain(70));
box([LEFT + 0.1, RIGHT - 0.1], [1.6, 1.75], [2.8, 4.05], plain(70));
const column = (x: number, z: number) => {
  const shaft = new CylinderGeometry(0.085, 0.11, 4.33 - RAIL, 14);
  shaft.translate(x, (4.33 + RAIL) / 2, z);
  add(shaft, plain(205));
  box([x - 0.14, x + 0.14], [RAIL + 0.06, RAIL + 0.14], [z - 0.14, z + 0.14], plain(195));
  box([x - 0.14, x + 0.14], [4.24, 4.33], [z - 0.14, z + 0.14], plain(210));
};
for (const x of [0.15, 1.5, 2.35, 3.91, 4.74, 5.58, 8.03]) column(x, 2.9);
for (const x of [9.3, 9.62, 11.02, 11.32]) column(x, 4.12);
for (const z of [1.35, 0.95]) column(11.32, z);
box([0, LEFT], [4.32, 4.62], [2.75, 3], {});
box([LEFT, RIGHT], [4.32, 4.62], [4, 4.25], {});
box([LEFT, LEFT + 0.25], [4.32, 4.62], [2.75, 4], {});
box([RIGHT - 0.25, RIGHT], [4.32, 4.62], [-0.9, 4], {});
run([[0, 4.6], [3.15, 4.6], [3.3, 4.78], [3.3, 4.84], [0, 5.35]], [-0.1, LEFT - 0.15], {});
run(
  [[-1, 4.6], [4.4, 4.6], [4.55, 4.78], [4.55, 4.84], [2.8, 5.1], [0, 5.35], [-1, 5.35]],
  [LEFT - 0.15, RIGHT + 0.12],
  {}
);

// The stair up its right side, with rails and newels.
const STAIR: Spot = [RIGHT + 0.03, 12.35];
const FLOOR = 1.75;
box(STAIR, [0, FLOOR], [0.7, 2.4], plain(105));
for (let i = 1; i < 9; i++) {
  const y = FLOOR - (i * FLOOR) / 9;
  const z = 2.4 + (i - 1) * 0.29;
  box(STAIR, [0, y - 0.04], [z, z + 0.29], plain(62));
  box(STAIR, [y - 0.04, y], [z, z + 0.32], plain(105));
}
const near = STAIR[1] - 0.04;
for (const x of [STAIR[0] + 0.06, near]) {
  for (const up of [0.12, 0.78])
    run(
      [[2.4, FLOOR + up], [2.4, FLOOR + up + 0.08], [4.8, 0.28 + up], [4.8, 0.2 + up]],
      [x - 0.035, x + 0.035],
      plain(165)
    );
  for (let z = 2.5; z < 4.75; z += 0.14) {
    const y = FLOOR - ((z - 2.4) * 1.55) / 2.4;
    box([x - 0.02, x + 0.02], [y + 0.14, y + 0.8], [z, z + 0.04], plain(165));
  }
  box([x - 0.08, x + 0.08], [0, 1.12], [4.75, 4.91], plain(150));
  box([x - 0.11, x + 0.11], [1.12, 1.17], [4.72, 4.94], plain(165));
}
for (const up of [0.12, 0.78])
  box([near - 0.035, near + 0.035], [FLOOR + up, FLOOR + up + 0.08], [0.7, 2.4], plain(165));
for (let z = 0.75; z < 2.35; z += 0.14)
  box([near - 0.02, near + 0.02], [FLOOR + 0.14, FLOOR + 0.8], [z, z + 0.04], plain(165));
box([near - 0.06, near + 0.06], [FLOOR, FLOOR + 0.95], [2.34, 2.46], plain(165));

// The right side: stone below, shingles above, and a gable of its own.
corner(h, 'right', W, (wall) => {
  wall.face(block([1, D], [0, 6.6]), 0, {}, []);
  wall.box([5.4, 14.6], [4.6, 6.7], [0, 0.3], {});
  wall.slab([[5, 6.6], [15, 6.6], [10, 11]], [-5, 0.35], {});
  wall.slab([[4.6, 6.4], [10, 11], [10, 11.2], [4.4, 6.5]], [-5, 0.7], {});
  wall.slab([[15.4, 6.4], [15.6, 6.5], [10, 11.2], [10, 11]], [-5, 0.7], {});
  wall.run([[0, 6.4], [0.4, 6.5], [0.4, 6.62], [-1.8, 7.8], [-1.8, 6.4]], [2.3, 5], {});
});

export const build = (kit: Kit) => house(kit, h, photos);
