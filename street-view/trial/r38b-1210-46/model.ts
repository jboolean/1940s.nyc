/** Block 1210 lot 46: brownstone with a two-storey bowed bay, door left. */
import { ExtrudeGeometry, Shape } from 'three';
import type { Kit } from '../page.ts';
import { house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../page.ts';

const seen = (px: number, py: number): [number, number] => [325 + px / 1.385, 275 + py / 1.385];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01210_0046',
    start: [-6.5, 3.2, 28],
    pairs: [at(0, 0, 0, 392, 1278), at(0, 19.1, 0, 385, 345), at(6.1, 19.1, 0, 648, 380), at(6.1, 0, 0, 692, 1262)],
    masks: [
      [seen(215, 1362), seen(591, 1355), seen(591, 1485), seen(215, 1485)],
      [seen(0, 1260), seen(100, 1262), seen(215, 1370), seen(225, 1500), seen(0, 1500)],
      [seen(424, 1360), seen(445, 1295), seen(472, 1360)],
      [seen(100, 1130), seen(138, 1112), seen(175, 1215), seen(132, 1222)],
      [seen(250, 1118), seen(285, 1112), seen(338, 1212), seen(297, 1220)],
    ],
    levels: [9, 187],
  },
  {
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: 'nynyma_rec0040_1_01210_0047',
    start: [-5.5, 4.3, 24.6],
    pairs: [at(0, 0, 0, 94.8, 1244.2), at(0, 19.1, 0, 159, 263.4), at(6.1, 19.1, 0, 432.3, 343.5), at(6.1, 0, 0, 407.3, 1220.6)],
    masks: [
      [[0, 1150], [130, 1160], [230, 1275], [225, 1345], [0, 1345]],
      [[430, 1222], [758, 1222], [758, 1296], [430, 1296]],
      [[590, 1222], [610, 1165], [630, 1222]],
      [[0, 1400], [360, 1400], [360, 1500], [0, 1500]],
    ],
    levels: [5, 193],
  },
];

const W = 6.1;
const TOP = 19.1;
const BAY = { x0: 0.85, x1: 5.75, d: 0.72, y0: 7.19, y1: 15.17 };
const BANDS: [number, number, number][] = [
  [7.19, 7.35, 0.06], [7.75, 7.9, 0.08], [10.5, 10.68, 0.07], [10.68, 10.9, 0.15],
  [14.0, 14.36, 0.15], [15.02, 15.17, 0.1],
];
const WINDOWS: [number, number, number, number][] = [
  [0.68, 1.54, 15.2, 16.87], [2.76, 3.62, 15.2, 16.87], [4.84, 5.68, 15.2, 16.87],
  [3.12, 4.06, 3.72, 6.1], [5.2, 6.03, 3.72, 6.1],
];
const CORNICE: Spot = [18.7, 19.3];
// Stoop: front x, terrace floor, rail top, door centre and sill.
const ST = { x0: 0.3, x1: 3.9, z: 2.35, floor: 1.5, rail: 2.3, door: 1.35, sill: 3.0 };

const h = maker();
const { openings, box, slab, run, reveal, face, add } = h;
const rect = (x0: number, x1: number, y0: number, y1: number): Spot[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// Windows: the glass set back, wearing the photo.
for (const [a, b, y0, y1] of WINDOWS) {
  const hole = rect(a, b, y0, y1);
  openings.push(hole);
  reveal(hole, [-0.15, 0]);
  face(hole, -0.15);
}

// The bowed bay and its mouldings, all wearing the photo.
const bow = (y0: number, y1: number, out: number, look = {}) => {
  const c = (BAY.x0 + BAY.x1) / 2;
  const half = (BAY.x1 - BAY.x0) / 2 + out;
  const s = new Shape();
  s.moveTo(c - half, 0);
  for (let i = 0; i <= 24; i += 1) {
    const t = -1 + i / 12;
    s.lineTo(c + half * t, -((BAY.d + out) * (1 - Math.abs(t) ** 2.4) + 0.05 + out));
  }
  s.lineTo(c + half, 0);
  const g = new ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  add(g, look);
};
bow(BAY.y0 - 0.03, BAY.y0, 0.05, { hidden: true, tint: 55, of: 'brownstone' });
bow(BAY.y0, BAY.y1, 0);
for (const [a, b, o] of BANDS) bow(a, b, o);

// The bracketed cornice.
const [c0, c1] = CORNICE;
run([[0, c0], [0.2, c0 + 0.05], [0.26, c0 + 0.25], [0.48, c0 + 0.35], [0.5, c1], [0, c1]], [0, W]);

// The stoop: stair, banisters, terrace and its carved front.
const grey = (tint: number) => ({ hidden: true, tint, of: 'brownstone' as const });
const { floor, rail, sill, door, z } = ST;
const N = 7;
const L = z - 0.8;
for (let i = 0; i < N; i += 1)
  box([door - 0.65, door + 0.65], [0, sill - (i * (sill - floor)) / N], [(i * L) / N, ((i + 1) * L) / N], grey(72));
for (const x of [door - 0.83, door + 0.65])
  run([[0, sill - 0.2], [L + 0.1, floor - 0.2], [L + 0.1, floor + 0.55], [0, sill + 0.65]], [x, x + 0.18], grey(78));
box([ST.x0, ST.x1], [0, floor], [L, z - 0.02], grey(66));
face(rect(ST.x0, ST.x1, 0, floor), z);
const holes: Spot[][] = [];
for (let x = ST.x0 + 0.35; x < ST.x1 - 0.4; x += 0.27) holes.push(rect(x, x + 0.13, floor + 0.2, rail - 0.25));
slab(rect(ST.x0, ST.x1, floor, rail), [z - 0.16, z], {}, holes);
for (const x of [ST.x0, ST.x1 - 0.26]) {
  box([x, x + 0.26], [rail, rail + 0.22], [z - 0.24, z + 0.02]);
  box([x, x + 0.16], [floor, rail], [L, z - 0.16], grey(72));
}

body(h, W, TOP);
face(rect(0, W, 0, TOP), 0, {}, [...openings]);

export const build = (kit: Kit) => house(kit, h, photos);
