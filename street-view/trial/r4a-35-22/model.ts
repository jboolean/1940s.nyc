/** Block 35 lot 22: a corner brick house, C.E. Bickford & Co, over a stone-piered ground floor. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [339 + px / 1.2584, 0 + py / 1.2584];
const W = 6.5;
const TOP = 15.6;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00035_0023',
    start: [15.4, 0.7, 15.4],
    pairs: [
      at(0, 0, 0, 448, 1112),
      at(0, 15.6, 0, 399, 151),
      at(6.5, 15.6, 0, 724, -62),
      at(6.5, 0, 0, 846, 1100),
    ],
    masks: [
      // The lamp post with its lamp.
      [seen(366, 545), seen(386, 545), seen(398, 640), seen(410, 690), seen(408, 720), seen(398, 735), seen(412, 760), seen(424, 960), seen(402, 960), seen(394, 800), seen(378, 750), seen(384, 730), seen(362, 710), seen(362, 690), seen(376, 670), seen(366, 620)],
      // The street signs, the post below and the letter box.
      [seen(338, 975), seen(366, 955), seen(402, 960), seen(424, 955), seen(440, 945), seen(466, 950), seen(486, 990), seen(482, 1015), seen(436, 1012), seen(450, 1250), seen(470, 1300), seen(486, 1435), seen(420, 1435), seen(424, 1308), seen(384, 1304), seen(380, 1232), seen(410, 1222), seen(424, 1240), seen(408, 1022), seen(342, 1028)],
      // The black edge of the film.
      [seen(250, -80), seen(720, -80), seen(720, 29), seen(250, 29)],
      // The hydrant.
      [seen(188, 1365), seen(212, 1332), seen(240, 1365), seen(236, 1436), seen(194, 1436)],
      // The board.
      [seen(-10, 1415), seen(10, 1410), seen(25, 1378), seen(45, 1414), seen(175, 1412), seen(175, 1500), seen(-10, 1500)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, sill } = h;
const GLASS = -0.22;

// Three windows on each of three upper floors and the second.
const rows: [number, number, Spot[]][] = [
  [11.6, 13.45, [[0.78, 1.77], [2.71, 3.69], [4.68, 5.71]]],
  [8.65, 10.55, [[0.75, 1.75], [2.68, 3.68], [4.66, 5.7]]],
  [5.0, 7.45, [[0.75, 1.75], [2.68, 3.68], [4.66, 5.7]]],
];
for (const [foot, top, across] of rows) {
  for (const [a, b] of across) {
    const o = block([a, b], [foot, top]);
    openings.push(o);
    reveal(o, [GLASS, 0]);
    face(o, GLASS);
    const mid = (foot + top) / 2;
    box([a, b], [mid - 0.03, mid + 0.03], [GLASS, GLASS + 0.05]);
    sill(a - 0.08, b + 0.08, foot);
    box([a - 0.1, b + 0.1], [top, top + 0.24], [0, 0.04]);
  }
}

// The plain parapet and its brick mouldings.
box([0, W], [14.05, 14.18], [0, 0.07]);
box([0, W], [14.5, 14.62], [0, 0.07]);
box([0, W], [15.35, 15.6], [0, 0.14]);

// The shopfront: sign frieze and cornice.
box([0, W], [4.05, 4.55], [0, 0.12]);
run([[0, 4.55], [0.14, 4.58], [0.24, 4.7], [0, 4.74]], [0, W]);

// The part of the signboard behind the street signs: plain.
box([3.42, 5.22], [4.09, 4.51], [0.12, 0.128], { hidden: true, tint: 48 });

// Stone piers.
for (const [a, b] of [[0, 0.65], [1.95, 2.45], [3.95, 4.35], [5.95, W]]) {
  box([a, b], [0, 3.82], [0, 0.14]);
  box([a - 0.04, b + 0.04], [3.82, 4.05], [0, 0.2]);
}

// The door, up the stoop.
const SILL = 1.05;
const door = block([0.65, 1.95], [SILL, 4.02]);
openings.push(door);
reveal(door, [-0.6, 0]);
face(door, -0.6);
box([0.65, 1.95], [3.25, 3.37], [-0.6, -0.5]);

// The two shop windows over their panels.
for (const [a, b] of [[2.45, 3.95], [4.35, 5.95]]) {
  const o = block([a, b], [2.08, 3.95]);
  openings.push(o);
  reveal(o, [-0.2, 0]);
  face(o, -0.2);
  box([a, b], [1.94, 2.08], [0, 0.12]);
  box([a, b], [1.45, 1.55], [0, 0.07]);
}

// Basement windows in the areaway.
for (const [a, b] of [[2.5, 3.9], [4.4, 5.9]]) {
  const o = block([a, b], [0.15, 1.35]);
  openings.push(o);
  reveal(o, [-0.3, 0]);
  face(o, -0.3);
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// The stoop: five steps up to the door.
const STEPS = 5;
const RISE = SILL / STEPS;
for (let i = 0; i < STEPS; i++) {
  box([0.45, 1.9], [0, SILL - i * RISE], [i === 0 ? 0 : 0.35 + (i - 1) * 0.28, 0.35 + i * 0.28]);
}

// Iron rails of the stoop.
const iron = { tint: 30 };
for (const x of [0.45, 1.9]) {
  run([[0.3, 1.95], [0.3, 2.01], [1.62, 1.15], [1.62, 1.09]], [x - 0.025, x + 0.025], iron);
  for (let k = 0; k <= 5; k++) {
    const z = 0.32 + k * 0.258;
    box([x - 0.015, x + 0.015], [0, 1.98 - k * 0.17], [z, z + 0.03], iron);
  }
}

// The areaway railing.
const Z = 1.35;
box([1.9, 6.3], [1.02, 1.07], [Z, Z + 0.04], iron);
box([1.9, 6.3], [0.14, 0.18], [Z, Z + 0.04], iron);
for (let x = 1.95; x <= 6.3; x += 0.15) box([x, x + 0.025], [0, 1.12], [Z, Z + 0.025], iron);
box([6.27, 6.31], [1.02, 1.07], [0, Z], iron);
for (let z = 0.15; z < Z; z += 0.15) box([6.28, 6.3], [0, 1.12], [z, z + 0.025], iron);

// The To Let card in the third-floor window.
box([1.13, 1.75], [9.0, 10.15], [-0.1, -0.07]);

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
