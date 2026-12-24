/**
 * 23 Bowery (block 289 lot 10) in 1940: a low shop of one floor with bands of
 * pale glass over its windows, the Kee Hong noodle works, and the railing of
 * the cellar stair that it shares with 25 Bowery.
 */
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { bar, type Board, letter, shell, shot, sign } from './row.ts';

const W = 7.34;
const LEFT = 24.8;
const TOP = 5.4;

export const photos = [
  shot('0008', LEFT, [
    // Number 25: its cornice, curtains, pilaster and Harry's sign.
    [
      [0, 0],
      [104, 0],
      [106, 350],
      [193, 440],
      [194, 462],
      [160, 505],
      [284, 480],
      [284, 505],
      [276, 712],
      [125, 712],
      [131, 540],
      [102, 560],
      [84, 1010],
      [84, 1500],
      [0, 1500],
    ],
    // The noodle works' own sign, the gate and the posts are built.
    [
      [286, 674],
      [440, 674],
      [440, 768],
      [308, 768],
      [308, 684],
    ],
    [
      [96, 815],
      [144, 818],
      [144, 798],
      [232, 812],
      [232, 965],
      [300, 965],
      [300, 1080],
      [80, 1080],
    ],
    [
      [264, 930],
      [298, 930],
      [298, 1080],
      [264, 1080],
    ],
  ]),
  shot('0010', LEFT, [
    [
      [0, 0],
      [431, 0],
      [431, 485],
      [492, 540],
      [476, 588],
      [545, 570],
      [537, 712],
      [450, 712],
      [450, 600],
      [434, 620],
      [434, 1500],
      [0, 1500],
    ],
    [
      [570, 652],
      [700, 640],
      [700, 725],
      [576, 725],
    ],
    [
      [438, 762],
      [464, 755],
      [522, 760],
      [522, 855],
      [530, 832],
      [566, 832],
      [566, 950],
      [430, 950],
    ],
  ]),
];

const h = maker();
const { box, face, slab, run, reveal } = h;

// The bands of glass, each held by a wooden moulding, and the parapet.
face(block([0, W], [3.4, TOP]), 0, { tint: 190 });
for (const y of [5.36, 4.8, 4.3, 3.76])
  run(
    [
      [0, y - 0.05],
      [0.05, y - 0.05],
      [0.06, y + 0.03],
      [0, y + 0.05],
    ],
    [0, W],
    { tint: 90 }
  );
run(
  [
    [0, 3.14],
    [0.07, 3.16],
    [0.1, 3.24],
    [0.14, 3.3],
    [0.14, 3.38],
    [0, 3.42],
  ],
  [0.05, W - 0.05],
  { tint: 150 }
);

// Posts between the windows.
const posts: Spot[] = [
  [0, 0.42],
  [1.5, 1.86],
  [6.86, W],
];
for (const [i, x] of posts.entries())
  box(x, [0, 3.2], [-0.14, 0.05], { tint: 150, hidden: i === 1 });
for (const x of [3.6, 4.94])
  box([x - 0.025, x + 0.025], [0.55, 3.16], [-0.03, 0.03], { tint: 190 });
// Two show windows and, between them, the door set back.
const BACK = -1.15;
const windows: Spot[] = [
  [0.42, 1.5],
  [1.86, 3.6],
  [4.94, 6.86],
];
for (const [x0, x1] of windows) {
  // The gate and Harry's sign hide the first one.
  face(block([x0, x1], [0.55, 3.16]), -0.04, {
    tint: 46,
    hidden: x0 < 1,
  });
  run(
    [
      [-0.04, 0.46],
      [0.05, 0.48],
      [0.06, 0.55],
      [-0.04, 0.57],
    ],
    [x0, x1],
    { tint: 150 }
  );
  face(block([x0, x1], [0, 0.48]), 0.02, { tint: 80, hidden: x0 < 1 });
  // The grating of the cellar.
  if (x1 - x0 > 1.5) {
    const at = x1 - 1.35;
    slab(block([at, at + 0.95], [0.1, 0.42]), [0.02, 0.045], { tint: 110 });
  }
}
const side = { hidden: true, tint: 58 };
reveal(block([3.6, 4.94], [0, 3.16]).reverse(), [BACK, 0], side);
face(block([3.6, 4.94], [0, 3.16]), BACK, { hidden: true, tint: 34 });
slab(
  block([3.78, 4.76], [0.04, 2.35]),
  [BACK, BACK + 0.05],
  { hidden: true, tint: 62 },
  [block([3.92, 4.62], [0.95, 2.2])]
);
box([3.75, 4.8], [2.35, 2.45], [BACK, BACK + 0.08], { hidden: true, tint: 70 });
box([3.6, 4.94], [0, 0.1], [BACK, 0.03], { hidden: true, tint: 96 });

// The iron lattice gate that stands open before the left window.
const gate = { hidden: true, tint: 112 };
box([0.36, 2.36], [2.04, 2.12], [0.27, 0.31], gate);
box([0.36, 2.36], [0.98, 1.03], [0.27, 0.31], gate);
box([0.36, 2.36], [0.1, 0.15], [0.27, 0.31], gate);
for (const x of [0.36, 1.12, 1.74, 2.32])
  box([x, x + 0.045], [0.1, 2.12], [0.265, 0.315], gate);
for (let x = 0.46; x < 2.3; x += 0.105)
  box([x, x + 0.016], [0.12, 2.08], [0.282, 0.298], { ...gate, tint: 84 });

/** Cast posts and the rails round the cellar stair. */
const bollard = (x: number, z: number) => {
  const iron = { hidden: true, tint: 66 };
  const part = (half: number, y: Spot, tint = 66) =>
    box([x - half, x + half], y, [z - half, z + half], { ...iron, tint });
  part(0.11, [0, 0.14]);
  part(0.06, [0.14, 0.72]);
  part(0.075, [0.4, 0.45]);
  part(0.085, [0.72, 0.78]);
  part(0.1, [0.78, 0.95], 92);
  part(0.08, [0.95, 1], 120);
  part(0.045, [1, 1.07], 130);
};
bollard(1.1, 1.05);
bollard(-1, 1.05);
const rail = { hidden: true, tint: 120 };
for (const y of [0.42, 0.84]) {
  bar(h, [-1, y, 1.05], [1.1, y, 1.05], 0.035, rail);
  bar(h, [1.1, y, 1.05], [1.1, y, 0.05], 0.03, rail);
}
bar(h, [-0.9, 0.05, 1.05], [1, 0.84, 1.05], 0.025);
bar(h, [-0.9, 0.84, 1.05], [1, 0.05, 1.05], 0.025);

const noodles: Board = {
  x: 29.56 - LEFT,
  thick: 0.05,
  outline: [
    [0.08, 2.96],
    [1.33, 2.96],
    [1.33, 3.77],
    [0.08, 3.77],
  ],
  photo: 0,
};
sign(h, noodles);
bar(h, [noodles.x + 0.025, 3.86, 0], [noodles.x + 0.025, 3.86, 1.45], 0.03);
for (const z of [0.2, 1])
  bar(h, [noodles.x + 0.025, 3.77, z], [noodles.x + 0.025, 3.86, z], 0.014);

shell(h, W, [0, TOP]);

export const build = (kit: Kit) => {
  const group = house(kit, h, photos);
  letter(kit, group, noodles);
  return group;
};
