/** r7a-1807-32: wide brick apartment house, two fire escapes. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 20;
const TOP = 20;
const seen = (px: number, py: number): [number, number] => [192 + px / 1.7143, 140 + py / 1.7143];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01807_0030',
    start: [-13.6, 0.8, 13.9],
    pairs: [
      at(0, 0, 0, 252, 935),
      at(0, 20, 0, 273, 210),
      at(20, 20, 0, 570, 518),
      at(20, 0, 0, 567, 912),
    ],
    masks: [
      // Fire escapes, modelled.
      [seen(272, 368), seen(336, 372), seen(402, 455), seen(398, 1120), seen(345, 1125), seen(332, 1150), seen(310, 1150), seen(310, 1105), seen(254, 1100), seen(268, 880), seen(272, 700)],
      [seen(470, 560), seen(522, 565), seen(568, 625), seen(568, 1180), seen(535, 1195), seen(525, 1165), seen(466, 1160), seen(466, 700)],
      // Washing.
      [seen(436, 970), seen(462, 972), seen(466, 1064), seen(437, 1062)],
      // The car.
      [seen(468, 1500), seen(470, 1365), seen(585, 1315), seen(610, 1215), seen(660, 1198), seen(755, 1200), seen(755, 1500)],
    ],
    levels: [22, 206],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;

/** A sash window; wide ones are a pair. `s` is how far the blind is down. */
const win = (x: Spot, y: Spot, s: number) => {
  const hole = block(x, y);
  openings.push(hole);
  reveal(hole, [-0.22, 0], {});
  const greys = { glass: 55, wood: 85, blind: 185, shade: s };
  if (x[1] - x[0] > 0.9) {
    const mid = (x[0] + x[1]) / 2;
    sash([x[0], mid - 0.06], y, -0.22, greys);
    sash([mid + 0.06, x[1]], y, -0.22, { ...greys, shade: s * 0.8 });
    box([mid - 0.06, mid + 0.06], y, [-0.22, -0.12], {});
  } else sash(x, y, -0.22, greys);
  box([x[0] - 0.08, x[1] + 0.08], [y[0] - 0.13, y[0]], [0, 0.13], {});
  // Carved lintel.
  box([x[0] - 0.1, x[1] + 0.1], [y[1] + 0.04, y[1] + 0.34], [0, 0.07], {});
  const m = (x[0] + x[1]) / 2;
  box([m - 0.13, m + 0.13], [y[1] + 0.34, y[1] + 0.6], [0, 0.09], {});
};

type Row = [number, number, number][];
const floor = (y: Spot, row: Row) => row.forEach(([a, b, s]) => win([a, b], y, s));

floor([16.75, 18.8], [[0.5, 1.2, 0.65], [2.15, 2.85, 0.6], [3.55, 4.2, 0.6], [5, 5.65, 0.55], [6.25, 6.95, 0.55], [7.55, 8.2, 0.65], [9.15, 9.85, 0.6], [10.5, 11.2, 0.6], [12, 13.3, 0.45], [14.2, 15.55, 0.4], [16.45, 17.75, 0.65], [19.25, 19.9, 0.2]]);
floor([13.3, 15.4], [[0.55, 1.2, 0.65], [2.2, 2.9, 0.65], [3.55, 4.25, 0.5], [5, 5.65, 0.4], [6.25, 6.9, 0.3], [7.55, 8.2, 0.65], [9.1, 9.8, 0.55], [10.45, 11.15, 0.6], [11.9, 13.15, 0.6], [14.05, 15.4, 0.45], [16.3, 17.6, 0.65], [19.05, 19.75, 0.1]]);
floor([10.1, 12.2], [[0.6, 1.3, 0.7], [2.25, 2.95, 0.65], [3.6, 4.25, 0.5], [5, 5.65, 0.35], [6.25, 6.9, 0.3], [7.5, 8.15, 0.55], [9, 9.7, 0.55], [10.35, 11.05, 0.6], [11.8, 13.05, 0.6], [13.95, 15.2, 0.5], [16.2, 17.45, 0.65], [18.95, 19.65, 0.1]]);
floor([7.1, 9], [[0.65, 1.3, 0.15], [2.3, 2.95, 0.35], [3.6, 4.25, 0.5], [5, 5.65, 0.3], [6.15, 6.85, 0.4], [7.4, 8.05, 0.2], [9, 9.65, 0.3], [10.3, 10.95, 0.3], [11.65, 12.9, 0.5], [13.75, 15.05, 0.5], [16, 17.2, 0.6], [18.8, 19.45, 0.2]]);
floor([4.1, 5.95], [[0.7, 1.35, 0.55], [2.3, 2.9, 0.5], [3.55, 4.2, 0.6], [5, 5.6, 0.3], [6.15, 6.8, 0.3], [7.35, 8, 0.2], [8.95, 9.55, 0.3], [10.2, 10.8, 0.55], [11.55, 12.8, 0.6], [13.65, 14.95, 0.55], [15.95, 17.1, 0.6], [18.7, 19.35, 0.2]]);

// Ground floor: arched windows.
const ground: Row = [[0.7, 1.35, 0.1], [2.3, 2.9, 0.15], [4.95, 5.55, 0.5], [6.1, 6.7, 0.6], [7.35, 7.95, 0.55], [9.1, 9.7, 0.5], [10.55, 11.15, 0.4], [12, 12.65, 0.4], [15.35, 15.95, 0.2], [16.8, 17.4, 0.2], [18.5, 19.1, 0.2]];
for (const [a, b, s] of ground) {
  const hole = arched(a, b, 1.1, 2.6, 2.95);
  openings.push(hole);
  reveal(hole, [-0.22, 0], {});
  face(hole, -0.25, { hidden: true, tint: 50 });
  sash([a, b], [1.1, 2.8], -0.22, { glass: 55, wood: 85, blind: 165, shade: s });
  box([a - 0.08, b + 0.08], [0.95, 1.1], [0, 0.1], {});
  const m = (a + b) / 2;
  box([m - 0.1, m + 0.1], [2.95, 3.35], [0, 0.09], {});
}

// The two entrances.
for (const x of [[3.5, 4.6], [13.55, 14.75]] as Spot[]) {
  const way = block(x, [0.95, 3.15]);
  openings.push(way);
  reveal(way, [-0.4, 0], {});
  face(way, -0.4, {});
  box([x[0] - 0.4, x[0]], [0.95, 3.3], [0, 0.18], {});
  box([x[1], x[1] + 0.4], [0.95, 3.3], [0, 0.18], {});
  box([x[0] - 0.45, x[1] + 0.45], [3.3, 3.6], [0, 0.35], {});
  for (const n of [0, 1, 2, 3, 4])
    box(x, [0, 0.95 - 0.19 * n], [0, 0.4 + 0.27 * n], { hidden: true, tint: 115 });
  for (const e of [x[0] - 0.2, x[1]]) box([e, e + 0.2], [0, 0.95], [0, 1.6], { hidden: true, tint: 135 });
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// Courses.
for (const [y, t, o] of [[0.8, 0.14, 0.1], [3.72, 0.22, 0.22], [6.85, 0.14, 0.12], [16.4, 0.18, 0.16], [19.45, 0.18, 0.14]])
  box([0, W], [y, y + t], [0, o], {});
// Rustication of the ground floor, between the openings.
for (const y of [1.35, 1.85, 2.35])
  for (const [a, b] of [[0, 0.62], [1.43, 2.22], [5.63, 6.02], [6.78, 7.27], [8.03, 9.02], [9.78, 10.47], [11.23, 11.92], [16.03, 16.72], [17.48, 18.42], [19.18, W]])
    box([a, b], [y, y + 0.4], [0, 0.04], {});

// Bracketed cornice.
run([[0, 19.75], [0.12, 19.8], [0.14, 20.25], [0.65, 20.5], [0.75, 20.85], [0, 20.95]], [-0.05, W + 0.05], {});
for (let n = 0; n <= 32; n++) {
  const x = 0.05 + (n * (W - 0.3)) / 32;
  run([[0, 19.8], [0.2, 19.85], [0.6, 20.4], [0.6, 20.5], [0, 20.5]], [x, x + 0.2], {});
}

// Fire escapes.
const iron = { hidden: true, tint: 45 };
const OUT = 1;
const floors = [3.95, 6.95, 9.95, 13.15, 16.6];
for (const [a, b, way] of [[3.4, 6.3, 1], [10.4, 14, -1]]) {
  floors.forEach((y, i) => {
    for (let z = 0.08; z < OUT; z += 0.14) box([a, b], [y - 0.04, y], [z, z + 0.05], iron);
    for (const x of [a, (a + b) / 2, b - 0.05]) box([x, x + 0.05], [y - 0.1, y - 0.04], [0, OUT], iron);
    for (const up of [0.5, 0.95]) {
      box([a, b], [y + up, y + up + 0.04], [OUT - 0.04, OUT], iron);
      for (const x of [a, b - 0.04]) box([x, x + 0.04], [y + up, y + up + 0.04], [0, OUT], iron);
    }
    const n = Math.round((b - a) / 0.16);
    for (let k = 0; k <= n; k++) {
      const x = a + (k * (b - a - 0.02)) / n;
      box([x, x + 0.02], [y, y + 0.95], [OUT - 0.03, OUT - 0.01], iron);
    }
    const up = floors[i + 1];
    if (up === undefined) return;
    const rise = up - y;
    // Stair, going up and to one side.
    const s = way > 0 ? a + 0.7 : b - 0.5;
    const e = way > 0 ? b - 0.5 : a + 0.7;
    for (let k = 1; k < 14; k++) {
      const x = s + ((e - s) * k) / 14;
      box([x - 0.12, x + 0.12], [y + (rise * k) / 14, y + (rise * k) / 14 + 0.04], [0.35, 0.95], iron);
    }
    const line: Spot[] = [[s - 0.06, y], [s + 0.06, y], [e + 0.06, up], [e - 0.06, up]];
    for (const z of [0.35, 0.93]) slab(line, [z, z + 0.03], iron);
  });
}
// Drop ladder.
for (const x of [4.3, 4.75]) box([x, x + 0.04], [2.6, 4.9], [1.02, 1.06], iron);
for (let y = 2.7; y < 4.9; y += 0.3) box([4.3, 4.79], [y, y + 0.03], [1.02, 1.06], iron);

// Fence before the yard.
for (const [a, b] of [[0, 3.1], [5, 13.1], [15.2, W]]) {
  for (const y of [0.25, 0.9]) box([a, b], [y, y + 0.04], [1.58, 1.62], iron);
  const count = Math.round((b - a) / 0.16);
  for (let n = 0; n <= count; n++) {
    const x = a + ((b - a) * n) / count;
    box([x - 0.012, x + 0.012], [0, 1], [1.59, 1.61], iron);
  }
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
