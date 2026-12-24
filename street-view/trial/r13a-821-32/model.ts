/**
 * Block 821 lot 32: a loft block of eleven floors, six bays wide, with a
 * rusticated shaft, arches at its foot and head and a heavy cornice.
 */
import * as THREE from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  268 + px / 1.1646,
  72 + py / 1.1646,
];
const outline = (points: Spot[]) => points.map(([x, y]) => seen(x, y));

const W = 38.1;
const TOP = 46.4;
const D = 28;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00821_0032',
    start: [69.5, 1.8, 15.7],
    pairs: [
      at(0, 0, 0, 328, 1258),
      at(0, 47, 0, 335, 578),
      at(38.1, 47, 0, 534, 142),
      at(38.1, 0, 0, 618, 1280),
    ],
    masks: [
      // The sky.
      outline([
        [-20, -20], [600, -20], [606, 0], [655, 202], [560, 176], [348, 107],
        [345, 82], [280, 60], [62, 575], [80, 600], [80, 655], [-20, 655],
      ]),
      // The houses to the left and their sign.
      outline([
        [-20, 650], [78, 650], [76, 1160], [62, 1175], [62, 1235], [-20, 1235],
      ]),
      // The flagpole.
      outline([
        [45, 1040], [100, 1066], [170, 1104], [168, 1111], [98, 1074], [45, 1050],
      ]),
      // The open truck.
      outline([
        [-20, 1222], [30, 1225], [150, 1240], [157, 1350], [157, 1520], [-20, 1520],
      ]),
      // The cars, the van and the two sign posts.
      outline([
        [150, 1348], [218, 1350], [222, 1316], [238, 1314], [240, 1274],
        [268, 1267], [263, 1212], [278, 1188], [295, 1184], [310, 1212],
        [307, 1262], [345, 1260], [329, 1232], [326, 1193], [352, 1192],
        [360, 1166], [372, 1156], [387, 1168], [398, 1190], [452, 1186],
        [452, 1520], [150, 1520],
      ]),
      // The houses to the right.
      outline([
        [346, 682], [468, 538], [499, 543], [501, 518], [549, 488], [690, 516],
        [732, 545], [690, 400], [653, 200], [603, -20], [870, -20],
        [870, 1520], [410, 1520], [404, 1200], [396, 1060], [374, 712],
        [356, 700],
      ]),
    ],
    levels: [22, 220],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sash } = h;

/** Left edge of each bay, and how wide it is. */
const LEFTS = [0, 1, 2, 3, 4, 5].map((i) => 1.65 + 6.21 * i);
const WIDE = 4.93;
const BACK = -0.26;
const GLASS = -0.55;
/** Foot and head of the windows of the shaft. */
const FLOORS: Spot[] = [
  [14, 16.71],
  [17.95, 20.56],
  [21.9, 24.53],
  [25.97, 28.54],
  [29.88, 32.53],
];
const SHADES = [0.45, 0.2, 0.5, 0.35, 0, 0.5, 0.3, 0.48, 0.15, 0.6, 0.4];
let count = 0;
/** Sashes side by side in one opening, each with its own blind. */
const sashes = (x: Spot, y: Spot, z: number, parts: number, haze: number) => {
  const wide = (x[1] - x[0]) / parts;
  for (let i = 0; i < parts; i++) {
    count += 1;
    const from = x[0] + i * wide;
    sash([from, from + wide], y, z, {
      glass: haze + ((count * 7) % 5) * 5,
      wood: haze + 40,
      blind: haze + (haze < 60 ? 12 : 50) + ((count * 5) % 4) * 14,
      shade: SHADES[(count * 3 + (count >> 3)) % SHADES.length],
    });
  }
};

for (const L of LEFTS) {
  const R = L + WIDE;
  const mid = (L + R) / 2;
  const pair: Spot[] = [
    [L + 0.03, mid - 0.25],
    [mid + 0.25, R - 0.03],
  ];

  // The shaft: one tall recess that ends in an arch.
  const tall = arched(L, R, 13.8, 36.15, 36.72);
  openings.push(tall);
  reveal(tall, [BACK, 0]);
  const holes = [];
  for (const [foot, head] of FLOORS) {
    for (const x of pair) {
      const hole = block(x, [foot, head]);
      holes.push(hole);
      reveal(hole, [GLASS, BACK]);
      sashes(x, [foot, head], GLASS, 2, 78);
    }
    if (foot > 15) box([L, R], [foot - 0.16, foot], [BACK, BACK + 0.12]);
  }
  const crown = arched(L + 0.03, R - 0.03, 33.78, 36.13, 36.7);
  holes.push(crown);
  reveal(crown, [GLASS, BACK]);
  for (const x of pair) sashes(x, [33.78, 36.72], GLASS, 2, 85);
  box([mid - 0.25, mid + 0.25], [33.78, 36.68], [GLASS - 0.05, BACK]);
  box([L, R], [33.62, 33.78], [BACK, BACK + 0.12]);
  face(tall, BACK, {}, holes);
  // The keystone.
  run([[0, 36.6], [0.16, 36.6], [0.4, 37.45], [0, 37.45]], [mid - 0.24, mid + 0.24]);

  // The two floors over the arches.
  for (const x of [
    [L - 0.1, L + 1.9],
    [L + 2.4, L + 4.4],
  ] as Spot[]) {
    const low = block(x, [38.1, 40.5]);
    const high = arched(x[0], x[1], 41.95, 44.1, 44.45);
    for (const hole of [low, high]) {
      openings.push(hole);
      reveal(hole, [-0.4, 0]);
    }
    sashes(x, [38.1, 40.5], -0.4, 2, 98);
    sashes(x, [41.95, 44.46], -0.4, 2, 105);
  }
  run(
    [[0, 40.95], [0.12, 41], [0.18, 41.35], [0.35, 41.42], [0.35, 41.95], [0, 42]],
    [L - 0.25, L + 4.6]
  );

  // The floor between the two lower cornices.
  const wide = block([L + 0.08, R + 0.08], [10.2, 13.1]);
  openings.push(wide);
  reveal(wide, [BACK, 0]);
  const two = pair.map(([a, b]) => block([a + 0.12, b + 0.08], [10.35, 12.85]));
  for (const [i, hole] of two.entries()) {
    reveal(hole, [GLASS, BACK]);
    sashes([pair[i][0] + 0.12, pair[i][1] + 0.08], [10.35, 12.85], GLASS, 2, 58);
  }
  face(wide, BACK, {}, two);

  // The arch at the street, with a shopfront under its lunette.
  const a = L + 0.35;
  const b = R + 0.08;
  const arch = arched(a, b, 0, 7.5, 8.4);
  openings.push(arch);
  reveal(arch, [-0.7, 0]);
  sashes([a, b], [5.05, 8.42], -0.65, 3, 42);
  run(
    [[-0.7, 4.5], [-0.1, 4.55], [0.12, 4.75], [0.12, 4.85], [-0.7, 5.1]],
    [a, b],
    { hidden: true, tint: 105 }
  );
  const plain = { hidden: true, tint: 72 };
  face(block([a, b], [0, 5]), -0.7, { hidden: true, tint: 40 });
  box([a, b], [0, 0.65], [-0.7, -0.3], plain);
  box([a, b], [3.4, 3.55], [-0.7, -0.35], plain);
  for (const x of [a + 0.08, a + 1.5, b - 1.55, b - 0.08])
    box([x - 0.08, x + 0.08], [0, 4.55], [-0.7, -0.33], plain);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The carved consoles and cartouches on the piers.
const PIERS = [0.8, ...LEFTS.slice(1).map((x) => x - 0.6), 37.75];
for (const x of PIERS) {
  const side: Spot = [x - 0.33, x + 0.33];
  run(
    [
      [0, 6.45], [0.14, 6.5], [0.26, 6.9], [0.2, 7.5], [0.26, 8],
      [0.52, 8.7], [0.58, 9.2], [0.48, 9.75], [0, 9.75],
    ],
    side
  );
  run([[0, 12.1], [0.14, 12.2], [0.26, 12.8], [0.34, 13.35], [0, 13.45]], side);
  // The brackets under the arcade's cornice.
  run([[0, 36.2], [0.12, 36.25], [0.4, 37.3], [0, 37.4]], side);
}

// The three cornices that run through.
const course = (foot: number, top: number, out: number) =>
  run(
    [
      [0, foot], [out * 0.45, foot + 0.04], [out * 0.55, foot + 0.14],
      [out, foot + 0.18], [out, top - 0.05], [0, top],
    ],
    [0, W + 0.1]
  );
course(9.75, 10.25, 0.5);
course(13.4, 13.85, 0.5);
course(37.3, 37.95, 0.53);

// The great cornice, on consoles.
run([[0, 44.85], [0.1, 44.9], [0.12, 45.1], [0, 45.15]], [0, W]);
run(
  [
    [-1.65, 46.2], [0.2, 46.2], [0.24, 46.45], [0.8, 46.55], [0.82, 46.95],
    [0.95, 47.3], [0.95, 47.45], [0, 47.6], [-1.65, 47.6],
  ],
  [0, W + 0.05]
);
for (const x of [
  ...LEFTS.map((left) => left + WIDE / 2),
  ...PIERS.flatMap((pier) => [pier - 0.35, pier + 0.2]),
])
  run(
    [
      [0, 45.05], [0.16, 45.1], [0.3, 45.6], [0.62, 45.95], [0.68, 46.54],
      [0, 46.54],
    ],
    [x - 0.15, x + 0.15]
  );

// The side wall over the low neighbours, with iron shutters.
corner(h, 'right', W, (wall) => {
  const rows: Spot[] = [
    [42.4, 45.1],
    [38.5, 41.2],
    [34.5, 37.25],
    [30.6, 33.4],
    [26.7, 29.45],
  ];
  const columns: Spot[] = [
    [9.05, 10.45],
    [13.3, 14.75],
    [15.7, 17.1],
  ];
  const shutter = (hinge: number, turn: number, y: Spot) => {
    const leaf = new THREE.BoxGeometry(0.75, y[1] - y[0], 0.04);
    leaf.translate(0.375, 0, 0);
    leaf.rotateY(-turn);
    leaf.translate(hinge, (y[0] + y[1]) / 2, 0.03);
    wall.add(leaf, {});
  };
  for (const [col, x] of columns.entries())
    for (const [row, y] of rows.entries()) {
      const hole = block(x, y);
      wall.openings.push(hole);
      wall.reveal(hole, [-0.25, 0], { hidden: true, tint: 165 });
      wall.sash(x, y, -0.25, {
        glass: row === 0 ? 185 : 205 - ((row * 3 + col * 5) % 4) * 12,
        wood: 120,
        blind: 222,
        shade: [0.5, 0.3, 0, 0.45, 0.2][(row * 2 + col) % 5],
      });
      wall.box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.12, y[0]], [0, 0.1]);
      const flat = row === 0 && col === 1;
      shutter(x[0], flat ? Math.PI - 0.08 : Math.PI * 0.56, y);
      if (col < 2) shutter(x[1], flat ? 0.3 : 0.95, y);
    }
  // The photo shows the edge of the front on the first half metre.
  wall.face(block([0, 0.5], [22, TOP]), 0, { borrow: [0.55, 0] });
  // Below this line the neighbours stand before the wall.
  const line: Spot[] = [
    [0.5, 22],
    [5, 27.3],
    [8.3, 30.2],
    [17.3, 30.2],
  ];
  const bare = wall.openings.filter((_, i) => i % 5 < 4);
  const covered = wall.openings.filter((_, i) => i % 5 === 4);
  wall.face([...line, [17.3, TOP], [0.5, TOP]], 0, {}, bare);
  wall.face(
    [[0, 0], [17.3, 0], ...[...line].reverse(), [0, 22]],
    0,
    { hidden: true, tint: 190 },
    covered
  );
  wall.face(block([17.3, D], [0, TOP]), 0, { hidden: true, tint: 198 });
});
body(h, W, TOP, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
