/** Block 1807: six-storey brick apartment house, two front fire escapes. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 26.2;
const TOP = 20;
const seen = (px: number, py: number): [number, number] => [0 + px / 1.4778, 0 + py / 1.4778];
const poly = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0032a',
    start: [-12.5, 0.4, 13.2],
    pairs: [
      at(0, 0, 0, 8, 935),
      at(0, 20, 0, 53, -210),
      at(26.2, 20, 0, 564, 412),
      at(26.2, 0, 0, 553, 915),
    ],
    masks: [
      // Left fire escape.
      poly([318,185],[405,215],[495,300],[490,365],[430,420],[482,470],[480,535],[410,600],[472,655],[470,720],[420,800],[462,850],[458,900],[400,950],[447,1030],[440,1095],[345,1105],[340,1160],[312,1160],[320,1055],[262,1050],[262,995],[355,940],[278,860],[278,795],[400,715],[292,660],[292,580],[415,515],[305,460],[305,385],[420,330],[320,245]),
      // Right fire escape.
      poly([605,480],[665,485],[730,560],[725,600],[680,620],[728,690],[725,740],[680,770],[725,840],[720,880],[690,900],[715,970],[710,1020],[680,1060],[725,1125],[715,1170],[670,1165],[668,1210],[650,1205],[650,1155],[585,1145],[585,1100],[645,1080],[585,990],[585,935],[650,900],[590,830],[592,780],[660,740],[598,680],[598,630],[655,590],[610,540]),
      // The hanging cloth.
      poly([540,930],[570,932],[576,1038],[537,1032]),
      // Sky and the neighbour.
      poly([432,20],[935,0],[935,1340],[822,1330],[822,600],[865,590],[600,255]),
      // Cars and the board.
      poly([-5,1300],[40,1360],[100,1505],[-5,1505]),
      poly([525,1445],[720,1440],[730,1390],[765,1420],[800,1390],[840,1360],[930,1320],[930,1505],[525,1505]),
    ],
    levels: [27, 181],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const greys = { glass: 55, wood: 100, blind: 185 };

// Floors 2 to 6: left and right of each window, then its foot and head.
type Floor = { x: number[]; y: Spot; rise: number; shade: number[] };
const floors: Floor[] = [
  { // 2
    x: [117,188, 277,348, 408,478, 550,620, 675,745, 795,868, 950,1027, 1092,1172, 1235,1370, 1465,1603, 1712,1840, 2000,2085],
    y: [3.98, 5.75], rise: 0.05,
    shade: [0.6, 0.6, 0.3, 0.3, 0.2, 0.5, 0.7, 0.5, 0.5, 0.6, 0.4, 0.4],
  },
  { // 3
    x: [130,197, 292,362, 425,495, 567,637, 695,765, 815,890, 975,1052, 1115,1192, 1262,1400, 1495,1630, 1730,1865, 2025,2110],
    y: [6.95, 8.65], rise: 0.2,
    shade: [0.05, 0.55, 0.2, 0.3, 0.2, 0.5, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5],
  },
  { // 4
    x: [140,212, 305,377, 443,515, 585,657, 715,788, 838,915, 997,1077, 1137,1218, 1290,1430, 1522,1668, 1757,1900, 2060,2145],
    y: [9.73, 11.6], rise: 0.35,
    shade: [0.2, 0.5, 0.1, 0.3, 0.3, 0.5, 0.5, 0.4, 0.5, 0.5, 0.7, 0.3],
  },
  { // 5
    x: [155,226, 320,390, 458,530, 600,675, 733,805, 858,935, 1020,1100, 1165,1245, 1320,1455, 1550,1697, 1795,1935, 2090,2175],
    y: [12.67, 14.6], rise: 0.45,
    shade: [0.5, 0.5, 0.4, 0.3, 0.4, 0.45, 0.45, 0.5, 0.5, 0.4, 0.55, 0.5],
  },
  { // 6
    x: [170,238, 335,408, 475,545, 615,690, 752,825, 878,955, 1045,1125, 1190,1272, 1355,1495, 1588,1727, 1830,1975, 2125,2215],
    y: [15.85, 17.75], rise: 0.65,
    shade: [0.5, 0.4, 0.5, 0.4, 0.4, 0.5, 0.45, 0.8, 0.4, 0.4, 0.6, 0.5],
  },
];
for (const [f, floor] of floors.entries()) {
  for (let i = 0; i < 12; i++) {
    const a = floor.x[2 * i] / 80 - 1;
    const b = floor.x[2 * i + 1] / 80 - 1;
    const up = (floor.rise * i) / 11;
    const y: Spot = [floor.y[0] + up, floor.y[1] + up];
    const hole = block([a, b], y);
    openings.push(hole);
    reveal(hole, [-0.25, 0], {});
    const shade = floor.shade[i];
    if (b - a > 1.4) {
      const m = (a + b) / 2;
      sash([a, m - 0.08], y, -0.25, { ...greys, shade });
      sash([m + 0.08, b], y, -0.25, { ...greys, shade: shade * 0.8 });
      box([m - 0.08, m + 0.08], y, [-0.25, -0.08], {});
    } else sash([a, b], y, -0.25, { ...greys, shade });
    box([a - 0.08, b + 0.08], [y[0] - 0.14, y[0]], [0, 0.15], {});
    // Flared lintel with keystone.
    slab([[a - 0.08, y[1]], [a - 0.24, y[1] + 0.33], [b + 0.24, y[1] + 0.33], [b + 0.08, y[1]]], [0, 0.06], {});
    box([(a + b) / 2 - 0.13, (a + b) / 2 + 0.13], [y[1], y[1] + (f ? 0.48 : 0.62)], [0, 0.13], {});
    if (!f) {
      box([a - 0.16, a], y, [0, 0.06], {});
      box([b, b + 0.16], y, [0, 0.06], {});
    }
  }
}

// Ground floor: arched windows.
const low: Spot[] = [[107,172],[262,325],[527,597],[650,718],[775,842],[963,1032],[1118,1185],[1265,1335],[1625,1700],[1780,1850],[1935,2010]];
const drawn = [0.2, 0.5, 0.4, 0.4, 0.4, 0.3, 0.6, 0.6, 0.5, 0.5, 0.3];
for (const [i, [p, q]] of low.entries()) {
  const a = p / 80 - 1;
  const b = q / 80 - 1;
  const hole = arched(a, b, 1.15, 2.65, 2.95);
  openings.push(hole);
  reveal(hole, [-0.25, 0], {});
  face(hole, -0.3, {});
  sash([a, b], [1.15, 2.85], -0.25, { ...greys, shade: drawn[i] });
  box([(a + b) / 2 - 0.1, (a + b) / 2 + 0.1], [2.9, 3.25], [0, 0.1], {});
}
// Rusticated courses between the ground windows.
for (const [a, b] of [[0,0.3],[1.2,2.25],[3.1,3.45],[5.35,5.55],[6.5,7.1],[8,8.65],[9.55,11],[11.9,12.95],[13.85,14.8],[15.7,16.6],[18.85,19.3],[20.3,21.2],[22.2,23.15],[24.15,W]] as Spot[])
  for (const y of [1.25, 1.65, 2.05, 2.45]) box([a, b], [y, y + 0.3], [0, 0.04], {});

// The two doors, with hoods.
const SILL = 1.0;
for (const [a, b] of [[3.8, 5.0], [17.0, 18.45]] as Spot[]) {
  const way = block([a, b], [SILL, 3.0]);
  openings.push(way);
  reveal(way, [-0.3, 0], {});
  face(way, -0.3, {});
  box([a - 0.35, a - 0.05], [SILL, 3.05], [0, 0.2], {});
  box([b + 0.05, b + 0.35], [SILL, 3.05], [0, 0.2], {});
  box([a - 0.45, b + 0.45], [3.05, 3.65], [0, 0.3], {});
  for (const n of [0, 1, 2, 3, 4])
    box([a, b], [0, SILL - 0.2 * n], [0.3 * n, 0.3 * (n + 1)], { hidden: true, tint: 100 });
  for (const x of [a - 0.4, b + 0.1])
    box([x, x + 0.3], [0, SILL], [0, 1.6], { hidden: true, tint: 140 });
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// Base mouldings and string courses (the upper one climbs to the right).
box([0, 3.75], [0.75, 0.95], [0, 0.08], {});
box([5.05, 16.95], [0.75, 0.95], [0, 0.08], {});
box([18.5, W], [0.75, 0.95], [0, 0.08], {});
box([0, W], [3.6, 3.82], [0, 0.18], {});
box([0, W], [6.75, 6.92], [0, 0.1], {});
for (let n = 0; n < 6; n++) {
  const x: Spot = [(W * n) / 6, (W * (n + 1)) / 6];
  const y = 15.6 + 0.12 * n;
  box(x, [y, y + 0.12], [0, 0.1], {});
}

// Frieze mouldings and the bracketed cornice.
box([0, W], [18.75, 18.9], [0, 0.1], {});
box([0, W], [19.45, 19.65], [0, 0.15], {});
run([[0, 19.9], [0.2, 19.9], [0.25, 20.15], [0, 20.15]], [0, W], {});
box([0, W], [20.15, 20.65], [0, 0.12], {});
run([[-0.3, 20.65], [0.75, 20.65], [0.85, 20.95], [0.9, 21.1], [-0.3, 21.1]], [0, W], {});
for (let x = 0.15; x < W - 0.3; x += 0.8)
  run([[0, 20.0], [0.22, 20.1], [0.35, 20.45], [0.7, 20.65], [0, 20.65]], [x, x + 0.28], {});

// Fire escapes.
const iron = { hidden: true, tint: 45 };
for (const [a, b] of [[4.2, 7.9], [13.3, 17.3]] as Spot[]) {
  const levels = [3.85, 6.75, 9.6, 12.55, 15.65];
  for (const [i, y] of levels.entries()) {
    box([a, b], [y - 0.08, y], [0, 1], iron);
    for (const r of [0.45, 0.95]) {
      box([a, b], [y + r, y + r + 0.04], [0.96, 1], iron);
      for (const x of [a, b - 0.04]) box([x, x + 0.04], [y + r, y + r + 0.04], [0, 1], iron);
    }
    for (let x = a; x <= b; x += 0.18) box([x, x + 0.022], [y, y + 0.98], [0.97, 0.99], iron);
    const next = levels[i + 1];
    if (next === undefined) continue;
    const [x0, x1] = [a + 0.5, b - 0.9];
    for (const z of [0.3, 0.85])
      slab([[x0, y], [x0 + 0.18, y], [x1 + 0.18, next], [x1, next]], [z, z + 0.04], iron);
    for (let n = 1; n < 12; n++) {
      const x = x0 + ((x1 - x0) * n) / 12;
      const t = y + ((next - y) * n) / 12;
      box([x, x + 0.22], [t, t + 0.03], [0.3, 0.89], iron);
    }
  }
  // Drop ladder.
  for (const x of [a + 0.3, a + 0.75]) box([x, x + 0.05], [3, 6.7], [1.03, 1.07], iron);
  for (let y = 3.1; y < 4; y += 0.3) box([a + 0.3, a + 0.8], [y, y + 0.03], [1.03, 1.07], iron);
}

// Yard fence.
for (const [a, b] of [[0, 3.35], [5.45, 16.55], [18.9, W]] as Spot[]) {
  for (const y of [0.2, 0.9]) box([a, b], [y, y + 0.05], [1.6, 1.64], iron);
  for (let x = a; x <= b; x += 0.16) box([x, x + 0.025], [0, 1], [1.6, 1.625], iron);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
