/** Block 1067 lot 26, left half of the pair: five floors, arched hooded window over the low door. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Photo } from '../parts.ts';
import { at, body, course } from '../row.ts';

const W = 6.4;
const TOP = 17.6;

const seen = (px: number, py: number): [number, number] => [402 + px / 1.9280, 312 + py / 1.9280]; // from picture 3, for masks
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0026',
    start: [0.6, 1.5, 37.1],
    pairs: [
      at(0, 0, 0, 462, 1008),
      at(0, 17.2, 0, 477, 382),
      at(6.4, 17.2, 0, 703, 386),
      at(6.4, 0, 0, 706, 1010),
    ],
    masks: [
      // car
      [seen(150, 1420), seen(155, 1335), seen(195, 1302), seen(320, 1290), seen(355, 1245), seen(480, 1243), seen(530, 1285), seen(560, 1325), seen(655, 1350), seen(690, 1385), seen(690, 1425), seen(150, 1425)],
      // board and marker
      [seen(50, 1415), seen(332, 1415), seen(335, 1372), seen(372, 1338), seen(410, 1372), seen(412, 1415), seen(695, 1415), seen(695, 1500), seen(50, 1500)],
    ],
    levels: [54, 204],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, window, sill } = h;

// Upper three floors: [centre, foot, top, hood] read window by window.
for (const [c, foot, top, hood] of [
  [1.02, 14.55, 16.25, 16.4], [3.1, 14.53, 16.23, 16.38], [5.15, 14.5, 16.18, 16.35],
  [1.02, 11.42, 13.27, 13.45], [3.12, 11.38, 13.22, 13.4], [5.17, 11.37, 13.22, 13.4],
  [0.97, 7.92, 9.97, 10.15], [3.08, 7.87, 9.95, 10.12], [5.19, 7.86, 9.93, 10.1],
] as const) {
  window(c, 0.48, 0.09, [foot, top, top], -0.2, 110);
  sill(c - 0.7, c + 0.7, foot - 0.02);
  // architrave and hood
  for (const s of [-1, 1])
    box([c + s * 0.56 - 0.08, c + s * 0.56 + 0.08], [foot, top + 0.08], [0, 0.05], {});
  box([c - 0.64, c + 0.64], [top, hood], [0, 0.07], {});
  box([c - 0.76, c + 0.76], [hood, hood + 0.2], [0, 0.2], {});
}

// Parlour: two tall windows.
for (const c of [3.1, 5.25]) {
  window(c, 0.5, 0.09, [3.77, 6.47, 6.47], -0.2, 90);
  for (const s of [-1, 1])
    box([c + s * 0.58 - 0.08, c + s * 0.58 + 0.08], [3.75, 6.55], [0, 0.06], {});
  box([c - 0.82, c + 0.82], [6.7, 6.9], [0, 0.2], {});
}

// Arched window in the carved surround.
window(1.12, 0.71, 0.1, [3.85, 5.85, 6.56], -0.25, 80);
band([0.3, 1.94], 5.85, 6.66, 0.14, [0, 0.1], {});
for (const [x0, x1] of [[0.02, 0.34], [1.91, 2.23]] as const) {
  box([x0, x1], [3.7, 5.9], [0, 0.1], {});
  box([x0, x1], [5.9, 7.1], [0, 0.18], {});
}
box([0.98, 1.3], [6.62, 7.1], [0, 0.2], {});
box([0, 2.3], [7.05, 7.2], [0, 0.24], {});
band([-0.02, 2.34], 7.17, 7.63, 0.16, [0, 0.28], {});

// Sill band and string course above the basement.
box([0, W], [3.6, 3.75], [0, 0.12], {});
course(h, [0, W], 2.95, 0.1);

// Ground floor: door at left, arched window, arched door at right.
for (const [x0, x1, foot, spring, top, z] of [
  [0.38, 1.6, 0.12, 2.5, 2.5, -0.3],
  [2.6, 3.6, 0.72, 2.35, 2.59, -0.22],
  [4.8, 5.82, 0.12, 2.33, 2.57, -0.3],
] as const) {
  const hole = top > spring ? arched(x0, x1, foot, spring, top) : block([x0, x1], [foot, top]);
  openings.push(hole);
  reveal(hole, [z, 0], { twin: (x0 + x1) / 2, tint: 60 });
  face(hole, z, { twin: (x0 + x1) / 2 });
}

// Cornice: frieze, brackets, dentils, crown.
box([0, W], [16.95, 17.05], [0, 0.1], {});
box([0, W], [17.05, 17.55], [0, 0.08], {});
for (const x of [0.3, 2.17, 4.1, 5.98]) {
  run([[0, 16.8], [0.15, 16.85], [0.45, 17.55], [0, 17.55]], [x - 0.13, x + 0.13], {});
}
for (let x = 0.75; x < 5.8; x += 0.43)
  if (Math.abs(x - 2.17) > 0.25 && Math.abs(x - 4.1) > 0.25)
    box([x - 0.08, x + 0.08], [17.37, 17.55], [0.08, 0.3], {});
run([[0, 17.55], [0.5, 17.55], [0.52, 17.72], [0.62, 17.82], [0.62, 17.95], [0, 17.95]], [-0.05, W], {});
body(h, W, TOP);

face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
