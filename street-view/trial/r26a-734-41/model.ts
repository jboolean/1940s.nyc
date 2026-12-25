/** 410: brownstone-trimmed tenement with a sunburst pediment and a stoop. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

/** A point of the straightened front, in ruler metres, on the photo. */
const on = (x: number, y: number): [number, number] => {
  const s = x / 7.6;
  const t = y / 17.9;
  const low = [266 + (752 - 266) * s, 1288 + 4 * s];
  const high = [294 + (732 - 294) * s, 202 - 87 * s];
  return [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t];
};
const poly = (p: number[][]) => p.map(([x, y]) => on(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
const DECKS = [5.35, 8.65, 11.85, 14.9];
const SEEN = [5.5, 8.95, 12.2, 15.35];

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00734_0041',
    start: [13.8, 1.9, 25.8],
    pairs: [at(0, 0, 0, 266, 1288), at(0, 17.9, 0, 294, 202), at(7.6, 17.9, 0, 732, 115), at(7.6, 0, 0, 752, 1292)],
    masks: [
      // The fire escape.
      ...SEEN.map((y) => rect(1.45, 5.55, y - 0.45, y + 1.05)),
      ...[1, 2, 3].map((i) => poly([[2.2, SEEN[i - 1]], [2.9, SEEN[i - 1]], [4.85, SEEN[i]], [4.25, SEEN[i]]])),
      rect(3.4, 4.3, 2.9, 5.1),
      // The horse, the boy, the pipe frames, the stoop, the fence and the board.
      rect(-1, 2.5, -0.5, 2.15),
      rect(2.4, 7.6, -0.5, 1.9),
      rect(2.9, 6.3, 1.85, 2.3),
    ],
    levels: [1, 199],
  },
];

const h = maker();
const { openings, box, run, reveal, face, sash } = h;
const W = 7.6;
const TOP = 17.9;
const stone = { hidden: true, tint: 95 };

/** A framed window: its glass set back, the hood over it and the sill. */
const frame = (x: Spot, y: Spot) => {
  box([x[0] - 0.26, x[1] + 0.26], [y[1] + 0.2, y[1] + 0.36], [0, 0.15]);
  box([x[0] - 0.22, x[1] + 0.22], [y[0] - 0.16, y[0]], [0, 0.12]);
};
const OUTER: [Spot, Spot][] = [
  [[0.7, 1.85], [2.0, 4.2]], [[5.75, 6.9], [1.95, 4.25]],
  [[0.42, 1.22], [5.65, 7.4]], [[6.4, 7.2], [5.65, 7.55]],
  [[0.52, 1.35], [8.85, 10.6]], [[6.33, 7.17], [8.95, 10.85]],
  [[0.6, 1.4], [11.95, 13.65]], [[6.3, 7.12], [12.1, 13.85]],
  [[0.67, 1.45], [14.9, 16.6]], [[6.27, 7.1], [15.1, 16.8]],
];
for (const [x, y] of OUTER) {
  const hole = block(x, y);
  openings.push(hole);
  reveal(hole, [-0.18, 0]);
  face(hole, -0.18);
  frame(x, y);
}
// Behind the fire escape, drawn: [foot, top, shade, blind].
const INNER = [[5.65, 7.4, 0.9, 120], [8.85, 10.65, 0.3, 185], [12.0, 13.7, 0.4, 175], [15.0, 16.7, 0.35, 180]];
for (const [f, [foot, top, shade, blind]] of INNER.entries())
  for (const [c, x] of ([[2.48, 3.3], [4.28, 5.1]] as Spot[]).entries()) {
    const hole = block(x, [foot, top]);
    openings.push(hole);
    reveal(hole, [-0.18, 0], stone);
    sash(x, [foot, top], -0.18, { shade: shade - c * 0.1, blind: blind - c * 15, glass: 55 + f * 20, wood: 80 });
    box([x[0] - 0.26, x[1] + 0.26], [top + 0.2, top + 0.36], [0, 0.15], stone);
    box([x[0] - 0.22, x[1] + 0.22], [foot - 0.16, foot], [0, 0.12], stone);
    for (const e of [x[0] - 0.17, x[1] + 0.03]) box([e, e + 0.14], [foot, top + 0.2], [0, 0.06], stone);
  }

// The doorway with its pilasters, brackets and hood.
const way = block([3.15, 4.4], [1.15, 4.25]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7);
for (const x of [2.7, 4.5]) {
  box([x, x + 0.35], [1.15, 4.3], [0, 0.18]);
  run([[0, 3.9], [0.25, 4.1], [0.38, 4.55], [0, 4.55]], [x + 0.02, x + 0.33]);
}
box([2.6, 4.95], [4.55, 4.8], [0, 0.4]);

face(block([0, W], [0, TOP]), 0, {}, openings);
box([0, W], [1.75, 1.95], [0, 0.1]);

// The cornice: two wings, and the raised middle with its sunburst.
box([0, W], [17.55, 17.7], [0, 0.12]);
for (const [a, b] of [[0, 1.85], [5.65, W]] as Spot[]) {
  face(block([a, b], [TOP, 18.3]), 0.05);
  box([a, b], [18.0, 18.2], [0, 0.18]);
  run([[0, 18.2], [0.45, 18.22], [0.58, 18.45], [0.58, 18.55], [0, 18.6]], [a, b]);
  for (const x of [a + 0.15, (a + b) / 2, b - 0.15])
    run([[0, 17.7], [0.15, 17.78], [0.42, 18.05], [0.45, 18.22], [0, 18.22]], [x - 0.1, x + 0.1]);
}
h.slab([[1.85, TOP], [5.65, TOP], [5.65, 18.95], [1.85, 18.95]], [0, 0.2]);
h.band([2.15, 5.35], 18.1, 18.9, 0.14, [0.2, 0.3]);
run([[0, 18.9], [0.45, 18.92], [0.58, 19.15], [0.58, 19.28], [0, 19.34]], [1.75, 5.75]);
for (const x of [1.95, 5.55]) {
  run([[0, 17.75], [0.3, 17.9], [0.3, 18.6], [0.48, 18.92], [0, 18.92]], [x - 0.13, x + 0.13]);
  box([x - 0.16, x + 0.16], [19.3, 19.5], [0, 0.4]);
}
box([3.5, 3.95], [19.3, 19.55], [0, 0.3]);

// The iron fire escape.
const iron = { hidden: true, tint: 45 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [1.9, 5.75];
const OUT = 0.9;
for (const [f, y] of DECKS.entries()) {
  for (let z = 0.1; z < OUT; z += 0.14) bar([f && z > 0.45 ? 3.5 : L, R], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.14, y - 0.06], [OUT - 0.05, OUT]);
  for (const up of [-0.03, 0.9]) {
    bar([L, R], [y + up, y + up + 0.035], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.04]) bar([x, x + 0.04], [y + up, y + up + 0.035], [0, OUT]);
  }
  for (let x = L; x < R; x += 0.2) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.022, OUT - 0.004]);
  for (const x of [L, R - 0.04]) {
    for (let z = 0.2; z < OUT; z += 0.23) bar([x, x + 0.018], [y, y + 0.92], [z, z + 0.018]);
    run([[0, y - 0.8], [0.05, y - 0.8], [OUT - 0.08, y - 0.1], [OUT - 0.2, y - 0.1]], [x, x + 0.04], iron);
  }
  if (!f) continue;
  const low = DECKS[f - 1];
  const [from, to] = [4.7, 2.6];
  for (const z of [0.5, 0.82])
    h.slab([[to, low], [to + 0.14, low], [from + 0.14, y], [from, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 13; i++) {
    const x = to + ((from - to) * i) / 13;
    const s = low + ((y - low) * i) / 13;
    bar([x - 0.02, x + 0.18], [s - 0.03, s], [0.5, 0.85]);
  }
}
for (const x of [3.55, 4.15]) bar([x, x + 0.03], [3.4, 6.3], [OUT + 0.02, OUT + 0.05]);
for (let y = 3.5; y < 6.3; y += 0.3) bar([3.55, 4.18], [y, y + 0.025], [OUT + 0.02, OUT + 0.045]);

// The stoop, its cheek walls and carved posts, and the area fence.
for (let i = 0; i < 6; i++)
  box([2.85, 4.7], [0, 1.15 - i * 0.19], [i ? 0.3 + i * 0.28 : 0, 0.58 + i * 0.28], { hidden: true, tint: 105 });
for (const x of [2.6, 4.7]) {
  run([[0, 0], [1.9, 0], [1.9, 0.45], [0.4, 1.45], [0, 1.45]], [x, x + 0.25], stone);
  box([x - 0.05, x + 0.3], [0, 0.55], [1.75, 2.15], stone);
  run([[1.8, 0.55], [2.1, 0.55], [2.05, 0.9], [1.95, 1.05], [1.8, 0.85]], [x + 0.02, x + 0.23], stone);
}
for (const [a, b] of [[0, 2.55], [5.05, W]] as Spot[]) {
  for (const y of [0.2, 0.95]) bar([a, b], [y, y + 0.05], [1.8, 1.85]);
  for (let x = a; x < b; x += 0.14) bar([x, x + 0.025], [0, 1.1], [1.81, 1.84]);
}
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
