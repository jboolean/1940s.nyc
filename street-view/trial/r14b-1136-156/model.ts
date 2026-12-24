import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 11.4;
const seen = (px: number, py: number): [number, number] => [300 + px / 2, 305 + py / 2];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0156',
    start: [-21.6, 2.9, 18.8],
    pairs: [at(0, 0, 0, 360, 975), at(0, 11.4, 0, 362, 375), at(6, 11.4, 0, 540, 437), at(6, 0, 0, 540, 955)],
    masks: [
      [seen(385, 0), seen(600, 0), seen(600, 60), seen(500, 100), seen(390, 105)],
      [seen(120, 1080), seen(300, 1080), seen(400, 1250), seen(100, 1250)],
      [seen(0, 1250), seen(600, 1240), seen(600, 1500), seen(0, 1500)],
      [seen(325, 1045), seen(450, 1045), seen(450, 1255), seen(325, 1255)],
      [seen(490, 1160), seen(600, 1160), seen(600, 1260), seen(490, 1260)],
      [seen(170, 645), seen(500, 700), seen(500, 790), seen(170, 770)],
    ],
    levels: [3, 128],
  },
];

const h = maker();
const { add, openings, box, slab, run, band, reveal, face, sash, sill } = h;
const iron = { hidden: true, tint: 45 };

const win = (x: Spot, y: Spot, shade: number, blind = 150, z = -0.2) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0], {});
  sash(x, y, z, { glass: 55, wood: 80, blind, shade });
};
const trim = (x: Spot, y: Spot) => {
  box([x[0] - 0.1, x[1] + 0.1], [y[1], y[1] + 0.17], [0, 0.12]);
  sill(x[0] - 0.1, x[1] + 0.1, y[0]);
};
const course = (y: number, out: number, t = 0.16) =>
  run([[0, y - t], [out * 0.6, y - t], [out, y], [0, y + 0.03]], [0, W]);

const parlour = (door: Spot, wins: Spot[], land: number, top: number, shades: number[]) => {
  const d = block(door, [land, top]);
  openings.push(d);
  reveal(d, [-0.35, 0], {});
  face(d, -0.35);
  box(door, [top - 0.75, top - 0.65], [-0.35, -0.27]);
  box([door[0] - 0.12, door[1] + 0.12], [top, top + 0.22], [0, 0.18]);
  for (const [i, x] of wins.entries()) {
    win(x, [land + 0.45, top - 0.65], shades[i]!);
    win(x, [top - 0.55, top], 0, 100);
    trim(x, [land + 0.45, top]);
  }
};

const stoop = (left: number, width: number, land: number, reach: number) => {
  const n = 12;
  const edge = 0.35;
  const going = (reach - edge) / n;
  const stone = { hidden: true, tint: 78 };
  box([left, left + width], [land - 0.16, land], [0, edge], stone);
  for (let i = 0; i < n; i += 1) {
    const y = land - ((i + 1) * land) / (n + 1);
    const z = edge + i * going;
    box([left + 0.25, left + width - 0.25], [0, y - 0.04], [z, z + going], { hidden: true, tint: 62 });
    box([left + 0.25, left + width - 0.25], [y - 0.04, y], [z, z + going + 0.04], { hidden: true, tint: 105 });
  }
  for (const x of [left, left + width - 0.25]) {
    run([[0, 0], [reach, 0], [reach, 0.35], [edge, land + 0.15], [0, land + 0.15]], [x, x + 0.25], stone);
    run([[edge, land + 0.15], [reach, 0.35], [reach, 0.45], [edge, land + 0.25]], [x - 0.03, x + 0.28], { hidden: true, tint: 120 });
    box([x - 0.05, x + 0.3], [0, 1], [reach, reach + 0.3], stone);
    box([x - 0.09, x + 0.34], [1, 1.14], [reach - 0.04, reach + 0.34], stone);
    const m = x + 0.1;
    run([[edge, land + 0.95], [reach, 1.2], [reach, 1.26], [edge, land + 1.01]], [m, m + 0.05], iron);
    for (let i = 0; i <= 6; i += 1) {
      const z = edge + ((reach - edge) * i) / 6;
      const y = land + 0.2 - ((land - 0.2) * i) / 6;
      box([m, m + 0.04], [y, y + 0.8], [z - 0.02, z + 0.02], iron);
    }
  }
};

const area = (x: Spot, y: Spot) => {
  win(x, y, 0, 100, -0.25);
  for (let i = 1; i < 6; i += 1) {
    const b = x[0] + ((x[1] - x[0]) * i) / 6;
    box([b - 0.012, b + 0.012], y, [-0.04, -0.015], iron);
  }
};

const cornice = (top: number) => {
  run([[0, top - 0.6], [0.08, top - 0.55], [0.1, top - 0.15], [0.45, top - 0.05], [0.55, top + 0.2], [0, top + 0.28]], [0, W]);
  for (let i = 0; i < 9; i += 1) {
    const x = 0.08 + i * 0.71;
    run([[0.08, top - 0.55], [0.18, top - 0.5], [0.42, top - 0.08], [0.08, top - 0.08]], [x, x + 0.14]);
  }
};
const mansard = (top: number) =>
  run([[0, top + 0.2], [-0.7, top + 1.9], [-0.85, top + 2], [-1.1, top + 2], [-1.1, top]], [0, W], { tint: 105 });

/** A gabled dormer with a window, its sides running back into the roof. */
const dormer = (x: Spot, base: number, eave: number, peak: number, shade: number, arch = true) => {
  const m = (x[0] + x[1]) / 2;
  const a = x[0] + 0.3;
  const b = x[1] - 0.3;
  const hole = arch ? arched(a, b, base + 0.35, eave - 0.45, eave - 0.1) : block([a, b], [base + 0.35, eave - 0.15]);
  slab([[x[0], base], [x[1], base], [x[1], eave], [x[0], eave]], [-0.9, 0.12], {}, [hole]);
  sash([a, b], [base + 0.35, eave - 0.1], -0.1, { glass: 70, wood: 90, blind: 160, shade });
  slab([[x[0] - 0.12, eave], [x[1] + 0.12, eave], [m, peak]], [-0.9, 0.25], { hidden: true, tint: 75 });
  box([x[0] - 0.15, x[1] + 0.15], [eave - 0.08, eave + 0.08], [-0.9, 0.3], { hidden: true, tint: 62 });
};

/** A solid of the given plan (x, z), from y0 to y1. */
const prism = (plan: Spot[], y0: number, y1: number) => {
  const g = new ExtrudeGeometry(new Shape(plan.map(([x, z]) => new Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  add(g, {});
};
const bay = (x0: number, x1: number, x2: number, x3: number, z: number): Spot[] => [[x0, 0], [x1, z], [x2, z], [x3, 0]];

const oriel = (foot: number, sillY: number, head: number, top: number, shades: number[]) => {
  const [x0, x1, x2, x3, z] = [1.05, 1.4, 4.5, 4.85, 0.7];
  const step = (sillY - 0.15 - foot) / 4;
  for (const [i, k] of [0.25, 0.55, 0.8, 1].entries()) {
    const d = 0.5 * (1 - k);
    prism(bay(x0 + d, x1 + d, x2 - d, x3 - d, z * k), foot + i * step, foot + (i + 1) * step);
  }
  prism(bay(x0 - 0.12, x1 - 0.1, x2 + 0.1, x3 + 0.12, z + 0.14), sillY - 0.15, sillY);
  const lights: Spot[] = [[1.65, 2.25], [2.5, 3.4], [3.65, 4.25]];
  const holes = lights.map((x) => block(x, [sillY + 0.1, head]));
  face(block([x1, x2], [sillY, head + 0.35]), z, {}, holes);
  for (const [i, x] of lights.entries()) {
    reveal(holes[i]!, [z - 0.14, z], {});
    sash(x, [sillY + 0.1, head], z - 0.14, { glass: 60, wood: 85, blind: 155, shade: shades[i]! });
  }
  for (const [a, b, turn] of [[x0, x1, -1], [x2, x3, 1]] as const) {
    const g = new PlaneGeometry(Math.hypot(b - a, z), head + 0.35 - sillY);
    g.rotateY(turn * Math.atan2(z, b - a));
    g.translate((a + b) / 2, (sillY + head + 0.35) / 2, z / 2);
    add(g, {});
  }
  for (const x of [x1, 2.3, 3.45, x2 - 0.1]) box([x, x + 0.1], [sillY, head + 0.1], [z, z + 0.07]);
  prism(bay(x0 - 0.05, x1, x2, x3 + 0.05, z + 0.05), head + 0.35, top - 0.3);
  prism(bay(x0 - 0.2, x1 - 0.15, x2 + 0.15, x3 + 0.2, z + 0.28), top - 0.3, top);
};

const arch = (spring: number, top: number, foot: number, shades: number[]) => {
  const o = arched(1.25, 4.6, foot, spring, top);
  openings.push(o);
  reveal(o, [-0.45, 0], {});
  const lights = ([[1.55, 2.75], [3.1, 4.3]] as Spot[]).map((x) => ({ x, hole: arched(x[0], x[1], foot + 0.1, spring - 0.15, spring + 0.45) }));
  face(o, -0.45, {}, lights.map((l) => l.hole));
  for (const [i, { x, hole }] of lights.entries()) {
    reveal(hole, [-0.6, -0.45], {});
    face(hole, -0.6, { hidden: true, tint: 120 });
    sash(x, [foot + 0.1, spring - 0.1], -0.58, { glass: 65, wood: 80, blind: 140, shade: shades[i]! });
  }
  band([0.85, 5.0], spring, top + 0.45, 0.4, [0, 0.12]);
  for (const x of [0.65, 4.6]) box([x, x + 0.6], [spring - 0.25, spring], [0, 0.18]);
  box([2.7, 3.15], [top, top + 0.55], [0, 0.22]);
  sill(1.15, 4.7, foot);
  for (const x of [1.45, 3.05]) slab(block([x, x + 1.35], [foot - 0.6, foot - 0.15]), [0, 0.05], {}, [block([x + 0.08, x + 1.27], [foot - 0.52, foot - 0.23])]);
};

oriel(8.0, 8.95, 10.05, 11.25, [0.4, 0.55, 0.65]);
win([1.1, 2.0], [6.15, 7.7], 0.9, 185);
win([3.55, 4.5], [6.15, 7.7], 0.35, 120);
trim([1.1, 2.0], [6.15, 7.7]);
trim([3.55, 4.5], [6.15, 7.7]);
box([0.9, 4.75], [5.98, 6.1], [0, 0.85], iron);
for (const y of [6.3, 7.0]) {
  box([0.9, 4.75], [y, y + 0.05], [0.8, 0.85], iron);
  for (const x of [0.9, 4.71]) box([x, x + 0.04], [y, y + 0.05], [0, 0.85], iron);
}
for (let i = 0; i <= 24; i += 1) box([0.9 + i * 0.159, 0.925 + i * 0.159], [6.1, 7.0], [0.81, 0.835], iron);
for (const x of [1.0, 2.8, 4.6]) run([[0, 5.45], [0.08, 5.45], [0.8, 5.98], [0, 5.98]], [x, x + 0.07], iron);
course(8.45, 0.1);
course(5.05, 0.22, 0.22);
parlour([0.4, 1.65], [[2.55, 3.7], [4.05, 5.2]], 2.3, 4.65, [0.55, 0.5]);
stoop(0.2, 2.2, 2.3, 3);
area([4.2, 5.2], [0.4, 1.6]);
course(2.15, 0.08);
cornice(TOP);
mansard(TOP);
dormer([1.3, 4.7], 11.6, 13.4, 14.0, 0, false);
for (const x of [1.75, 3.45]) sash([x, x + 0.8], [12.0, 13.15], 0.14, { glass: 70, wood: 90, blind: 165, shade: 0.6 });

face(block([0, W], [0, TOP]), 0, {}, [...openings]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
