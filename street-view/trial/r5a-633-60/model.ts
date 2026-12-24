/**
 * Block 633 lot 60, the Perry Street front: a corner tenement of six floors,
 * brick, with arched top windows, fire escapes and a grocery at the corner.
 */
import * as THREE from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [
  186 + px / 1.6816,
  136 + py / 1.6816,
];
const mask = (...points: Spot[]) => points.map(([x, y]) => seen(x, y));

const W = 13.7;
const TOP = 24.6;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00633_0060',
    start: [42.9, 3.2, 37.8],
    pairs: [
      at(0, 0, 0, 249, 938),
      at(0, 24.6, 0, 246, 304),
      at(13.7, 24.6, 0, 526, 206),
      at(13.7, 0, 0, 530, 948),
    ],
    masks: [
      // The sky.
      mask(
        [-60, -60], [740, -60], [740, 60], [679, 76], [600, 88], [565, 104],
        [350, 184], [95, 279], [103, 335], [102, 440], [-60, 440]
      ),
      // The car.
      mask(
        [15, 1300], [80, 1277], [185, 1277], [218, 1310], [290, 1310],
        [330, 1355], [330, 1420], [0, 1420]
      ),
      // The board and its pointer.
      mask(
        [343, 1366], [543, 1366], [545, 1350], [564, 1326], [585, 1350],
        [585, 1364], [740, 1364], [740, 1460], [343, 1460]
      ),
      // The lamp.
      mask([66, 600], [100, 600], [113, 660], [108, 692], [66, 692]),
      // The fire escape: its decks, then its stairs and ladder.
      mask(
        [150, 436], [278, 397], [312, 374], [318, 428], [205, 446], [175, 464]
      ),
      mask(
        [150, 611], [262, 577], [300, 577], [318, 590], [320, 627], [290, 606],
        [185, 623], [188, 662], [174, 650]
      ),
      mask(
        [150, 781], [255, 749], [290, 737], [314, 748], [321, 799], [290, 771],
        [185, 791], [188, 828], [174, 815]
      ),
      mask(
        [152, 941], [255, 921], [318, 924], [322, 973], [290, 943], [190, 953],
        [190, 987], [175, 975]
      ),
      mask(
        [150, 1106], [180, 1084], [270, 1088], [322, 1046], [325, 1106],
        [270, 1116], [180, 1119]
      ),
      mask([172, 445], [200, 440], [235, 500], [270, 578], [250, 584]),
      mask([175, 620], [205, 615], [240, 680], [268, 745], [250, 752]),
      mask([175, 788], [205, 782], [245, 850], [270, 918], [250, 925]),
      mask([180, 955], [215, 950], [250, 1020], [272, 1085], [250, 1092]),
      mask([146, 950], [157, 950], [157, 1150], [146, 1150]),
      mask([167, 880], [183, 880], [183, 1162], [167, 1162]),
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, window, sash, band, add } = h;

/** Each window: its sides, foot and head, and how far its blind is down. */
type Hole = [number, number, number, number, number?];
const FLOORS: Hole[][] = [
  [
    [1, 2.08, 5.22, 7.55, 0.55],
    [3.1, 4.18, 5.3, 7.62, 0.52],
    [5.26, 6.32, 5.4, 7.71, 0.47],
    [7.93, 9.03, 5.5, 7.77],
    [10.66, 11.74, 5.56, 7.87],
  ],
  [
    [1, 2.08, 8.89, 11.24, 0],
    [3.1, 4.17, 9, 11.27, 0.35],
    [5.24, 6.3, 9.08, 11.35, 0.5],
    [7.9, 8.97, 9.12, 11.42],
    [10.59, 11.66, 9.2, 11.52],
  ],
  [
    [1, 2.09, 12.51, 14.82, 0.95],
    [3.1, 4.2, 12.56, 14.85, 0.8],
    [5.22, 6.29, 12.62, 14.9, 0.75],
    [7.84, 8.95, 12.67, 14.95],
    [10.51, 11.61, 12.74, 15.02],
  ],
  [
    [1, 2.1, 16.22, 18.47, 1],
    [3.1, 4.18, 16.26, 18.5, 0.95],
    [5.19, 6.25, 16.31, 18.55, 0.52],
    [7.79, 8.86, 16.36, 18.59],
    [10.45, 11.52, 16.41, 18.64],
  ],
  [
    [1, 2.1, 19.95, 22.07, 0.85],
    [3.1, 4.16, 19.95, 22.07, 0.9],
    [5.15, 6.24, 19.95, 22.07, 0.95],
    [7.78, 8.84, 19.97, 22.14],
    [10.43, 11.5, 19.97, 22.16],
  ],
];
for (const [floor, holes] of FLOORS.entries()) {
  for (const [x0, x1, foot, top, shade] of holes) {
    const c = (x0 + x1) / 2;
    const half = (x1 - x0) / 2;
    const spring = floor === 4 ? top - half : top;
    if (shade === undefined) {
      window(c, half, 0.08, [foot, spring, top], -0.22, 90);
      const middle = (foot + top) / 2;
      box([x0 + 0.08, x1 - 0.08], [middle - 0.03, middle + 0.03], [-0.22, -0.17]);
    } else {
      // Behind the fire escape the photo shows iron: these are modelled.
      const hole =
        floor === 4
          ? arched(x0, x1, foot, spring, top)
          : block([x0, x1], [foot, top]);
      openings.push(hole);
      reveal(hole, [-0.22, 0], { tint: 85 });
      sash([x0, x1], [foot, top], -0.22, {
        glass: 62,
        wood: 85,
        blind: 208,
        shade,
      });
    }
    if (floor === 4) {
      band([x0 - 0.08, x1 + 0.08], spring, top + 0.08, 0.3, [0, 0.07]);
      continue;
    }
    // The splayed lintel with its keystone.
    slab(
      [
        [x0 - 0.04, top],
        [x1 + 0.04, top],
        [x1 + 0.14, top + 0.32],
        [x0 - 0.14, top + 0.32],
      ],
      [0, 0.06]
    );
    slab(
      [
        [c - 0.13, top],
        [c + 0.13, top],
        [c + 0.22, top + 0.45],
        [c - 0.22, top + 0.45],
      ],
      [0, 0.1]
    );
    if (floor > 0) box([x0 - 0.12, x1 + 0.1], [foot - 0.15, foot], [0, 0.12]);
  }
}
// The course at the spring of the arches, and the one under the top windows.
const tops = FLOORS[4];
for (let i = 0; i <= tops.length; i++) {
  const from = i ? tops[i - 1][1] + 0.38 : 0;
  const to = i < tops.length ? tops[i][0] - 0.38 : W;
  box([from, to], [21.5, 21.68], [0, 0.05]);
}
box([0, W], [19.75, 19.95], [0, 0.14]);
box([0, W], [19.45, 19.75], [0, 0.07]);

// The quoins.
for (let y = 18.89; y > 5.7; y -= 0.475) {
  box([0, 0.6], [y, y + 0.27], [0, 0.03]);
  box([13.1, W], [y, y + 0.27], [0, 0.03]);
}

// The ground floor: a boarded front, a deep doorway, a small window.
const panel = block([0.15, 2.42], [0, 3.95]);
openings.push(panel);
reveal(panel, [-0.12, 0]);
face(panel, -0.12);
const way = block([2.55, 4.47], [0, 4]);
openings.push(way);
reveal(way, [-1.1, 0], { tint: 55 });
face(way, -1.1, { hidden: true, tint: 32 });
box([2.55, 4.47], [0, 0.15], [-1.1, 0], { tint: 90 });
const small = block([5.8, 6.46], [2.2, 3.8]);
openings.push(small);
reveal(small, [-0.12, 0]);
face(small, -0.12);
box([5.75, 6.52], [2.1, 2.2], [0, 0.06]);
// The grocery's window.
const shop = block([10.08, W - 0.02], [0.8, 3.95]);
openings.push(shop);
reveal(shop, [-0.12, 0]);
face(shop, -0.12);
for (const x of [11.05, 12.3])
  box([x - 0.035, x + 0.035], [0.8, 3.95], [-0.12, -0.03]);
box([10.08, W - 0.02], [2.98, 3.08], [-0.12, -0.03]);
box([10.05, W], [0.72, 0.82], [0, 0.05]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The sheet-iron hood over the shops climbs a little towards the corner.
const RISE = 0.032;
const hood = new THREE.ExtrudeGeometry(
  new THREE.Shape(
    [
      [0, 4.45],
      [0.3, 4.5],
      [0.34, 4.62],
      [0.42, 4.64],
      [0.42, 4.74],
      [0, 5.16],
    ].map(([z, y]) => new THREE.Vector2(-z, y))
  ),
  { depth: W, bevelEnabled: false }
);
hood.rotateY(Math.PI / 2);
const spots = hood.getAttribute('position');
for (let i = 0; i < spots.count; i++)
  spots.setY(i, spots.getY(i) + RISE * spots.getX(i));
hood.computeVertexNormals();
add(hood, {});
box([0, 9.95], [4.02, 4.5], [0, 0.12]);
box([0, 9.95], [4.02, 4.12], [0, 0.18]);
// The sign of the grocery.
slab(
  [
    [9.98, 4.27],
    [W, 4.33],
    [W, 5.15],
    [9.98, 5.03],
  ],
  [0, 0.45]
);

// The cornice.
run(
  [
    [0, 22.95],
    [0.06, 22.97],
    [0.08, 23.2],
    [0.18, 23.26],
    [0.18, 23.36],
    [0.1, 23.42],
    [0.1, 23.92],
    [0.17, 23.98],
    [0.2, 24.2],
    [0.32, 24.28],
    [0.34, 24.45],
    [0.42, 24.52],
    [0.42, 24.62],
    [0, 24.68],
  ],
  [0, W]
);

// The iron fire escape, over the second and third windows.
const LEFT = 2.65;
const RIGHT = 6.78;
const OUT = 1.1;
const iron = { tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [5.27, 8.87, 12.5, 16.13, 19.98];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.12, y], [OUT - 0.05, OUT]);
  bar([LEFT, RIGHT], [y - 0.06, y], [0.05, 0.1]);
  for (const x of [LEFT, RIGHT - 0.05])
    bar([x, x + 0.05], [y - 0.1, y], [0, OUT]);
  for (let z = 0.14; z < OUT - 0.08; z += 0.1)
    bar([z > 0.5 && floor > 0 ? 4.5 : LEFT, RIGHT], [y - 0.03, y], [z, z + 0.05]);
  for (const up of [0.48, 0.95]) {
    bar([LEFT, RIGHT], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
    for (const x of [LEFT, RIGHT - 0.03])
      bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
  }
  for (let i = 0; i <= 26; i++) {
    const x = LEFT + (i * (RIGHT - LEFT - 0.02)) / 26;
    bar([x, x + 0.016], [y, y + 0.95], [OUT - 0.024, OUT - 0.008]);
  }
  for (const x of [LEFT, RIGHT - 0.02])
    for (let z = 0.2; z < OUT; z += 0.2)
      bar([x, x + 0.016], [y, y + 0.95], [z, z + 0.016]);
  if (floor > 0)
    for (const x of [LEFT + 0.05, RIGHT - 0.1])
      run(
        [
          [0, y - 0.8],
          [0.05, y - 0.8],
          [OUT - 0.1, y - 0.09],
          [OUT - 0.2, y - 0.09],
          [0, y - 0.72],
        ],
        [x, x + 0.05],
        iron
      );
  if (floor === 0) continue;
  // The stair down to the next one.
  const low = DECKS[floor - 1];
  const from = floor === 1 ? 3.65 : 3.4;
  const to = floor === 1 ? 6.25 : 6.05;
  for (const z of [0.52, 1])
    slab(
      [
        [to - 0.17, low],
        [to, low],
        [from + 0.17, y],
        [from, y],
      ],
      [z, z + 0.03],
      iron
    );
  for (let i = 1; i < 14; i++) {
    const x = to + ((from - to) * i) / 14;
    const step = low + ((y - low) * i) / 14;
    bar([x - 0.16, x + 0.06], [step - 0.03, step], [0.52, 1.02]);
  }
}
// The drop ladder and its guides.
for (const [x, top] of [
  [2.75, 8.8],
  [2.88, 8.8],
  [3.5, 10.2],
  [3.64, 10.2],
])
  bar([x, x + 0.03], [4.3, top], [OUT + 0.02, OUT + 0.05]);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
