/** Left half of a six-bay brick pair, with half of the shared fire escape. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.9133, 230 + py / 1.9133];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00938_0063',
    start: [25, 2.3, 26.3],
    pairs: [at(0, 0, 0, 34, 920), at(0, 14.4, 0, 54, 345), at(7.6, 14.4, 0, 313, 300), at(7.6, 0, 0, 292, 934)],
    masks: [
      poly([[0, 0], [713, 0], [60, 112], [0, 130]]),
      poly([[365, 275], [713, 205], [713, 335], [420, 405], [368, 350]]),
      poly([[355, 560], [713, 515], [713, 650], [410, 690], [358, 650]]),
      poly([[343, 858], [713, 838], [713, 942], [400, 972], [345, 940]]),
      poly([[0, 970], [200, 1020], [290, 1095], [275, 1420], [0, 1450]]),
      poly([[245, 1190], [385, 1185], [385, 1420], [245, 1420]]),
      poly([[520, 1350], [600, 1190], [713, 1185], [713, 1430], [520, 1430]]),
      poly([[515, 1415], [713, 1415], [713, 1500], [515, 1500]]),
    ],
    levels: [0, 196],
  },
  {
    id: 'nynyma_rec0040_1_00938_0062',
    start: [25, 2, 25.4],
    pairs: [at(0, 0, 0, 221.7, 1004.4), at(0, 14.4, 0, 242.1, 461.4), at(7.6, 14.4, 0, 479.3, 403.1), at(7.6, 0, 0, 466.5, 1020.3)],
    masks: [
      [[0, 0], [1000, 0], [1000, 250], [780, 240], [230, 405], [0, 400]],
      [[0, 840], [320, 840], [320, 1050], [280, 1220], [0, 1220]],
      [[190, 1045], [600, 1045], [600, 1135], [190, 1135]],
      [[376, 983], [422, 983], [422, 1048], [376, 1048]],
      [[465, 930], [890, 930], [890, 1110], [465, 1110]],
      [[355, 765], [565, 755], [565, 835], [355, 840]],
      [[360, 595], [568, 590], [568, 672], [360, 678]],
      [[365, 440], [570, 438], [570, 535], [365, 535]],
    ],
    levels: [2, 201],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face } = h;
const W = 7.6;
const TOP = 14.4;

const COLS: Spot[] = [[0.8, 1.94], [3.22, 4.36], [5.67, 6.82]];
const FLOORS: Spot[] = [[1.2, 3.45], [4.85, 7.1], [8.38, 10.52], [11.8, 13.75]];
for (const [f, y] of FLOORS.entries())
  for (const [c, x] of COLS.entries()) {
    if (f === 0 && c === 2) continue;
    const o = arched(x[0], x[1], y[0], y[1] - 0.16, y[1]);
    openings.push(o);
    reveal(o, [-0.18, 0], {});
    // Behind the fire escape and the truck: borrow a clean window.
    const look =
      c === 2 ? { borrow: [-2.45, 0] as [number, number] } : f === 0 && c === 0 ? { borrow: [2.42, 0] as [number, number] } : {};
    face(o, -0.18, look);
    box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.13, y[0]], [0, 0.09]);
    band([x[0] - 0.14, x[1] + 0.14], y[1] - 0.11, y[1] + 0.08, 0.16, [0, 0.13]);
  }
// Door and its hood.
const door = arched(6.05, 7.3, 0.3, 3.3, 3.48);
openings.push(door);
reveal(door, [-0.35, 0], {});
face(door, -0.35, { hidden: true, tint: 22, of: 'wood' });
band([5.9, 7.5], 3.45, 3.72, 0.22, [0, 0.25]);
for (const x of [[5.8, 6.05], [7.3, 7.55]] as Spot[])
  run([[0, 2.95], [0.1, 3.05], [0.2, 3.45], [0, 3.45]], x);
box([5.95, 7.55], [0, 0.3], [0, 0.45], { hidden: true, tint: 75, of: 'brownstone' });

// Cornice and brackets.
run([[0, 14.98], [0.12, 15.03], [0.15, 15.15], [0.45, 15.2], [0.55, 15.35], [0.55, 15.5], [0, 15.55]], [0, W]);
run([[0, 14.3], [0.08, 14.32], [0.08, 14.42], [0, 14.44]], [0, W]);
box([0, W], [14.4, 15.0], [-0.3, 0.03]);
for (const x of [0.17, 2.4, 4.9, 7.3])
  run([[0, 14.1], [0.18, 14.25], [0.18, 14.6], [0.4, 14.9], [0.42, 15.18], [0, 15.18]], [x - 0.16, x + 0.16]);

face(block([0, W], [0, TOP]), 0, {}, openings);
body(h, W, TOP);

// Area railing left of the door.
const iron = { hidden: true, tint: 45, of: 'iron' as const };
for (let x = 4.3; x < 5.8; x += 0.16) box([x, x + 0.022], [0, 0.95], [0.8, 0.822], iron);
box([4.3, 5.8], [0.88, 0.93], [0.79, 0.83], iron);

// Half of the fire escape.
for (const y of [4.5, 8.05, 11.45]) {
  for (let z = 0.05; z < 0.9; z += 0.13) box([5.2, W], [y - 0.03, y], [z, z + 0.05], iron);
  for (const dy of [-0.1, 0.97]) box([5.2, W], [y + dy, y + dy + 0.05], [0.88, 0.92], iron);
  box([5.2, 5.24], [y + 0.97, y + 1.02], [0, 0.9], iron);
  for (let x = 5.2; x < W; x += 0.16) box([x, x + 0.018], [y, y + 0.98], [0.89, 0.91], iron);
  for (let z = 0.15; z < 0.9; z += 0.18) box([5.21, 5.23], [y, y + 0.98], [z, z + 0.018], iron);
  for (const x of [5.3, 7.2])
    run([[0, y - 0.6], [0.05, y - 0.6], [0.85, y - 0.05], [0.75, y - 0.05]], [x, x + 0.04], iron);
}

export const build = (kit: Kit) => house(kit, h, photos);
