/**
 * 58 Perry Street (block 621 lot 56): the right part of a double tenement of
 * five floors, brick over a rusticated base, with a heavy bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const upper = (px: number, py: number): [number, number] => [
  417 + px / 3.006,
  37 + py / 3.006,
];
const lower = (px: number, py: number): [number, number] => [
  417 + px / 3.0,
  496 + py / 3.0,
];

const W = 7.51;
const TOP = 19.2;
/** How far the yard and the stoop reach. */
const YARD = 1.85;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0056',
    start: [15, 1.6, 13],
    pairs: [
      at(5.88, 15.35, 0, ...upper(378, 727)),
      at(W, 15.35, 0, ...upper(460, 648)),
      // The next house repeats this one: its first window is one width on.
      at(-1.63, 15.35, 0, ...upper(50, 1062)),
      at(W, 12.15, 0, ...upper(478, 1055)),
      at(5.88, 8.9, 0, ...lower(405, 155)),
      at(-1.63, 8.9, 0, ...lower(70, 345)),
      at(W, 5.42, 0, ...lower(516, 546)),
      at(-1.63, 5.42, 0, ...lower(80, 682)),
      at(W, 2.1, 0, ...lower(532, 990)),
      at(0, 2.1, 0, ...lower(150, 1037)),
      at(W, 0, 0, ...lower(540, 1262)),
      at(W, 0, YARD, ...lower(332, 1278)),
      at(4.85, 1.35, YARD, ...lower(163, 1078)),
      at(W, 20, 0.9, ...upper(345, 80)),
    ],
    masks: [
      // The woman on the sidewalk.
      [
        lower(388, 1035),
        lower(420, 1035),
        lower(425, 1070),
        lower(448, 1085),
        lower(460, 1185),
        lower(436, 1250),
        lower(430, 1315),
        lower(394, 1312),
        lower(398, 1255),
        lower(375, 1225),
        lower(348, 1220),
        lower(358, 1080),
        lower(388, 1068),
      ],
      // The porch and the cornice of the house to the right.
      [
        lower(530, 735),
        lower(684, 700),
        lower(684, 1310),
        lower(640, 1310),
        lower(640, 1262),
        lower(543, 1262),
        lower(528, 900),
      ],
      [upper(610, 660), upper(690, 580), upper(690, 750), upper(650, 720)],
      // The sky.
      [
        upper(-60, -60),
        upper(760, -60),
        upper(760, 242),
        upper(672, 232),
        upper(518, 200),
        upper(516, 145),
        upper(468, 122),
        upper(462, 84),
        upper(436, 84),
        upper(430, 94),
        upper(345, 78),
        upper(320, 118),
        upper(170, 335),
        upper(0, 572),
        upper(-60, 650),
      ],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window } = h;

const BAYS = [0.75, 2.62, 4.5, 6.38];
const HALF = 0.5;
/** Foot and head of the windows of each upper floor. */
const FLOORS: Spot[] = [
  [5.42, 7.4],
  [8.9, 10.85],
  [12.15, 14.05],
  [15.35, 17.25],
];
for (const x of BAYS) {
  for (const [floor, [foot, top]] of FLOORS.entries()) {
    window(x, HALF, 0.08, [foot, top, top], -0.22, 100);
    // The two sashes meet halfway.
    const middle = (foot + top) / 2;
    box([x - 0.42, x + 0.42], [middle - 0.04, middle + 0.04], [-0.22, -0.16]);
    if (floor < 2) {
      // A flat hood, the framed panel over it and the next sill.
      const next = FLOORS[floor + 1][0];
      box([x - 0.64, x + 0.64], [top + 0.18, top + 0.36], [0, 0.14]);
      box([x - 0.58, x + 0.58], [top, top + 0.18], [0, 0.05]);
      for (const side of [-1, 1]) {
        const edge = x + side * 0.5;
        box([edge - 0.07, edge + 0.07], [top + 0.36, next - 0.12], [0, 0.06]);
      }
      box([x - 0.62, x + 0.62], [next - 0.12, next], [0, 0.12]);
    }
    if (floor === 3)
      box([x - 0.62, x + 0.62], [top + 0.08, top + 0.4], [0, 0.13]);
  }
}
// The courses that run through.
box([0, W + 0.04], [15.2, 15.35], [0, 0.08]);
box([0, W + 0.06], [14.1, 14.5], [0, 0.15]);
box([0, W], [12.05, 12.15], [0, 0.04]);
run(
  [
    [0, 4.92],
    [0.06, 4.94],
    [0.08, 5.12],
    [0.16, 5.2],
    [0.18, 5.32],
    [0, 5.42],
  ],
  [0, W]
);
box([0, W], [4.6, 4.7], [0, 0.07]);
box([0, W + 0.02], [1.96, 2.1], [0, 0.1]);

// The ground floor: a window on either side of the door.
for (const x of [1.65, 6.38]) {
  window(x, 0.52, 0.09, [2.1, 4.2, 4.2], -0.25, 100);
  box([x - 0.44, x + 0.44], [3.1, 3.18], [-0.25, -0.18]);
  box([x - 0.62, x + 0.62], [4.2, 4.45], [0, 0.08]);
}
const LANDING = 1.26;
const way = block([3.6, 4.6], [LANDING, 4.1]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7, { hidden: true, tint: 45 });
box([3.6, 4.6], [3.4, 3.5], [-0.7, -0.6]);
for (const x of [
  [3.24, 3.58],
  [4.62, 4.96],
] as Spot[]) {
  box(x, [LANDING, 4.1], [0, 0.26]);
  box([x[0] - 0.04, x[1] + 0.04], [3.88, 4.1], [0, 0.32]);
  box([x[0] - 0.04, x[1] + 0.04], [LANDING, LANDING + 0.3], [0, 0.32]);
}
box([3.2, 5], [4.1, 4.75], [0, 0.32]);
box([3.1, 5.1], [4.75, 4.95], [0, 0.45]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice: the crown, frieze, mouldings and brackets.
run(
  [
    [0, 19.25],
    [0.68, 19.3],
    [0.7, 19.55],
    [0.8, 19.65],
    [0.9, 19.92],
    [0.9, 20],
    [0, 20.05],
  ],
  [0, W]
);
box([0, W], [17.85, 18.05], [0, 0.14]);
box([0, W], [18.05, 19.25], [0, 0.08]);
box([0, W], [18.98, 19.25], [0, 0.3]);
for (let i = 0; i < 9; i++) {
  const x = 0.2 + (i * (W - 0.4)) / 8;
  run(
    [
      [0.08, 18.3],
      [0.2, 18.34],
      [0.26, 18.65],
      [0.6, 18.95],
      [0.64, 19.27],
      [0.08, 19.27],
    ],
    [x - 0.11, x + 0.11]
  );
}

// The iron fire escape, over the two middle bays.
const LEFT = 2;
const RIGHT = 5.1;
const OUT = 1.1;
const iron = { tint: 48 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [5.32, 8.75, 12, 15.2];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  bar([LEFT, RIGHT], [y - 0.05, y], [0.05, 0.1]);
  for (const x of [LEFT, RIGHT - 0.05])
    bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  // The slats of the deck, open where the stair comes up.
  for (let z = 0.16; z < OUT - 0.08; z += 0.1)
    bar(
      [z > 0.5 && floor > 0 ? 3.5 : LEFT, RIGHT],
      [y - 0.03, y],
      [z, z + 0.05]
    );
  for (const up of [0.45, 0.88]) {
    bar([LEFT, RIGHT], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [LEFT, RIGHT - 0.03])
      bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 18; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 18;
    bar([x, x + 0.018], [y, y + 0.88], [OUT - 0.025, OUT - 0.007]);
  }
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2)
      bar([x, x + 0.018], [y, y + 0.88], [z, z + 0.018]);
  // The struts under it.
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run(
      [
        [0, y - 0.75],
        [0.05, y - 0.75],
        [OUT - 0.1, y - 0.09],
        [OUT - 0.2, y - 0.09],
        [0, y - 0.69],
      ],
      [x, x + 0.04],
      iron
    );
  if (floor === 0) continue;
  // The stair down to the next one.
  const low = DECKS[floor - 1];
  const from = 3.5;
  const to = 2.3;
  for (const z of [0.52, 0.98])
    slab(
      [
        [to, low],
        [to + 0.12, low],
        [from + 0.12, y],
        [from, y],
      ],
      [z, z + 0.03],
      iron
    );
  for (let i = 1; i < 12; i++) {
    const x = to + ((from - to) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.02, x + 0.16], [step - 0.03, step], [0.52, 1]);
  }
}

// The stoop: seven steps between iron rails that end in posts.
const STAIRS: Spot = [3.25, 4.85];
box(STAIRS, [0, LANDING], [0, 0.6]);
for (let i = 1; i < 7; i++)
  box(STAIRS, [0, LANDING - i * 0.18], [0.6 + (i - 1) * 0.23, 0.6 + i * 0.23]);
for (const x of STAIRS) {
  run(
    [
      [0.55, 2.02],
      [0.6, 2.1],
      [YARD, 1.12],
      [YARD, 1.02],
    ],
    [x - 0.04, x + 0.04]
  );
  box([x - 0.03, x + 0.03], [2.02, 2.1], [0, 0.6]);
  for (let z = 0.15; z < YARD - 0.1; z += 0.16) {
    const rail = z < 0.6 ? 2.04 : 2.06 - ((z - 0.6) * 0.98) / (YARD - 0.6);
    box([x - 0.012, x + 0.012], [rail - 0.84, rail], [z, z + 0.024], {
      tint: 50,
    });
  }
  box([x - 0.13, x + 0.13], [0, 0.4], [YARD - 0.13, YARD + 0.13]);
  box([x - 0.075, x + 0.075], [0.4, 1.12], [YARD - 0.075, YARD + 0.075]);
  box([x - 0.11, x + 0.11], [1.1, 1.17], [YARD - 0.11, YARD + 0.11]);
  box([x - 0.08, x + 0.08], [1.17, 1.35], [YARD - 0.08, YARD + 0.08]);
}

// The yard: iron fences in front, a stone balustrade along its right side.
for (const [a, b] of [
  [0, 3.12],
  [4.98, W - 0.45],
]) {
  box([a, b], [0, 0.14], [YARD - 0.15, YARD]);
  box([a, b], [0.9, 0.96], [YARD - 0.1, YARD - 0.04]);
  box([a, b], [0.22, 0.26], [YARD - 0.09, YARD - 0.05]);
  for (let x = a + 0.05; x < b; x += 0.13)
    box([x, x + 0.035], [0.14, 0.92], [YARD - 0.09, YARD - 0.05]);
}
box([W - 0.45, W], [0, 0.98], [YARD - 0.45, YARD]);
box([W - 0.48, W + 0.03], [0.98, 1.06], [YARD - 0.48, YARD + 0.03]);
box([W - 0.3, W], [0, 0.3], [0, YARD - 0.45]);
box([W - 0.3, W], [0.85, 1.02], [0, YARD - 0.45]);
box([W - 0.3, W], [0.3, 0.85], [0, 0.3]);
for (let z = 0.42; z < YARD - 0.55; z += 0.23)
  box([W - 0.22, W - 0.08], [0.3, 0.85], [z, z + 0.12]);

// The brick end of the cornice, and the chimney behind it.
box([W - 0.4, W], [TOP, 20.1], [-0.35, 0]);
box([W - 0.5, W], [TOP, 19.8], [-1.3, -0.35]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
