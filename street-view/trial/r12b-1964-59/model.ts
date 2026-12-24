/** 444: a five-floor light brick tenement like 442, four bays, keystoned square windows, banded stone base. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, arched, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

/* ---- this house ---- */
const seen = (px: number, py: number): [number, number] => [0 + px / 1.2225, 13 + py / 1.2225];
const ID = 'nynyma_rec0040_1_01964_0059';
const START: [number, number, number] = [-11.1, 2.2, 19.7];
const PAIRS = [at(0, 0, 0, -5, 1160), at(0, 17.6, 0, 1, 83), at(7.6, 17.6, 0, 359, 265), at(7.6, 0, 0, 353, 1122)];
const LEVELS: [number, number] = [0, 224];
const MASKS = [
  '135,262 372,355 367,402 320,427 133,337', '122,460 370,540 367,597 315,612 120,532',
  '108,678 370,745 367,802 320,817 108,747', '95,905 370,955 367,997 320,1017 96,982',
  '200,335 242,335 332,540 293,552', '185,535 227,535 312,725 273,732', '185,750 227,750 292,950 248,957',
  '190,750 247,750 247,1090 190,1090', '155,1188 217,1183 217,1292 158,1292', '400,1315 492,1308 492,1374 400,1377',
  '-20,-20 120,-20 132,8 545,278 560,-20', '-20,-20 12,-20 12,1520 -20,1520',
  // The stoop's iron rails.
  '162,1195 245,1220 245,1290 162,1280', '300,1195 385,1225 385,1285 300,1280',
];
/** Floors 2 to 5, each window: centre, foot, head. */
const FLOORS: number[][][] = [
  [[0.52, 5.6, 7.5], [2.44, 5.5, 7.45], [4.47, 5.4, 7.3], [6.37, 5.3, 7.15]],
  [[0.61, 8.8, 10.6], [2.57, 8.65, 10.5], [4.53, 8.5, 10.4], [6.47, 8.4, 10.25]],
  [[0.81, 11.9, 13.8], [2.76, 11.8, 13.7], [4.7, 11.65, 13.6], [6.6, 11.6, 13.45]],
  [[1.0, 15.15, 16.85], [2.92, 15.0, 16.75], [4.82, 14.85, 16.6], [6.72, 14.7, 16.45]],
];
const ARCHED: boolean = false;
const PED: string = 'round';
/** Blinds of the windows behind the fire escape, bays 2 and 3: two greys, shade. */
const BLINDS: number[][][] = [
  [[165, 155, 0.9], [190, 180, 0.5]],
  [[200, 190, 0.6], [180, 170, 0.4]],
  [[220, 215, 0.6], [225, 220, 0.6]],
  [[215, 205, 0.5], [225, 215, 0.6]],
];
const COURSES = [15.05, 14.55, 5.3, 4.95];
const QUOINS: boolean = true;
/** Ground floor windows: centre, half width, foot, head. */
const GROUND = [[0.58, 0.58, 2.1, 4.1], [6.0, 0.65, 1.85, 3.85]];
/** Door: left, right, head, sill. */
const DOOR = [2.5, 3.98, 4.0, 1.3];
const TOP = 17.6;
const CORNICE = [17.85, 17.4];
const BRACKETS = [0.2, 7.4];
/** Fire escape: left, right, x of the stair's foot and head. */
const ESCAPE = [1.65, 5.55, 4.4, 2.55];
const DECKS = [5.1, 8.35, 11.55, 14.75];
const LADDER = [2.9, 3.8];
const STONE = 110;
const STAIR = [2.5, 4.4];
const SLOPED: boolean = false;
/* ---- the build ---- */

const m = (s: string) => s.split(' ').map((p) => { const [a, b] = p.split(',').map(Number); return seen(a, b); });
export const photos: Photo[] = [
  { id: ID, start: START, pairs: PAIRS, masks: MASKS.map(m), levels: LEVELS },
];

const W = 7.6;
const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sash } = h;
/** A course or board whose ends stand at different heights. */
const tilt = (l: number, r: number, t: number, out: number) =>
  slab([[0, l], [W, r], [W, r + t], [0, l + t]], [0, out]);

const HALF = 0.49;
for (const [f, floor] of FLOORS.entries()) {
  for (const [i, [x, foot, top]] of floor.entries()) {
    const round = ARCHED && f === 3;
    const spring = round ? top - HALF : top;
    const middle = i === 1 || i === 2;
    if (middle) {
      const way = round ? arched(x - HALF, x + HALF, foot, spring, top) : block([x - HALF, x + HALF], [foot, top]);
      openings.push(way);
      reveal(way, [-0.22, 0]);
      const [a, b, shade] = BLINDS[f][i - 1];
      sash([x - HALF, x + HALF], [foot, top], -0.22, { glass: b - 70, wood: 70, blind: a, shade });
    } else {
      window(x, HALF, 0.07, [foot, spring, top], -0.22, 100);
      const mid = (foot + top) / 2;
      box([x - 0.43, x + 0.43], [mid - 0.035, mid + 0.035], [-0.22, -0.17]);
    }
    box([x - 0.6, x + 0.6], [foot - 0.14, foot], [0, 0.13]);
    if (round) {
      band([x - HALF - 0.04, x + HALF + 0.04], spring, top + 0.04, 0.2, [0, 0.1]);
      slab([[x - 0.1, top + 0.15], [x + 0.1, top + 0.15], [x + 0.15, top + 0.5], [x - 0.15, top + 0.5]], [0, 0.18]);
    } else if (f === 0) {
      for (const s of [-1, 1]) box([x + s * 0.57 - 0.08, x + s * 0.57 + 0.08], [foot, top + 0.15], [0, 0.07]);
      box([x - 0.68, x + 0.68], [top + 0.15, top + 0.33], [0, 0.15]);
      if (middle && PED === 'point')
        slab([[x - 0.68, top + 0.33], [x + 0.68, top + 0.33], [x, top + 0.75]], [0, 0.12]);
      if (middle && PED === 'round')
        slab([[x - 0.66, top + 0.33], [x + 0.66, top + 0.33], [x + 0.45, top + 0.57], [x + 0.2, top + 0.7], [x - 0.2, top + 0.7], [x - 0.45, top + 0.57]], [0, 0.12]);
    } else if (ARCHED && middle) {
      box([x - 0.66, x + 0.66], [top + 0.3, top + 0.46], [0, 0.17]);
      box([x - 0.58, x + 0.58], [top, top + 0.3], [0, 0.07]);
      for (const s of [-1, 1]) box([x + s * 0.55 - 0.08, x + s * 0.55 + 0.08], [top - 0.15, top + 0.3], [0, 0.15]);
    } else {
      slab([[x - 0.56, top], [x + 0.56, top], [x + 0.66, top + 0.32], [x - 0.66, top + 0.32]], [0, 0.06]);
      slab([[x - 0.11, top + 0.04], [x + 0.11, top + 0.04], [x + 0.2, top + 0.46], [x - 0.2, top + 0.46]], [0, 0.17]);
    }
  }
}

// Courses.
const [UL, UR, BL, BR] = COURSES;
tilt(UL - 0.22, UR - 0.22, 0.22, 0.14);
tilt(BL - 0.26, BR - 0.26, 0.26, 0.18);
tilt(2.0, 1.8, 0.12, 0.1);
if (QUOINS)
  for (let y = BL + 0.4, i = 0; y < 16.8; y += 0.42, i++) {
    const w = i % 2 ? 0.28 : 0.42;
    box([0, w], [y, y + 0.36], [0, 0.05]);
    box([W - w, W], [y - 0.3, y + 0.06], [0, 0.05]);
  }

// Ground floor: two windows, the door with its columns and hood.
for (const [x, half, foot, top] of GROUND) {
  window(x, half, 0.08, [foot, top, top], -0.24, 100);
  const mid = (foot + top) / 2;
  box([x - half + 0.06, x + half - 0.06], [mid - 0.04, mid + 0.04], [-0.24, -0.18]);
  box([x - half - 0.08, x + half + 0.08], [foot - 0.14, foot], [0, 0.12]);
}
const [D0, D1, DT, LAND] = DOOR;
const way = block([D0, D1], [LAND, DT]);
openings.push(way);
reveal(way, [-0.55, 0]);
face(way, -0.55);
for (const x of [[D0 - 0.5, D0 - 0.08], [D1 + 0.12, D1 + 0.54]] as Spot[]) {
  box(x, [LAND, DT + 0.1], [0, 0.2]);
  box([x[0] - 0.05, x[1] + 0.05], [DT - 0.15, DT + 0.1], [0, 0.28]);
  box([x[0] - 0.05, x[1] + 0.05], [LAND, LAND + 0.28], [0, 0.28]);
  run([[0, DT + 0.1], [0.15, DT + 0.1], [0.55, DT + 0.85], [0, DT + 0.85]], [x[0] + 0.06, x[1] - 0.06]);
}
box([D0 - 0.5, D1 + 0.54], [DT + 0.1, DT + 0.55], [0, 0.14]);
box([D0 - 0.62, D1 + 0.66], [DT + 0.85, DT + 1.02], [0, 0.55]);
face(block([0, W], [0, TOP]), 0, {}, openings);

// The bracketed cornice, leaning as the photo does.
const [CL, CR] = CORNICE;
slab([[0, TOP - 0.3], [W, TOP - 0.3], [W, CR + 1.15], [0, CL + 1.15]], [-0.3, 0]);
tilt(CL, CR, 0.15, 0.16);
tilt(CL + 0.15, CR + 0.15, 0.95, 0.07);
tilt(CL + 0.82, CR + 0.82, 0.2, 0.34);
tilt(CL + 1.1, CR + 1.1, 0.2, 0.75);
tilt(CL + 1.3, CR + 1.3, 0.12, 0.85);
for (const x of BRACKETS) {
  const y = CL + ((CR - CL) * x) / W;
  run([[0.07, y + 0.15], [0.22, y + 0.2], [0.3, y + 0.65], [0.68, y + 0.92], [0.7, y + 1.12], [0.07, y + 1.12]], [x - 0.12, x + 0.12]);
}

// The fire escape over the middle bays.
const [LEFT, RIGHT, LOW, HIGH] = ESCAPE;
const OUT = 1.0;
const iron = { hidden: true, tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
for (const [f, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.08, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.08, y], [0, OUT]);
  for (let z = 0.08; z < OUT - 0.08; z += 0.13) bar([LEFT, RIGHT], [y - 0.03, y], [z, z + 0.04]);
  bar([LEFT - 0.1, RIGHT + 0.1], [y + 0.9, y + 0.935], [OUT + 0.02, OUT + 0.055]);
  for (const x of [LEFT - 0.1, RIGHT + 0.07]) bar([x, x + 0.03], [y + 0.9, y + 0.935], [0, OUT + 0.05]);
  // Bellied balusters.
  const z = OUT - 0.01;
  const belly: [number, number][] = [[z, y], [z + 0.14, y + 0.15], [z + 0.15, y + 0.32], [z + 0.02, y + 0.65], [z + 0.04, y + 0.9], [z + 0.015, y + 0.9], [z - 0.005, y + 0.65], [z + 0.125, y + 0.32], [z + 0.115, y + 0.16], [z - 0.025, y]];
  for (let x = LEFT; x < RIGHT; x += 0.17) run(belly, [x, x + 0.022], iron);
  for (const x of [LEFT, RIGHT - 0.02])
    for (let d = 0.15; d < OUT; d += 0.2) bar([x, x + 0.02], [y, y + 0.9], [d, d + 0.02]);
  for (const x of [LEFT + 0.05, RIGHT - 0.1])
    run([[0, y - 0.7], [0.05, y - 0.7], [OUT - 0.1, y - 0.08], [OUT - 0.2, y - 0.08], [0, y - 0.64]], [x, x + 0.04], iron);
  if (f === 0) continue;
  const low = DECKS[f - 1];
  for (const d of [0.4, 0.9]) {
    slab([[LOW, low], [LOW + 0.13, low], [HIGH + 0.13, y], [HIGH, y]], [d, d + 0.03], iron);
    slab([[LOW, low + 0.85], [LOW + 0.04, low + 0.85], [HIGH + 0.04, y + 0.85], [HIGH, y + 0.85]], [d, d + 0.02], iron);
  }
  for (let i = 1; i < 13; i++) {
    const x = LOW + ((HIGH - LOW) * i) / 13;
    const s = low + ((y - low) * i) / 13;
    bar([x - 0.03, x + 0.17], [s - 0.03, s], [0.4, 0.93]);
  }
}
// The drop ladder.
const [LX, LF] = LADDER;
for (const x of [LX, LX + 0.45]) bar([x, x + 0.035], [LF, DECKS[0] + 0.9], [OUT + 0.18, OUT + 0.21]);
for (let y = LF + 0.1; y < DECKS[0]; y += 0.3) bar([LX, LX + 0.45], [y, y + 0.025], [OUT + 0.18, OUT + 0.21]);

// Stoop: stone steps between cheek walls, iron rails and posts.
const stone = { hidden: true, tint: STONE };
const [S0, S1] = STAIR;
const STEPS = 7;
box([S0, S1], [0, LAND], [0, 0.45], stone);
for (let i = 1; i < STEPS; i++)
  box([S0, S1], [0, LAND - (i * LAND) / STEPS], [0.45 + (i - 1) * 0.25, 0.45 + i * 0.25], { hidden: true, tint: STONE - 35 + (i % 2) * 14 });
for (const x of [S0 - 0.2, S1 + 0.2]) {
  if (SLOPED) run([[0, 0], [1.95, 0], [1.95, 0.6], [1.65, 0.7], [0.5, LAND + 0.5], [0, LAND + 0.5]], [x - 0.18, x + 0.18], stone);
  else {
    box([x - 0.2, x + 0.2], [0, LAND], [0, 0.6], stone);
    box([x - 0.22, x + 0.22], [0, 1.05], [1.55, 1.98], stone);
    box([x - 0.25, x + 0.25], [1.05, 1.15], [1.52, 2.01], stone);
    for (let z = 0.08; z < 1.65; z += 0.15) {
      const base = z < 0.6 ? LAND : Math.max(0.3, LAND - ((z - 0.45) / 0.25) * (LAND / STEPS));
      bar([x - 0.012, x + 0.012], [base, base + 0.8], [z, z + 0.024]);
    }
    run([[0, LAND + 0.72], [0.6, LAND + 0.72], [1.65, 1.6], [1.65, 1.66], [0.6, LAND + 0.78], [0, LAND + 0.78]], [x - 0.025, x + 0.025], iron);
  }
}
// Areaway railings.
for (const [a, b] of [[0, S0 - 0.45], [S1 + 0.45, W]]) {
  bar([a, b], [0.12, 0.17], [1.7, 1.74]);
  bar([a, b], [0.9, 0.95], [1.7, 1.74]);
  for (let x = a + 0.05; x < b; x += 0.14) bar([x, x + 0.025], [0, 1.0], [1.71, 1.73]);
  for (const x of [a, b - 0.09]) bar([x, x + 0.09], [0, 1.15], [1.66, 1.77]);
}
body(h, W, TOP);
export const build = (kit: Kit) => house(kit, h, photos);
