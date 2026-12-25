/** Right half of a six-bay brick pair, with half of the shared fire escape. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [232 + px / 1.7442, 173 + py / 1.7442];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [15.4, 1.7, 24.7],
    pairs: [at(0, 0, 0, 292, 934), at(0, 14.3, 0, 313, 300), at(7.6, 14.3, 0, 628, 243), at(7.6, 0, 0, 633, 953)],
    masks: [
      poly([[0, 0], [650, 0], [0, 115]]),
      poly([[0, 300], [270, 300], [298, 340], [298, 420], [200, 450], [0, 455]]),
      poly([[0, 575], [265, 575], [292, 600], [292, 680], [200, 700], [0, 710]]),
      poly([[0, 862], [260, 865], [285, 880], [285, 970], [200, 985], [0, 990]]),
      poly([[60, 1260], [200, 1180], [520, 1175], [560, 1250], [770, 1265], [804, 1390], [804, 1500], [60, 1500]]),
    ],
    levels: [8, 204],
  },
  {
    id: 'nynyma_rec0040_1_00938_0062',
    start: [14, 1.9, 22.3],
    pairs: [at(0, 0, 0, 466.2, 1020.5), at(0, 14.3, 0, 479.4, 402.9), at(7.6, 14.3, 0, 788.7, 324.1), at(7.6, 0, 0, 818.5, 1044.5)],
    masks: [
      [[0, 0], [1000, 0], [1000, 250], [780, 270], [450, 355], [0, 380]],
      [[465, 930], [890, 930], [890, 1110], [465, 1110]],
      [[190, 1045], [600, 1045], [600, 1135], [190, 1135]],
      [[850, 830], [1000, 830], [1000, 1250], [850, 1250]],
      [[355, 765], [565, 755], [565, 835], [355, 840]],
      [[360, 595], [568, 590], [568, 672], [360, 678]],
      [[365, 440], [570, 438], [570, 535], [365, 535]],
    ],
    levels: [16, 200],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face } = h;
const W = 7.6;
const TOP = 14.3;

const COLS: Spot[] = [[0.72, 1.82], [3.04, 4.16], [5.42, 6.54]];
const FLOORS: Spot[] = [[1.25, 3.45], [4.95, 7.12], [8.4, 10.5], [11.8, 13.72]];
for (const [f, y] of FLOORS.entries())
  for (const [c, x] of COLS.entries()) {
    if (f === 0 && c === 0) continue;
    const o = arched(x[0], x[1], y[0], y[1] - 0.16, y[1]);
    openings.push(o);
    reveal(o, [-0.18, 0], {});
    // Behind the fire escape and the car: borrow a clean window.
    const look = f === 0 ? { borrow: [0, 7.15] as [number, number] } : c === 0 ? { borrow: [2.33, 0] as [number, number] } : {};
    face(o, -0.18, look);
    box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.13, y[0]], [0, 0.09]);
    band([x[0] - 0.14, x[1] + 0.14], y[1] - 0.11, y[1] + 0.08, 0.16, [0, 0.13]);
  }
// Door and its hood.
const door = arched(0.15, 1.35, 0.3, 3.3, 3.48);
openings.push(door);
reveal(door, [-0.35, 0], {});
face(door, -0.35, { hidden: true, tint: 22, of: 'wood' });
band([0.0, 1.55], 3.45, 3.72, 0.22, [0, 0.25]);
for (const x of [[0, 0.15], [1.35, 1.6]] as Spot[])
  run([[0, 2.95], [0.1, 3.05], [0.2, 3.45], [0, 3.45]], x);
box([0, 1.6], [0, 0.3], [0, 0.45], { hidden: true, tint: 75, of: 'brownstone' });

// Cornice and brackets.
run([[0, 14.88], [0.12, 14.93], [0.15, 15.05], [0.45, 15.1], [0.55, 15.25], [0.55, 15.4], [0, 15.45]], [0, W]);
run([[0, 14.2], [0.08, 14.22], [0.08, 14.32], [0, 14.34]], [0, W]);
box([0, W], [14.3, 14.9], [-0.3, 0.03]);
for (const x of [0.3, 2.37, 4.69, 7.08])
  run([[0, 14.0], [0.18, 14.15], [0.18, 14.5], [0.4, 14.8], [0.42, 15.08], [0, 15.08]], [x - 0.16, x + 0.16]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

// Half of the fire escape.
const iron = { hidden: true, tint: 45, of: 'iron' as const };
for (const y of [4.5, 8.05, 11.45]) {
  for (let z = 0.05; z < 0.9; z += 0.13) box([0, 2.35], [y - 0.03, y], [z, z + 0.05], iron);
  for (const dy of [-0.1, 0.97]) box([0, 2.35], [y + dy, y + dy + 0.05], [0.88, 0.92], iron);
  box([2.31, 2.35], [y + 0.97, y + 1.02], [0, 0.9], iron);
  for (let x = 0.05; x < 2.35; x += 0.16) box([x, x + 0.018], [y, y + 0.98], [0.89, 0.91], iron);
  for (let z = 0.15; z < 0.9; z += 0.18) box([2.32, 2.34], [y, y + 0.98], [z, z + 0.018], iron);
  for (const x of [0.4, 2.25])
    run([[0, y - 0.6], [0.05, y - 0.6], [0.85, y - 0.05], [0.75, y - 0.05]], [x, x + 0.04], iron);
}

export const build = (kit: Kit) => house(kit, h, photos);
