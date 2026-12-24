import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';
import type { Photo } from '../projector.ts';

const W = 6;
const TOP = 11.7;
const seen = (px: number, py: number): [number, number] => [212 + px / 2.027, 325 + py / 2.027];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01136_0056',
    start: [-21.7, 2.4, 18],
    pairs: [at(0, 0, 0, 272, 985), at(0, 11.7, 0, 275, 395), at(6, 11.7, 0, 440, 465), at(6, 0, 0, 440, 965)],
    masks: [
      [seen(430, 0), seen(583, 0), seen(583, 140), seen(480, 100), seen(420, 30)],
      [seen(135, 1095), seen(330, 1095), seen(500, 1240), seen(500, 1280), seen(240, 1280), seen(140, 1150)],
      [seen(35, 1150), seen(145, 1150), seen(145, 1340), seen(35, 1340)],
      [seen(225, 1265), seen(583, 1265), seen(583, 1480), seen(225, 1480)],
    ],
    levels: [7, 120],
  },
  {
    id: 'nynyma_rec0040_1_01136_0055',
    start: [-28, 2.6, 18.8],
    pairs: [at(0, 0, 0, 503.5, 943.9), at(0, 11.7, 0, 488, 443), at(6, 11.7, 0, 615.1, 487.3), at(6, 0, 0, 627.8, 927.5)],
    masks: [
      [[405, 825], [805, 825], [805, 1500], [190, 1500], [300, 1200], [405, 990]],
      [[500, 830], [720, 830], [720, 945], [500, 945]],
      [[760, 860], [1000, 860], [1000, 955], [760, 955]],
    ],
    levels: [11, 146],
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

oriel(8.0, 9.1, 10.35, 11.45, [0.55, 0.7, 0.6]);
win([1.2, 2.2], [6.1, 7.9], 0.45);
win([3.6, 4.7], [6.1, 7.9], 0.5);
trim([1.2, 2.2], [6.1, 7.9]);
trim([3.6, 4.7], [6.1, 7.9]);
slab(block([1.3, 4.6], [5.5, 5.95]), [0, 0.06], {}, [block([1.45, 2.75], [5.58, 5.87]), block([3.15, 4.45], [5.58, 5.87])]);
course(8.6, 0.1);
course(5.4, 0.22, 0.22);
parlour([0.45, 1.7], [[2.55, 3.7], [4.0, 5.1]], 2.4, 4.95, [0.5, 0.45]);
stoop(0.2, 2.2, 2.4, 3.1);
area([4.2, 5.15], [0.55, 1.75]);
course(2.25, 0.08);
cornice(TOP);
mansard(TOP);
dormer([1.4, 4.6], 11.9, 13.5, 14.8, 0, false);
for (const x of [1.85, 3.45]) sash([x, x + 0.7], [12.25, 13.3], 0.14, { glass: 70, wood: 90, blind: 165, shade: 0.7 });
box([2.65, 3.35], [14.5, 15.7], [-0.6, -0.1], { hidden: true, tint: 68 });
box([2.55, 3.45], [15.7, 15.95], [-0.7, 0], { hidden: true, tint: 58 });

face(block([0, W], [0, TOP]), 0, {}, [...openings]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
