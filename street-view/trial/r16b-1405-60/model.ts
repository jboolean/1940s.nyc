/** Plain dark brick house: street door, arched entry, tripartite second-floor window, stone bands. */
import type { Kit, Photo } from '../page.ts';
import { arched, block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 6.7;
const TOP = 18;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01405_0060',
    start: [-19.4, 1.2, 18.2],
    pairs: [
      at(0, 0, 0, 348, 1094),
      at(0, 18, 0, 347, 141),
      at(6.7, 18, 0, 566, 281),
      at(6.7, 0, 0, 555, 1085),
    ],
    masks: [],
    levels: [9, 186],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sill, sash } = h;

// A sash window with its small panes.
const win = (x0: number, x1: number, y0: number, y1: number, cols: number, glass: number, blind: number) => {
  const o = block([x0, x1], [y0, y1]);
  openings.push(o);
  reveal(o, [-0.2, 0], { tint: 45 });
  sash([x0, x1], [y0, y1], -0.2, { glass, wood: 40, blind, shade: 0.3 });
  for (let i = 1; i < cols; i += 1) {
    const x = x0 + ((x1 - x0) * i) / cols;
    box([x - 0.012, x + 0.012], [y0 + 0.06, y1 - 0.06], [-0.19, -0.165], { tint: 55 });
  }
  for (const f of [0.25, 0.75])
    box([x0 + 0.06, x1 - 0.06], [y0 + (y1 - y0) * f - 0.012, y0 + (y1 - y0) * f + 0.012], [-0.19, -0.165], { tint: 55 });
};

const iron = { hidden: true, tint: 30 };
const rail = (x0: number, x1: number, y: number, high: number) => {
  box([x0, x1], [y, y + 0.03], [0.02, 0.28], iron);
  box([x0, x1], [y + high, y + high + 0.04], [0.24, 0.28], iron);
  for (let x = x0; x <= x1; x += 0.11) box([x - 0.01, x + 0.01], [y, y + high], [0.25, 0.27], iron);
};

[[0.72, 1.71], [2.74, 3.73], [4.77, 5.77]].forEach(([x0, x1], i) => {
  win(x0, x1, 13.98, 15.75, 3, 150, [190, 180, 185][i]);
  win(x0, x1, 10.65, 12.42, 3, 140, [180, 170, 190][i]);
  win(x0, x1, 7.55, 9.05, 3, 115, [150, 140, 155][i]);
  rail(x0 - 0.12, x1 + 0.14, 13.9, 0.55);
  rail(x0 - 0.12, x1 + 0.14, 10.65, 0.65);
  sill(x0 - 0.1, x1 + 0.1, 10.65);
  sill(x0 - 0.1, x1 + 0.1, 7.55);
  // Stone keys over the fifth and fourth floors.
  const c = (x0 + x1) / 2;
  box([c - 0.1, c + 0.1], [16.4, 16.7], [0, 0.04], { tint: 135 });
  box([x0 - 0.1, x1 + 0.1], [12.45, 12.65], [0, 0.05], { tint: 135 });
  box([c - 0.14, c + 0.14], [12.65, 12.75], [0, 0.05], { tint: 135 });
});

// Tripartite second floor.
for (const [x0, x1] of [[1.02, 2.2], [2.46, 3.74], [4.0, 5.25]]) win(x0, x1, 3.4, 5.75, 4, 160, 185);
box([0.95, 5.55], [5.75, 6.08], [0, 0.07], { tint: 130 });
rail(0.98, 5.5, 3.36, 0.55);
for (const x of [2.65, 4.15]) box([x - 0.05, x + 0.05], [2.85, 3.15], [0, 0.22], iron);

// Stone bands and coping.
box([0, W], [3.12, 3.32], [0, 0.1], { tint: 130 });
box([0, W], [13.15, 13.65], [0, 0.07], { tint: 130 });
run([[0, 13.65], [0.18, 13.7], [0.2, 13.82], [0, 13.86]], [0, W], { tint: 120 });
box([0, W], [16.92, 17.12], [0, 0.05], { tint: 130 });
box([0, W], [17.9, 18.0], [0, 0.08], { tint: 110 });

// Roof railing.
box([0, W], [18.55, 18.59], [-0.35, -0.31], iron);
for (let x = 0.05; x < W; x += 0.45) box([x - 0.015, x + 0.015], [18, 18.57], [-0.345, -0.315], iron);

// Ground floor: door, two barred windows, arched entry.
const door = block([0.3, 1.25], [0.08, 2.25]);
openings.push(door);
reveal(door, [-0.25, 0], { tint: 40 });
face(door, -0.25, {});
for (const [x0, x1] of [[1.95, 2.95], [3.34, 4.36]]) {
  win(x0, x1, 0.62, 2.25, 3, 100, 140);
  for (let x = x0 + 0.1; x < x1; x += 0.16) box([x - 0.01, x + 0.01], [0.62, 2.25], [-0.04, -0.02], iron);
}
box([1.8, 4.52], [0.45, 0.62], [0, 0.1], { tint: 135 });
const entry = arched(4.8, 6.1, 0.08, 2.6, 2.8);
openings.push(entry);
reveal(entry, [-0.35, 0], { tint: 35 });
face(entry, -0.35, {});

body(h, W, TOP);
face(block([0, W], [0, TOP]), 0, {}, openings);

export const build = (kit: Kit) => house(kit, h, photos);
