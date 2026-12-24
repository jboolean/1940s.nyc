/** r7b-1807-30: wide brick tenement, arched ground floor, two fire escapes. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 26.2;
const TOP = 18.4;
const seen = (px: number, py: number): [number, number] => [194 + px / 1.7045, 138 + py / 1.7045];
const poly = (...p: [number, number][]) => p.map(([a, b]) => seen(a, b));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0030',
    start: [-23.9, 1, 14.7],
    pairs: [
      at(0, 0, 0, 254, 938),
      at(0, 18.4, 0, 276, 208),
      at(26.2, 18.4, 0, 566, 522),
      at(26.2, 0, 0, 568, 917),
    ],
    masks: [
      // Left fire escape and ladder.
      poly([268, 368], [330, 385], [397, 462], [395, 492], [350, 545], [393, 600], [395, 642], [350, 710], [392, 765], [392, 802], [345, 880], [390, 925], [390, 965], [365, 1000], [385, 1070], [385, 1120], [330, 1120], [325, 1225], [306, 1225], [305, 1105], [248, 1095], [250, 1050], [305, 1030], [262, 930], [264, 885], [320, 850], [268, 755], [268, 710], [325, 675], [270, 600], [268, 540], [325, 500], [270, 420]),
      // Right fire escape and ladder.
      poly([463, 562], [500, 565], [560, 615], [560, 660], [520, 665], [562, 750], [560, 785], [525, 800], [562, 865], [562, 910], [530, 925], [560, 1000], [560, 1040], [540, 1060], [542, 1215], [525, 1215], [520, 1020], [465, 1010], [465, 960], [500, 930], [462, 880], [462, 830], [498, 800], [462, 745], [462, 700], [495, 675], [465, 615]),
      // The washing.
      poly([428, 968], [458, 972], [462, 1060], [430, 1058]),
      // The car.
      poly([465, 1500], [465, 1380], [505, 1350], [590, 1330], [600, 1225], [660, 1200], [745, 1200], [745, 1500]),
    ],
    levels: [21, 191],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

// Upper floors: the windows' left and right edges.
const cols: Spot[] = [
  [0.75, 1.65], [2.9, 3.75], [4.65, 5.5], [6.45, 7.3], [8.1, 8.95], [9.7, 10.55],
  [11.75, 12.6], [13.5, 14.35], [15.35, 16.95], [18.15, 19.85], [21.05, 22.65], [24.55, 25.4],
];
const floors: Spot[] = [[4.05, 5.85], [7.0, 8.75], [9.85, 11.65], [12.7, 14.5], [15.7, 17.42]];
// Blinds, window by window.
const shades = [
  [0.45, 0.4, 0.3, 0.5, 0.4, 0.45, 0.3, 0.35, 0.4, 0.55, 0.3, 0.2],
  [0.15, 0.3, 0.6, 0.4, 0.35, 0.3, 0.5, 0.2, 0.4, 0.45, 0.6, 0.3],
  [0.65, 0.55, 0.5, 0.3, 0.4, 0.5, 0.45, 0.4, 0.5, 0.5, 0.6, 0.2],
  [0.5, 0.5, 0.7, 0.4, 0.45, 0.4, 0.35, 0.45, 0.5, 0.4, 0.55, 0.3],
  [0.3, 0.5, 0.45, 0.4, 0.5, 0.35, 0.4, 0.45, 0.3, 0.3, 0.6, 0.25],
];
const bright = [215, 210, 185, 190, 180, 185, 170, 175, 170, 160, 165, 100];
const paired = (x: Spot, y: Spot, shade: number, glass: number) => {
  const wide = x[1] - x[0] > 1.3;
  const mid = (x[0] + x[1]) / 2;
  const parts: Spot[] = wide ? [[x[0], mid - 0.06], [mid + 0.06, x[1]]] : [x];
  for (const p of parts) {
    // The lit side of the glass, and the dark side beside it.
    const m = p[0] + (p[1] - p[0]) * 0.55;
    sash([p[0], m], y, -0.22, { glass: 60, wood: 110, blind: glass, shade: Math.min(1, shade + 0.35) });
    sash([m, p[1]], y, -0.22, { glass: 48, wood: 100, blind: 100, shade });
  }
  if (wide) box([mid - 0.06, mid + 0.06], y, [-0.22, -0.1], { tint: 100 });
};
floors.forEach((y, f) => {
  cols.forEach((x, i) => {
    const hole = block(x, y);
    openings.push(hole);
    reveal(hole, [-0.22, 0], {});
    paired(x, y, shades[f][i], bright[i]);
    box([x[0] - 0.1, x[1] + 0.1], [y[0] - 0.14, y[0]], [0, 0.15], {});
    const mid = (x[0] + x[1]) / 2;
    // Carved lintels.
    box([x[0] - 0.12, x[1] + 0.12], [y[1], y[1] + 0.25], [0, 0.07], {});
    box([mid - 0.17, mid + 0.17], [y[1] + 0.25, y[1] + 0.42], [0, 0.11], {});
    box([mid - 0.09, mid + 0.09], [y[1], y[1] + 0.48], [0.07, 0.15], {});
    if (f === 0) {
      // Second floor: eared surrounds and hoods.
      for (const e of [x[0] - 0.17, x[1] + 0.07]) box([e, e + 0.1], [y[0], y[1] + 0.1], [0, 0.08], {});
      box([x[0] - 0.22, x[1] + 0.22], [y[1] + 0.25, y[1] + 0.33], [0, 0.18], {});
    }
  });
});

// Ground floor: arched windows.
const low: Spot[] = [
  [0.8, 1.6], [2.95, 3.72], [6.5, 7.3], [8.12, 8.95], [9.77, 10.6], [12.2, 13.05],
  [14.15, 15.0], [16.1, 16.95], [20.55, 21.4], [22.7, 23.5], [24.6, 25.4],
];
low.forEach((x, i) => {
  const hole = arched(x[0], x[1], 1.15, 2.7, 2.95);
  openings.push(hole);
  reveal(hole, [-0.25, 0], {});
  face(hole, -0.28, { tint: 60 });
  sash(x, [1.15, 2.78], -0.25, { glass: 52, wood: 105, blind: 160, shade: [0.35, 0.3, 0.55, 0.6, 0.5][i % 5] });
  box([x[0] - 0.08, x[1] + 0.08], [1.02, 1.15], [0, 0.14], {});
  const mid = (x[0] + x[1]) / 2;
  box([mid - 0.11, mid + 0.11], [2.93, 3.45], [0, 0.13], {});
});

// The two entrances.
const doors: Spot[] = [[4.6, 6.0], [18.4, 19.8]];
for (const d of doors) {
  const way = block(d, [0.95, 3.1]);
  openings.push(way);
  reveal(way, [-0.3, 0], {});
  face(way, -0.3, { tint: 35, hidden: true });
  for (const x of [d[0] - 0.3, d[1] + 0.05]) box([x, x + 0.25], [0.95, 3.2], [0, 0.2], {});
  box([d[0] - 0.4, d[1] + 0.4], [3.2, 3.55], [0, 0.3], {});
  box([d[0] - 0.5, d[1] + 0.5], [3.55, 3.7], [0, 0.45], {});
}
// The to-let sign by the door.
box([5.05, 6.1], [2.35, 2.85], [0.2, 0.24], {});

face(block([0, W], [0, TOP]), 0, {}, openings);

// Rustication: courses standing out between the openings.
const holes = [...low, ...doors].sort((a, b) => a[0] - b[0]);
let from = 0;
for (const [a, b] of [...holes, [W, W] as Spot]) {
  if (a - from > 0.2) {
    for (let y = 1.02; y < 3.5; y += 0.4) box([from + 0.03, a - 0.03], [y, y + 0.33], [0, 0.06], {});
    box([from, a], [0, 0.95], [0, 0.1], {});
  }
  from = b;
}

/** A moulding across the whole front. */
const moulding = (lo: number, hi: number, deep: number) =>
  run([[0, lo], [deep * 0.4, lo], [deep * 0.6, (lo + hi) / 2], [deep, (lo + hi) / 2], [deep, hi], [0, hi]], [0, W], {});
moulding(3.7, 3.98, 0.25);
moulding(6.75, 6.9, 0.12);
moulding(15.45, 15.58, 0.12);
moulding(18.0, 18.25, 0.18);

// The heavy cornice and its brackets.
run([[0, 18.75], [0.2, 18.75], [0.55, 18.95], [0.7, 19.0], [0.75, 19.3], [0, 19.4]], [-0.1, W + 0.1], {});
for (let n = 0; n <= 34; n++) {
  const x = 0.15 + (n * (W - 0.3)) / 34;
  run([[0, 18.3], [0.12, 18.3], [0.2, 18.55], [0.55, 18.75], [0.55, 18.95], [0, 18.95]], [x - 0.1, x + 0.1], {});
}

// Fire escapes.
const iron = { hidden: true, tint: 45 };
const bar = (x: number, y: number, z: number, dx: number, dy: number, dz: number) =>
  box([x, x + dx], [y, y + dy], [z, z + dz], iron);
const levels = [3.95, 6.85, 9.75, 12.6, 15.55];
for (const [a, b, dir] of [[4.4, 7.65, 1], [13.4, 17.2, -1]] as [number, number, number][]) {
  levels.forEach((y, f) => {
    for (let z = 0.08; z < 0.95; z += 0.12) bar(a, y - 0.05, z, b - a, 0.04, 0.05);
    for (const x of [a, b - 0.05]) {
      bar(x, y - 0.1, 0, 0.05, 0.1, 0.95);
      bar(x, y + 0.95, 0, 0.04, 0.05, 0.95);
      run([[0, y - 0.7], [0.06, y - 0.7], [0.9, y - 0.1], [0.82, y - 0.1]], [x, x + 0.04], iron);
    }
    bar(a, y - 0.1, 0.92, b - a, 0.1, 0.04);
    for (const r of [0.55, 0.95]) bar(a, y + r, 0.92, b - a, 0.04, 0.04);
    const n = Math.round((b - a) / 0.18);
    for (let k = 0; k <= n; k++) bar(a + ((b - a - 0.02) * k) / n, y, 0.93, 0.022, 0.95, 0.022);
    if (f < 4) {
      // The stair up to the next balcony.
      const x0 = (a + b) / 2 - dir * 1.0;
      const rise = levels[f + 1] - y;
      for (let k = 1; k < 13; k++)
        bar(x0 + (dir * 2.0 * k) / 13 - 0.1, y + (rise * k) / 13, 0.3, 0.2, 0.035, 0.5);
      for (const z of [0.3, 0.78])
        for (const up of [0, 0.85])
          slab(
            [[x0 - 0.04, y + up], [x0 + 0.04, y + up], [x0 + dir * 2 + 0.04, y + rise + up], [x0 + dir * 2 - 0.04, y + rise + up]],
            [z, z + 0.04], iron
          );
    }
  });
}
// Drop ladders.
for (const x of [4.9, 15.5]) {
  for (const s of [0, 0.4]) bar(x + s, 1.7, 0.96, 0.05, 3.2, 0.04);
  for (let y = 1.8; y < 4.8; y += 0.3) bar(x, y, 0.96, 0.42, 0.03, 0.03);
}

// Stoops, railings and the yard fence.
for (const d of doors) {
  for (let n = 0; n < 6; n++)
    box(d, [0, 0.95 - 0.16 * n], [n ? 0.45 + 0.22 * n : 0, 0.67 + 0.22 * n], { hidden: true, tint: 105 });
  for (const x of [d[0] - 0.25, d[1]]) box([x, x + 0.25], [0, 0.95], [0, 1.7], { tint: 130, hidden: true });
  for (const x of [d[0] - 0.15, d[1] + 0.1]) {
    bar(x, 1.8, 0, 0.05, 0.05, 1.7);
    for (let z = 0.1; z < 1.75; z += 0.2) bar(x, 0.95, z, 0.03, 0.9, 0.03);
  }
}
for (const [a, b] of [[0.2, 4.3], [6.3, 18.1], [20.1, W]] as Spot[]) {
  for (const y of [0.2, 0.9]) bar(a, y, 1.6, b - a, 0.05, 0.05);
  const n = Math.round((b - a) / 0.18);
  for (let k = 0; k <= n; k++) bar(a + ((b - a) * k) / n, 0, 1.61, 0.025, 1.0, 0.025);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
