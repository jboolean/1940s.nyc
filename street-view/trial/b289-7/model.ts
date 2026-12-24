/**
 * 17 Bowery (block 289 lot 7): the Homer Hotel, five floors of pale brick with
 * hoods over the windows, above an empty shop. Measured in `../b289-9/row.ts`.
 */
import {
  finish,
  light,
  LOTS,
  photosOf,
  sash,
  shell,
  words,
} from '../b289-9/row.ts';
import type { Kit } from '../page.ts';
import { block, maker, type Spot } from '../parts.ts';

export const photos = photosOf(7);
const W = LOTS[7].width;
const TOP = 14.1;
const h = maker();
const { box, face, run, openings } = h;

[0.82, 2.56, 4.3, 6.02, 7.84].forEach((centre, bay) => {
  const x: Spot = [centre - 0.53, centre + 0.53];
  for (const [floor, [foot, top]] of [
    [4.6, 6.4],
    [7.3, 9],
    [9.85, 11.35],
    [12, 13.25],
  ].entries()) {
    sash(h, x, [foot!, top!, top!], {
      wall: 195,
      sill: floor > 0,
      shade: [0.5, 0, 0.35, 0.2, 0.5, 0, 0.3][(bay * 3 + floor * 2) % 7],
    });
    if (floor === 3) continue;
    // A hood: a moulded shelf on two small brackets.
    run(
      [
        [0, top! + 0.04],
        [0.05, top! + 0.05],
        [0.06, top! + 0.17],
        [0.12, top! + 0.22],
        [0.14, top! + 0.33],
        [0, top! + 0.37],
      ],
      [x[0] - 0.2, x[1] + 0.2],
      { twin: centre, tint: 150, hidden: floor === 0 }
    );
    for (const at of [x[0] - 0.18, x[1] + 0.06])
      box([at, at + 0.12], [top! - 0.14, top! + 0.06], [0, 0.07], {
        tint: 150,
        hidden: floor === 0,
      });
  }
});
face(block([0, W], [3.95, TOP - 0.1]), 0, { tint: 195 }, openings);
run(
  [
    [0, 13.42],
    [0.05, 13.44],
    [0.07, 13.62],
    [0.12, 13.68],
    [0.14, 13.86],
    [0.26, 13.96],
    [0.28, TOP],
    [0, TOP],
  ],
  [0, W],
  { tint: 150, sky: 215 }
);

// The long shelf over the shop, and its plain board.
run(
  [
    [-0.05, 3.42],
    [0.06, 3.43],
    [0.08, 3.62],
    [0.16, 3.68],
    [0.18, 3.8],
    [0.36, 3.9],
    [0.38, 4.06],
    [0, 4.16],
  ],
  [0, W],
  { hidden: true, tint: 118 }
);
face(block([0, W], [3.2, 3.44]), 0.02, { hidden: true, tint: 122 });
const wood = { tint: 104 };
/** Piers with small carved capitals between the fronts. */
for (const [a, b] of [
  [0, 0.16],
  [1.42, 1.62],
  [3.14, 3.32],
  [4.92, 5.1],
  [6.68, 6.86],
  [8.86, W],
] as const) {
  const look = { hidden: a < 8, tint: 104 };
  box([a, b], [0, 3.2], [-0.14, 0.06], look);
  box([a - 0.02, b + 0.02], [3.08, 3.2], [0, 0.12], look);
  box([a - 0.01, b + 0.01], [2.86, 2.92], [0, 0.09], look);
  box([a + 0.05, b - 0.05], [2.92, 3.08], [0, 0.085], look);
  box([a - 0.02, b + 0.02], [0, 0.28], [0, 0.09], look);
}
/** A shop bay: a panel over a rail, a large panel, a plinth. */
const bay = (x: Spot, tint: number) => {
  face(block(x, [2.82, 3.2]), -0.06, { tint: 112 });
  box(x, [2.74, 2.84], [-0.1, 0.05], { tint: 124 });
  if (tint < 110)
    for (const y of [
      [0.42, 1.6],
      [1.6, 2.74],
    ] as Spot[])
      face(block(x, y), -0.06, { tint, hidden: true });
  else face(block(x, [0.42, 2.74]), -0.06, { tint });
  if (tint < 110)
    h.slab(
      block([x[0] + 0.04, x[1] - 0.04], [0.46, 2.7]),
      [-0.06, -0.035],
      { hidden: true, tint: tint * 0.94 },
      [block([x[0] + 0.16, x[1] - 0.16], [0.6, 2.56]).reverse()]
    );
  box(x, [0.3, 0.42], [-0.1, 0.05], wood);
  face(block(x, [0, 0.3]), -0.02, { hidden: true, tint: 74 });
};
bay([1.62, 3.14], 104);
bay([3.32, 4.92], 158);
// The hotel's door, with glass in small panes, left.
face(block([0.16, 1.42], [2.3, 3.2]), -0.1, { hidden: true, tint: 58 });
light(h, [0.16, 1.42], [0.16, 2.3], -0.1, { lights: 2, wood: 74, tint: 66 });
for (const y of [0.85, 1.3, 1.75])
  box([0.2, 1.38], [y, y + 0.04], [-0.17, -0.1], { hidden: true, tint: 74 });
box([0.1, 1.5], [0, 0.16], [-0.1, 0.18], { hidden: true, tint: 118 });
// A folding gate before a dark passage, a barred light above.
const gate: Spot = [5.1, 6.68];
face(block(gate, [0, 3.2]), -0.5, { hidden: true, tint: 40 });
for (const x of gate)
  box([x - 0.02, x + 0.02], [0, 3.2], [-0.5, 0], { hidden: true, tint: 66 });
box(gate, [2.22, 2.3], [-0.1, 0.03], wood);
for (let y = 2.42; y < 3.1; y += 0.16)
  box(gate, [y, y + 0.05], [-0.08, -0.05], { hidden: true, tint: 104 });
box(gate, [0, 0.14], [-0.5, 0.1], { hidden: true, tint: 128 });
for (let x = gate[0] + 0.05; x < gate[1]; x += 0.13)
  box([x, x + 0.025], [0.14, 2.22], [-0.08, -0.055], {
    hidden: true,
    tint: 78,
  });
const slope = (x: number, y: number, way: number) =>
  h.slab(
    [
      [x, y],
      [x + 0.025, y],
      [x + 0.025 + way * 0.26, y + 0.22],
      [x + way * 0.26, y + 0.22],
    ],
    [-0.055, -0.045],
    { hidden: true, tint: 86 }
  );
for (const y of [0.35, 0.85, 1.35, 1.85])
  for (let x = gate[0] + 0.05; x < gate[1] - 0.28; x += 0.26) {
    slope(x, y, 1);
    slope(x + 0.26, y, -1);
  }
// The low white door, a panel over it.
const last: Spot = [6.86, 8.86];
face(block(last, [2.82, 3.2]), -0.06, { tint: 112 });
box(last, [2.74, 2.84], [-0.1, 0.05], { tint: 124 });
face(block(last, [1.9, 2.74]), -0.06, { tint: 112 });
box([6.9, 8.82], [1.82, 1.9], [-0.1, 0.12], { tint: 205 });
face(block([6.9, 8.82], [0.12, 1.82]), 0, { tint: 205 });
face(block(last, [0, 0.12]), 0, { tint: 120 });
shell(h, W, TOP - 0.1);

export const build = (kit: Kit) =>
  finish(kit, h, 7, [
    {
      x: [3.36, 4.88],
      y: [1.75, 2.72],
      z: -0.05,
      shows: words('#a5a29a', [
        { text: 'STORE', at: [0.5, 0.44, 0.34], wide: 0.76, tint: '#55534f' },
        { text: 'TO LET', at: [0.5, 0.9, 0.34], wide: 0.7, tint: '#55534f' },
      ]),
    },
    {
      x: [0.22, 1.36],
      y: [2.36, 3.16],
      z: -0.085,
      shows: words(
        '#262522',
        [
          { text: 'HOMER', at: [0.5, 0.35, 0.22], wide: 0.78 },
          { text: 'HOTEL', at: [0.5, 0.64, 0.22], wide: 0.78 },
          { text: '17', at: [0.5, 0.9, 0.2], wide: 0.2 },
        ],
        '#8b8982'
      ),
    },
  ]);
