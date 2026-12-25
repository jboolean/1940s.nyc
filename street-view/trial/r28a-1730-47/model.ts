/**
 * Block 1730 lot 47: brownstone of three storeys over a raised basement,
 * hooded windows, a high stoop between brick piers, a bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 7.4;
const TOP = 12.45;

const seen = (px: number, py: number): [number, number] => [
  191 + px / 1.634,
  0 + py / 1.634,
];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01730_0047',
    start: [15.8, 1.7, 20],
    pairs: [
      at(0, 0, 0, 262, 828),
      at(0, 11.7, 0, 251, 166),
      at(7.4, 11.7, 0, 637, 66),
      at(7.4, 0, 0, 650, 838),
    ],
    masks: [
      // The black edge and the sky.
      [seen(-300, -60), seen(1000, -60), seen(1000, 34), seen(-300, 34)],
      [seen(160, 28), seen(405, 30), seen(212, 96)],
      // The board.
      [seen(48, 1326), seen(552, 1312), seen(556, 1422), seen(52, 1438)],
      [seen(294, 1332), seen(346, 1252), seen(398, 1326)],
      // The sidewalk with its snow, and the stairs.
      [seen(-60, 1352), seen(700, 1370), seen(700, 1500), seen(-60, 1500)],
      [
        seen(460, 1330),
        seen(476, 1262),
        seen(536, 1122),
        seen(600, 1120),
        seen(640, 1215),
        seen(632, 1385),
        seen(460, 1385),
      ],
      // The piers, the fence and the can.
      [
        seen(110, 1335),
        seen(112, 1235),
        seen(148, 1215),
        seen(185, 1240),
        seen(185, 1335),
      ],
      [seen(408, 1325), seen(408, 1222), seen(474, 1222), seen(476, 1320)],
      [seen(628, 1378), seen(626, 1210), seen(694, 1208), seen(700, 1378)],
      [seen(180, 1248), seen(412, 1246), seen(412, 1260), seen(180, 1262)],
      [seen(692, 1285), seen(764, 1285), seen(758, 1385), seen(698, 1385)],
      // The pipe rails.
      [
        seen(580, 1058),
        seen(580, 1076),
        seen(548, 1080),
        seen(472, 1238),
        seen(456, 1236),
        seen(536, 1064),
      ],
      [
        seen(584, 1108),
        seen(584, 1124),
        seen(552, 1128),
        seen(482, 1274),
        seen(466, 1270),
        seen(540, 1114),
      ],
      [
        seen(748, 1042),
        seen(748, 1062),
        seen(724, 1066),
        seen(674, 1216),
        seen(658, 1214),
        seen(712, 1050),
      ],
      [
        seen(748, 1096),
        seen(748, 1114),
        seen(726, 1118),
        seen(694, 1222),
        seen(678, 1220),
        seen(714, 1102),
      ],
    ],
    levels: [8, 215],
  },
];

const h = maker();
const { openings, box, run, reveal, face } = h;

/** A moulded hood: its ends, its top, its height and how far it hangs out. */
const hood = ([x0, x1]: Spot, top: number, high: number, out: number) =>
  run(
    [
      [0, top - high - 0.06],
      [out * 0.4, top - high],
      [out * 0.55, top - high * 0.6],
      [out * 0.95, top - high * 0.4],
      [out, top],
      [0, top + 0.03],
    ],
    [x0, x1]
  );
const ledge = (x: Spot, top: number) => box(x, [top - 0.13, top], [0, 0.13]);

hood([0.15, 1.65], 11.33, 0.22, 0.2);
hood([1.92, 3.45], 11.38, 0.22, 0.2);
hood([3.7, 5.2], 11.43, 0.22, 0.2);
hood([5.53, 7.03], 11.5, 0.22, 0.2);
hood([0.16, 1.69], 8.41, 0.2, 0.2);
hood([1.97, 3.48], 8.46, 0.2, 0.2);
hood([3.71, 5.23], 8.51, 0.2, 0.2);
hood([5.55, 7.05], 8.56, 0.2, 0.2);
ledge([0.26, 1.58], 9.18);
ledge([2.02, 3.36], 9.25);
ledge([3.79, 5.15], 9.31);
ledge([5.62, 6.96], 9.36);
ledge([0.35, 1.67], 6.14);
ledge([2.12, 3.41], 6.21);
ledge([3.86, 5.19], 6.27);
ledge([5.64, 7.01], 6.33);

// The parlour floor: heavy hoods on consoles at both ends.
hood([0, 2.32], 5.57, 0.28, 0.42);
hood([2.34, 3.58], 5.38, 0.18, 0.2);
hood([3.8, 5.33], 5.4, 0.18, 0.2);
hood([5.42, W], 5.68, 0.26, 0.42);
for (const [x, top] of [
  [[0.2, 0.46], 5.28],
  [[1.85, 2.13], 5.28],
  [[5.56, 5.84], 5.41],
  [[7.16, 7.4], 5.41],
] as [Spot, number][])
  run(
    [
      [0, top - 0.6],
      [0.08, top - 0.58],
      [0.12, top - 0.3],
      [0.28, top - 0.15],
      [0.3, top],
      [0, top],
    ],
    x
  );
run(
  [
    [0, 2.62],
    [0.08, 2.66],
    [0.13, 2.76],
    [0.13, 2.81],
    [0, 2.83],
  ],
  [0, 5.55]
);

const LANDING = 2.38;
const way = block([5.85, 7.1], [LANDING, 5.12]);
openings.push(way);
reveal(way, [-0.5, 0]);
face(way, -0.5);

face(
  [
    [0, 0],
    [4.15, 0],
    [4.15, 2.1],
    [5.5, 2.1],
    [5.5, 0],
    [W, 0],
    [W, 12],
    [5.2, 12],
    [5.2, TOP],
    [0, TOP],
  ],
  0,
  {},
  openings
);
// The stairs hide the last basement window, the photo's edge the frieze.
face(block([4.15, 5.5], [0, 2.1]), 0, { borrow: [-1.83, 0] });
face(block([5.2, W], [12, TOP]), 0, { borrow: [-2.45, 0] });

// The cornice; the photo is cut off at its right end.
const crown: Spot[] = [
  [0, 12.32],
  [0.62, 12.34],
  [0.66, 12.44],
  [0.76, 12.5],
  [0.82, 12.64],
  [0, 12.7],
];
run(crown, [0, 2.6]);
run(crown, [2.6, 5.2], { borrow: [-2.6, 0] });
run(crown, [5.2, W], { borrow: [-5.1, 0] });
for (const [x, look] of [
  [0.35, {}],
  [1.3, {}],
  [2.25, {}],
  [3.2, {}],
  [4.15, {}],
  [5.05, {}],
  [5.65, { borrow: [-2.45, 0] }],
  [6.6, { borrow: [-2.45, 0] }],
] as [number, { borrow?: Spot }][])
  run(
    [
      [0, 11.62],
      [0.12, 11.64],
      [0.18, 11.8],
      [0.22, 12.08],
      [0.52, 12.2],
      [0.58, 12.34],
      [0, 12.34],
    ],
    [x - 0.11, x + 0.11],
    look
  );

// The stoop, with snow on its treads.
const STEPS = 10;
const RISE = LANDING / STEPS;
const RUN = 0.19;
const EDGE = 0.25;
const STAIRS: Spot = [5.5, 7.3];
const stone = { hidden: true, tint: 84 };
const nose = { hidden: true, tint: 128 };
const iron = { hidden: true, tint: 120 };
for (let i = 0; i < STEPS; i += 1) {
  const y = LANDING - i * RISE;
  const z = EDGE + i * RUN;
  box(STAIRS, [0, y - 0.05], [i ? z - RUN : 0, z], stone);
  box(
    [STAIRS[0] - 0.02, STAIRS[1] + 0.02],
    [y - 0.05, y],
    [i ? z - RUN : 0, z + 0.03],
    nose
  );
}
const FOOT = EDGE + (STEPS - 1) * RUN;
const PIERS: Spot[] = [
  [4.95, 5.47],
  [7.0, 7.4],
];
const brick = { hidden: true, tint: 88 };
const cap = { hidden: true, tint: 118 };
const pier = ([x0, x1]: Spot) => {
  box([x0, x1], [0, 1.3], [FOOT - 0.2, FOOT + 0.3], brick);
  box([x0 - 0.04, x1], [1.3, 1.4], [FOOT - 0.24, FOOT + 0.34], cap);
};
for (const x of PIERS) pier(x);
for (const x of [5.44, 7.32])
  for (const up of [0.42, 0.85]) {
    run(
      [
        [EDGE, LANDING + up - 0.045],
        [EDGE, LANDING + up],
        [FOOT, 0.98 + up],
        [FOOT, 0.935 + up],
      ],
      [x - 0.022, x + 0.022],
      iron
    );
    box(
      [x - 0.022, x + 0.022],
      [LANDING + up - 0.045, LANDING + up],
      [0, EDGE],
      iron
    );
  }

// The yard: a pier at the left and a plain iron fence.
pier([0.62, 1.14]);
box([1.14, 4.95], [1.0, 1.05], [FOOT + 0.02, FOOT + 0.07], {
  hidden: true,
  tint: 95,
});
box([1.14, 4.95], [0.12, 0.16], [FOOT + 0.02, FOOT + 0.06], {
  hidden: true,
  tint: 60,
});
for (let x = 1.27; x < 4.9; x += 0.15)
  box([x, x + 0.022], [0, 1.0], [FOOT + 0.03, FOOT + 0.052], {
    hidden: true,
    tint: 60,
  });

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
