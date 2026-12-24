/**
 * 25 Bowery (block 289 lot 11) in 1940: the Plaza Hotel, five floors with a
 * fire escape, over Harry's clothing shop. The hotel's door is at the left,
 * between tiled piers; a stair goes down to the cellar under the right window.
 */
import { LatheGeometry, SphereGeometry, Vector2 } from 'three';
import {
  balcony,
  bar,
  type Board,
  letter,
  sash,
  shell,
  shot,
  sign,
  stair,
} from '../b289-10/row.ts';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';

const W = 9.11;
const LEFT = 15.69;
const TOP = 19.79;

export const photos = [
  shot('0010', LEFT, [
    // The hotel's sign, Harry's sign and a cast post.
    [
      [106, 430],
      [160, 425],
      [158, 160],
      [215, 138],
      [246, 160],
      [242, 225],
      [238, 405],
      [266, 404],
      [294, 420],
      [294, 503],
      [106, 522],
    ],
    [
      [450, 580],
      [540, 565],
      [540, 712],
      [450, 712],
    ],
    [
      [364, 836],
      [386, 836],
      [386, 975],
      [364, 975],
    ],
    // Goods that the other photo shows too, at another place on the glass.
    [
      [95, 785],
      [165, 785],
      [165, 843],
      [95, 843],
    ],
    // The drop ladder.
    [
      [118, 28],
      [152, 28],
      [152, 160],
      [150, 440],
      [110, 440],
    ],
  ]),
  shot('0009', LEFT, [
    [
      [282, 536],
      [335, 530],
      [333, 312],
      [364, 298],
      [400, 305],
      [402, 370],
      [395, 525],
      [455, 528],
      [455, 610],
      [280, 615],
    ],
    [
      [392, 645],
      [480, 645],
      [480, 765],
      [392, 765],
    ],
    [
      [403, 868],
      [426, 868],
      [426, 1000],
      [403, 1000],
    ],
    // The right window, which the other photo shows better.
    [
      [269, 612],
      [345, 650],
      [345, 790],
      [269, 790],
    ],
    // The lamp over the hotel's door, and the drop ladder.
    [
      [58, 495],
      [102, 495],
      [102, 560],
      [58, 560],
    ],
    [
      [256, 17],
      [294, 17],
      [294, 380],
      [284, 632],
      [258, 632],
    ],
  ]),
  shot('0013', LEFT, [
    [
      [519, 375],
      [552, 375],
      [600, 500],
      [600, 615],
      [560, 612],
      [488, 500],
    ],
    [
      [0, 600],
      [1000, 600],
      [1000, 1100],
      [0, 1100],
    ],
  ]),
  shot('0011', LEFT, [
    [
      [405, 310],
      [450, 312],
      [492, 505],
      [492, 612],
      [450, 612],
      [380, 480],
    ],
    [
      [0, 600],
      [1000, 600],
      [1000, 1100],
      [0, 1100],
    ],
  ]),
];

const h = maker();
const { add, box, face, slab, run, reveal } = h;

// The wall with four windows on each of four floors.
const bays: Spot[] = [
  [0.91, 2.26],
  [3.05, 4.37],
  [5.21, 6.34],
  [7.17, 8.46],
];
const FLOORS: Spot[] = [
  [5.05, 7.4],
  [8.62, 10.9],
  [12.1, 14.35],
  [15.6, 17.75],
];
const openings = FLOORS.flatMap((y, floor) =>
  bays.map((x) =>
    sash(h, { x, y, bars: 0, look: floor ? { hidden: true, tint: 112 } : {} })
  )
);
const wall = { tint: 150 };
// The photos see no more than the edges of the upper floors.
face(block([0, W], [4.4, 8.3]), 0, wall, openings.slice(0, 4));
face(
  block([0, W], [8.3, 19.4]),
  0,
  { hidden: true, tint: 150 },
  openings.slice(4)
);
// A moulding with small blocks over the first floor of the hotel.
run(
  [
    [0, 8.08],
    [0.05, 8.1],
    [0.06, 8.18],
    [0.03, 8.2],
    [0.03, 8.34],
    [0.12, 8.38],
    [0.13, 8.45],
    [0, 8.49],
  ],
  [0, W],
  wall
);
for (let x = 0.1; x < W - 0.1; x += 0.235)
  box([x, x + 0.1], [8.24, 8.35], [0.03, 0.09], wall);
run(
  [
    [0, 18.7],
    [0.08, 18.74],
    [0.1, 18.95],
    [0.24, 19.1],
    [0.26, 19.3],
    [0.36, 19.42],
    [0.36, 19.62],
    [0, 19.79],
  ],
  [0, W],
  { hidden: true, tint: 150 }
);
shell(h, W, [0, TOP - 0.3], 10, { hidden: true, tint: 150 });

// The fire escape: a balcony on each floor, steep stairs between them.
const LEVELS = [5.08, 8.32, 11.8, 15.3];
LEVELS.forEach((y, i) => {
  const isOdd = i % 2 === 1;
  balcony(h, {
    x: [2.75, 7.25],
    y,
    out: 0.9,
    ...(i ? { gap: isOdd ? ([5.2, 6.7] as Spot) : ([3.2, 4.7] as Spot) } : {}),
  });
  const next = LEVELS[i + 1];
  if (next !== undefined)
    stair(h, isOdd ? [6.6, y] : [3.7, y], isOdd ? [4.0, next] : [6.4, next]);
});
for (const x of [2.78, 3.26]) {
  bar(h, [x, 3.15, 0.97], [x, 8.9, 0.97], 0.045, { hidden: true, tint: 128 });
}
for (let y = 3.3; y < 8.8; y += 0.3)
  box([2.78, 3.26], [y - 0.01, y + 0.01], [0.96, 0.98], {
    hidden: true,
    tint: 70,
  });

// The deep dark cornice over the ground floor, with a console at each end.
const cornice: Spot[] = [
  [0, 3.56],
  [0.36, 3.57],
  [0.44, 3.7],
  [0.42, 3.78],
  [0.5, 3.9],
  [0.55, 4.1],
  [0.7, 4.3],
  [0.79, 4.36],
  [0.8, 4.5],
  [0, 4.62],
];
run(cornice, [0.02, W - 0.05], { tint: 44, sky: 125 });
for (const x of [0.02, W - 0.27])
  run(
    [
      [0, 3.5],
      [0.4, 3.52],
      [0.5, 3.7],
      [0.48, 3.85],
      [0.6, 4.02],
      [0.66, 4.24],
      [0.8, 4.34],
      [0.85, 4.5],
      [0, 4.55],
    ],
    [x, x + 0.22],
    { tint: 44, hidden: true }
  );

// The hotel's entrance: piers of white tile on black marble, and between
// them a step, side walls and the door.
const GLASS = 0.33;
for (const [x0, x1] of [
  [0.012, 0.3],
  [1.71, 2.11],
] as Spot[]) {
  // The edge of the photo cuts through the left one.
  const hidden = x0 < 1;
  box([x0, x1], [1.56, 3.56], [-0.18, 0.31], { tint: 205, hidden });
  box([x0, x1], [0, 1.56], [-0.18, 0.31], { tint: 40, hidden });
}
const hall = { hidden: true, tint: 58 };
reveal(block([0.3, 1.71], [0.16, 3.52]).reverse(), [-0.95, -0.18], hall);
face(block([0.3, 1.71], [2.6, 3.52]), -0.95, { hidden: true, tint: 38 });
face(block([0.5, 1.5], [0.7, 2.1]), -0.93, { hidden: true, tint: 38 });
face(block([0.5, 1.5], [2.1, 2.4]), -0.93, { hidden: true, tint: 38 });
slab(
  block([0.3, 1.71], [0.16, 2.6]),
  [-0.95, -0.88],
  { hidden: true, tint: 66 },
  [block([0.56, 1.45], [0.75, 2.36])]
);
box([0.98, 1.03], [0.75, 2.36], [-0.94, -0.88], { hidden: true, tint: 60 });
box([0.42, 1.59], [2.56, 2.64], [-0.95, -0.84], { hidden: true, tint: 72 });
box([0.02, 1.95], [0, 0.16], [-0.95, 0.78], { tint: 150 });
const globe = new SphereGeometry(0.16, 18, 12);
globe.scale(1, 1.15, 1);
globe.translate(1.0, 3.3, 0.1);
add(globe, { hidden: true, tint: 200 });
box([0.96, 1.04], [3.44, 3.54], [0.06, 0.14], { hidden: true, tint: 120 });

// The left show window over a panelled base, and the right one over the
// stair to the cellar; twisted columns between them.
const SILL = 0.96;
const HEAD = 3.56;
const RIGHT = 7.03;
box([2.11, 4.45], [SILL + 0.06, HEAD], [-0.9, GLASS - 0.02], { tint: 40 });
box([4.45, RIGHT], [SILL + 0.06, HEAD], [-0.9, GLASS - 0.02], { tint: 70 });
for (const x of [
  [2.11, 4.42],
  [4.42, RIGHT + 0.08],
] as Spot[])
  run(
    [
      [0, SILL - 0.1],
      [GLASS + 0.03, SILL - 0.1],
      [GLASS + 0.05, SILL - 0.03],
      [GLASS + 0.12, SILL],
      [GLASS + 0.12, SILL + 0.05],
      [0, SILL + 0.1],
    ],
    x,
    { tint: 70 }
  );
box([2.11, 4.28], [0.22, SILL - 0.1], [-0.9, GLASS], { tint: 44 });
slab(block([2.2, 3.72], [0.32, 0.78]), [GLASS, GLASS + 0.03], { tint: 54 }, [
  block([2.3, 3.62], [0.42, 0.68]),
]);
box([1.98, 4.4], [0, 0.23], [-0.2, 0.9], { hidden: true, tint: 138 });
const column = (x: number, thick: number) => {
  const rounds: Vector2[] = [];
  for (let y = SILL + 0.05; y <= HEAD; y += 0.04) {
    const isBand = y < SILL + 0.2 || (y > 1.95 && y < 2.3) || y > HEAD - 0.14;
    rounds.push(new Vector2(thick * (isBand ? 1.25 : 1), y));
  }
  const part = new LatheGeometry(rounds, 10);
  part.translate(x, 0, GLASS + 0.02);
  add(part, { tint: 60 });
  // The ridge that winds round it.
  const turns = 14;
  for (const [low, high] of [
    [SILL + 0.22, 1.92],
    [2.34, HEAD - 0.16],
  ] as Spot[]) {
    const steps = turns * 6;
    for (let i = 0; i < steps; i += 1) {
      const place = (k: number): [number, number, number] => {
        const angle = (k / 6) * Math.PI * 2;
        return [
          x + Math.cos(angle) * thick,
          low + ((high - low) * k) / steps,
          GLASS + 0.02 + Math.sin(angle) * thick,
        ];
      };
      if (Math.sin(((i + 0.5) / 6) * Math.PI * 2) < -0.3) continue;
      bar(h, place(i), place(i + 1), 0.018, { hidden: true, tint: 92 });
    }
  }
};
column(4.44, 0.055);
column(RIGHT + 0.03, 0.04);

// The cellar: dark under the window, its painted board, steps down.
face(block([4.28, RIGHT + 0.08], [0, SILL - 0.1]), -0.3, {
  hidden: true,
  tint: 14,
});
box([4.4, RIGHT + 0.08], [0.02, 0.04], [-0.3, 0.85], {
  hidden: true,
  tint: 20,
});
box([4.5, 6.05], [0.02, 0.92], [0.82, 0.85], { tint: 92 });

// The shop's own door, set back, and the fluted pilaster at the right end.
reveal(block([RIGHT + 0.08, 8.45], [0.05, HEAD]).reverse(), [-0.9, 0.05], {
  hidden: true,
  tint: 46,
});
const dark = { hidden: true, tint: 30 };
face(block([RIGHT + 0.08, 8.45], [2.5, HEAD]), -0.9, dark);
face(block([RIGHT + 0.08, 7.26], [0.1, 2.5]), -0.9, dark);
face(block([8.29, 8.45], [0.1, 2.5]), -0.9, dark);
face(block([7.38, 8.17], [0.8, 2.4]), -0.88, dark);
slab(
  block([7.25, 8.3], [0.12, 2.5]),
  [-0.9, -0.84],
  { hidden: true, tint: 58 },
  [block([7.4, 8.15], [0.85, 2.36])]
);
box([RIGHT + 0.08, 8.45], [0, 0.12], [-0.9, 0.2], { hidden: true, tint: 110 });
const pilaster = { tint: 78 };
box([8.45, 9.05], [0, HEAD], [-0.9, 0.08], pilaster);
for (let i = 0; i < 6; i += 1) {
  const x = 8.5 + i * 0.088;
  box([x, x + 0.045], [1.42, 3.36], [0.08, 0.105], pilaster);
}
box([8.43, 9.07], [1.32, 1.4], [0.06, 0.15], pilaster);
box([8.43, 9.07], [1.08, 1.14], [0.06, 0.15], pilaster);
box([8.43, 9.07], [3.38, 3.56], [0.06, 0.16], pilaster);
box([9.05, W - 0.02], [0, HEAD], [-0.9, 0.02], { hidden: true, tint: 78 });

// The awning is rolled up: its lettered edge, and cloth hanging at both ends.
run(
  [
    [0.7, 3.62],
    [0.74, 3.62],
    [0.78, 3.82],
    [0.72, 3.84],
  ],
  [4.5, 7.6],
  { tint: 190 }
);
for (const [x, foot] of [
  [4.55, 2.45],
  [6.92, 2.33],
] as Spot[])
  for (let i = 0; i < 4; i += 1)
    slab(
      [
        [x + i * 0.075, 3.66],
        [x + i * 0.085, foot + 0.05 * (i % 2)],
        [x + i * 0.085 + 0.09, foot + 0.06],
        [x + i * 0.075 + 0.08, 3.66],
      ],
      [0.52 + 0.05 * (i % 2), 0.57 + 0.05 * (i % 2)],
      { tint: 110 }
    );

const hotel: Board = {
  x: 17.81 - LEFT,
  thick: 0.32,
  outline: [
    [1.36, 3.09],
    [2.62, 3.09],
    [2.62, 3.63],
    [2.24, 3.63],
    [2.2, 3.72],
    [2.2, 4.94],
    [2.26, 5.0],
    [2.24, 5.42],
    [1.98, 5.48],
    [1.75, 5.42],
    [1.73, 5.0],
    [1.79, 4.94],
    [1.79, 3.72],
    [1.75, 3.63],
    [1.36, 3.63],
  ],
  photo: 1,
};
const harry: Board = {
  x: 23.85 - LEFT,
  thick: 0.05,
  outline: [
    [0.79, 2.5],
    [1.75, 2.5],
    [1.75, 3.77],
    [0.79, 3.77],
  ],
  photo: 1,
};
const signs = [hotel, harry];
for (const one of signs) sign(h, one);
const middle = hotel.x + 0.16;
for (const y of [3.4, 5.3]) {
  bar(h, [middle, y, 0], [middle, y, 1.75], 0.045);
  bar(h, [middle - 1.1, y + 0.05, 0], [middle, y, 1.75], 0.03);
}
bar(h, [harry.x + 0.025, 3.86, 0], [harry.x + 0.025, 3.86, 1.85], 0.03);
for (const z of [0.9, 1.65])
  bar(h, [harry.x + 0.025, 3.77, z], [harry.x + 0.025, 3.86, z], 0.014);

export const build = (kit: Kit) => {
  const group = house(kit, h, photos);
  for (const one of signs) letter(kit, group, one);
  return group;
};
