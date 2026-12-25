/** Block 2215 lot 515: frame Queen Anne house with porch, turret and gables. */
import * as THREE from 'three';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 12;
const TOP = 8;
const D = 13;
const seen = (px: number, py: number): [number, number] => [0 + px / 1.1, 345 + py / 1.1];
const post = (x: number, y0: number, y1: number, half = 7) => [
  seen(x - half + 2, y0), seen(x + half + 2, y0), seen(x + half - 1, y1), seen(x - half - 1, y1),
];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02215_0515',
    start: [19.4, 1, 23.8],
    pairs: [
      at(0, 0, 0, 22, 875),
      at(0, 8, 0, 30, 465),
      at(12, 8, 0, 622, 415),
      at(12, 0, 0, 602, 890),
    ],
    masks: [
      // The sky, and the houses behind.
      [seen(-20, -20), seen(78, -20), seen(28, 65), seen(28, 130), seen(-20, 130)],
      [seen(222, -5), seen(325, -5), seen(284, 42)],
      [seen(684, -20), seen(808, -20), seen(808, 58), seen(694, 74), seen(701, 42)],
      [seen(808, -20), seen(1120, -20), seen(1120, 500), seen(880, 410), seen(866, 285), seen(828, 62), seen(808, 58)],
      // The garage.
      [seen(695, 500), seen(868, 400), seen(1045, 490), seen(1045, 700), seen(695, 700)],
      // The street tree.
      [
        seen(460, 700), seen(494, 700), seen(502, 470), seen(530, 380), seen(556, 250), seen(588, 110),
        seen(600, -5), seen(580, -5), seen(566, 100), seen(540, 230), seen(512, 350), seen(492, 430),
        seen(482, 330), seen(470, 200), seen(474, -5), seen(456, -5), seen(446, 130), seen(448, 300),
        seen(400, 250), seen(385, 256), seen(462, 345), seen(468, 440),
      ],
      [seen(172, -5), seen(190, -5), seen(270, 130), seen(400, 250), seen(388, 260), seen(255, 138)],
      [seen(8, 385), seen(22, 395), seen(70, 290), seen(120, 160), seen(108, 158), seen(58, 280)],
      // The porch posts, which are modelled.
      post(110, 306, 430), post(154, 302, 430), post(200, 300, 430), post(345, 292, 428),
      post(382, 282, 422), post(398, 288, 422), post(536, 270, 420), post(553, 278, 422),
      post(616, 308, 436, 6), post(628, 312, 436, 6),
      // The stair.
      [seen(508, 510), seen(530, 505), seen(577, 478), seen(577, 430), seen(630, 422), seen(664, 432), seen(664, 480), seen(640, 480), seen(600, 575), seen(510, 575)],
    ],
    levels: [16, 196],
  },
];

const h = maker();
const { openings, box, slab, run, face, add } = h;
const plain = (tint: number) => ({ hidden: true, tint });

/** An upright prism over an outline in x and z. */
const prism = (outline: Spot[], [y0, y1]: Spot, look = {}) => {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  add(g, look);
};
type P3 = [number, number, number];
/** Loose triangles. */
const facets = (tris: P3[][], look = {}) => {
  const g = new THREE.BufferGeometry();
  const flat = tris.flat(2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((flat.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  add(g, look);
};

face(block([0, W], [0, TOP]), 0, {}, openings);

// The gables, a little out over the wall, with their roofs.
for (const [a, b, mid, peak] of [
  [0.45, 4.35, 2.6, 10.6],
  [4.35, 9.35, 6.8, 10.95],
]) {
  slab([[a, 7.9], [b, 7.9], [mid, peak]], [0, 0.28], {});
  box([a - 0.1, b + 0.05], [7.78, 7.92], [0, 0.38], {});
  slab([[a - 0.15, 7.85], [a + 0.02, 7.85], [mid, peak - 0.02], [mid, peak + 0.18]], [-3.6, 0.42], plain(100));
  slab([[b + 0.15, 7.85], [mid, peak + 0.18], [mid, peak - 0.02], [b - 0.02, 7.85]], [-3.6, 0.42], plain(100));
}
// The main roof.
run([[0, 8], [-3.6, 11], [-5, 11], [-D, 8]], [0.3, 11.5], plain(98));

// The turret: three sides out before the wall.
const ring = (g: number): Spot[] => [
  [8.73 - g, -1.5], [8.73 - g, g * 0.4], [9.68 - g * 0.4, 1 + g],
  [10.87 + g * 0.4, 1 + g], [11.86 + g, g * 0.4], [11.86 + g, -1.5],
];
prism(ring(0), [4.6, 8.6]);
prism(ring(0.12), [8.45, 8.65]);
prism(ring(0.24), [8.65, 8.85]);
prism(ring(0.36), [8.85, 9]);
{
  const base = ring(0.36);
  base[0][1] = -2.4;
  base[5][1] = -2.4;
  const tip: P3 = [10.3, 12.2, -0.9];
  facets(base.map(([x, z], i): P3[] => {
    const [x2, z2] = base[(i + 1) % base.length];
    return [[x, 9, z], [x2, 9, z2], tip];
  }), plain(105));
}

// The porch: basement, parapet, posts and roof.
const L = 9.32;
const R = 11.58;
const Z1 = 3.3;
const Z2 = 4.6;
const FLOOR = 1.75;
const RAIL = 2.39;
// The photo ends at x 2.4: left of it the porch repeats.
box([0, 2.4], [0, RAIL], [Z1 - 0.12, Z1], { borrow: [5.4, 0] });
box([2.4, L], [0, RAIL], [Z1 - 0.12, Z1], {});
box([0, L], [0, FLOOR], [0, Z1 - 0.12], plain(85));
box([L, R], [0, FLOOR], [0, Z2 - 0.12], {});
box([L, R], [0, RAIL], [Z2 - 0.12, Z2], {});
box([L, L + 0.12], [FLOOR, RAIL], [Z1, Z2 - 0.12], plain(165));
box([R - 0.12, R], [FLOOR, RAIL], [2.9, Z2 - 0.12], {});
box([0, L], [RAIL, RAIL + 0.05], [Z1 - 0.18, Z1 + 0.05], plain(75));
box([L - 0.05, R + 0.05], [RAIL, RAIL + 0.05], [Z2 - 0.18, Z2 + 0.05], plain(75));
box([R - 0.18, R + 0.05], [RAIL, RAIL + 0.05], [2.9, Z2 - 0.18], plain(75));
const EAVE = 4.55;
run([[0, 5.45], [3.55, EAVE], [3.55, 4.42], [3.42, 4.28], [0, 4.28]], [2.3, L], {});
run([[0, 5.45], [3.55, EAVE], [3.55, 4.42], [3.42, 4.28], [0, 4.28]], [0, 2.3], { borrow: [2.4, 0] });
box([L - 0.2, 11.85], [4.28, EAVE], [0, 4.78], {});
{
  const a: P3 = [L - 0.2, EAVE, 4.78];
  const b: P3 = [11.85, EAVE, 4.78];
  const c: P3 = [11.85, EAVE, 0];
  const d: P3 = [L - 0.2, 5.5, 0];
  const e: P3 = [10.9, 5.5, 0.6];
  facets([[a, b, e], [a, e, d], [b, c, e]], plain(95));
  facets([[[L - 0.2, EAVE, 0], a, d]], plain(95));
}
const column = (x: number, z: number) => {
  const shaft = new THREE.CylinderGeometry(0.085, 0.105, 1.72, 14);
  shaft.translate(x, 3.3, z);
  add(shaft.toNonIndexed(), plain(205));
  box([x - 0.13, x + 0.13], [4.16, 4.28], [z - 0.13, z + 0.13], plain(205));
  box([x - 0.13, x + 0.13], [RAIL + 0.05, RAIL + 0.12], [z - 0.13, z + 0.13], plain(205));
};
for (const x of [0.15, 2.1, 4.08, 4.91, 5.72, 8.14]) column(x, Z1 - 0.1);
for (const x of [9.42, 9.72]) column(x, Z2 - 0.1);
for (const z of [Z2 - 0.1, 3.75, 1.15, 0.65]) column(R - 0.08, z);

// The stair up along the porch's right side.
const S: Spot = [R, 12.38];
const LAND = 1.65;
box(S, [0, LAND], [1.7, 2.8], plain(105));
for (let i = 1; i < 9; i++)
  box(S, [0, LAND - (i * LAND) / 9], [2.8 + (i - 1) * 0.235, 2.8 + i * 0.235], plain(82));
for (const x of [R + 0.06, 12.35]) {
  if (x > 12) {
    run([[2.8, 2.5], [2.8, 2.42], [4.7, 0.92], [4.7, 1]], [x - 0.04, x + 0.04], plain(180));
    box([x - 0.04, x + 0.04], [2.42, 2.5], [1.7, 2.8], plain(180));
    for (let z = 1.75; z < 4.65; z += 0.13) {
      const top = z < 2.8 ? 2.44 : 2.44 - (z - 2.8) * 0.79;
      const low = z < 2.8 ? LAND : LAND - (z - 2.8) * 0.78;
      box([x - 0.015, x + 0.015], [Math.max(0, low), top], [z, z + 0.035], plain(170));
    }
  }
  box([x - 0.07, x + 0.07], [0, 1.12], [4.64, 4.78], plain(165));
  const ball = new THREE.SphereGeometry(0.085, 10, 8);
  ball.translate(x, 1.2, 4.71);
  add(ball.toNonIndexed(), plain(175));
}
for (const z of [1.72, 2.8]) box([12.3, 12.42], [LAND, 2.58], [z - 0.05, z + 0.05], plain(175));

// The right side: a stone floor, shingles above, and a gabled wing.
corner(h, 'right', W, (wall) => {
  wall.face(block([0, D], [0, TOP]), 0, {}, [...wall.openings]);
  wall.box([1.5, 4.2], [6.35, 6.5], [0, 0.4], {});
  wall.box([0, 4.2], [4.35, 4.5], [0, 0.12], {});
  wall.slab([[4.2, 0], [D, 0], [D, 6.7], [8.6, 10.3], [4.2, 6.7]], [0, 0.35], {});
  wall.box([4.15, D], [4.5, 4.65], [0, 0.45], {});
  // The roof of the wing, its ridge running into the main roof.
  wall.slab([[3.7, 6.35], [8.6, 10.35], [8.6, 10.52], [3.6, 6.45]], [-4, 0.7], {});
  wall.slab([[13.5, 6.35], [13.6, 6.45], [8.6, 10.52], [8.6, 10.35]], [-4, 0.7], plain(95));
});
body(h, W, TOP, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
