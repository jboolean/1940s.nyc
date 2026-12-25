/** 705 Broadway: low old brick house, gabled dormers, shopfronts with signs. */
import * as THREE from 'three';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 8.5;
const TOP = 6.7;
const seen = (px: number, py: number): [number, number] => [217 + px / 3.3632, 604 + py / 3.3632];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00546_0037',
    start: [37.3, 1, 14],
    pairs: [
      at(0, 0, 0, 277, 957),
      at(0, 6.7, 0, 287, 715),
      at(8.5, 6.7, 0, 424, 674),
      at(8.5, 0, 0, 409, 970),
    ],
    masks: [
      // the piers of the tall neighbour
      mask([678, 185], [666, 628], [628, 640], [628, 800], [612, 1240], [800, 1240], [800, 185]),
      // board, cone, cars
      mask([-60, 1175], [70, 1175], [135, 1206], [312, 1212], [372, 1130], [405, 1098], [442, 1140], [470, 1186], [560, 1188], [660, 1222], [960, 1230], [960, 1560], [-60, 1560]),
      // barber pole
      mask([246, 1108], [286, 1108], [290, 1220], [238, 1220]),
    ],
    levels: [76, 171],
  },
];

const h = maker();
const { openings, box, slab, run, face, reveal, sash, add } = h;

// Upstairs windows: white half curtains behind dark glass.
for (const [a, b, white] of [
  [0.12, 1.65, 4.1],
  [3.02, 4.52, 4.1],
  [5.97, 7.25, 4.05],
] as const) {
  const o = block([a, b], [3.35, 5.6]);
  openings.push(o);
  reveal(o, [-0.2, 0], {});
  sash([a, b], [3.35, 5.6], -0.2, { glass: 38, wood: 58, blind: 60, shade: 0 });
  box([a + 0.1, b - 0.1], [3.45, white], [-0.19, -0.165], { hidden: true, tint: 205, of: 'glass' });
  if (a === 3.02) box([a + 0.1, b - 0.1], [4.38, 4.52], [-0.19, -0.165], { hidden: true, tint: 170, of: 'glass' });
}

face(block([0, W], [0, TOP]), 0, {}, openings);

// Cornice and gutter.
run([[0, 6.2], [0.08, 6.25], [0.12, 6.45], [0.45, 6.62], [0.55, 6.75], [0.55, 6.85], [0, 6.88]], [0, W], {});

// Pitched roof and two dormers.
const roof: Spot[] = [[0.3, 6.86], [-3.2, 9.3], [-6.7, 6.7], [0, 6.6]];
run(roof, [0.02, W - 0.02], { hidden: true, tint: 70, of: 'planks' });
for (const x of [0, W - 0.02]) run(roof, [x, x + 0.02], { hidden: true, tint: 75, of: 'brick' });
const dormer = (a: number, b: number) => {
  const mid = (a + b) / 2;
  const [base, eave, peak, front] = [6.9, 8.25, 8.75, -0.4];
  slab([[a, base], [b, base], [b, eave], [mid, peak], [a, eave]], [front - 0.08, front], {});
  slab([[a, base], [b, base], [b, eave], [mid, peak], [a, eave]], [-2.6, front - 0.08], { hidden: true, tint: 85, of: 'planks' });
  slab(
    [[a - 0.18, eave - 0.05], [mid, peak + 0.12], [b + 0.18, eave - 0.05], [b + 0.18, eave - 0.15], [mid, peak], [a - 0.18, eave - 0.15]],
    [-2.6, front + 0.2],
    { hidden: true, tint: 105, of: 'wood' }
  );
};
dormer(0.7, 2.1);
dormer(4.6, 6.0);

// The barber's pole on the sidewalk, striped, with its white globe.
const [px, pz] = [2.6, 0.45];
const drum = (r: number, y0: number, y1: number, tint: number) => {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 20);
  g.translate(px, (y0 + y1) / 2, pz);
  add(g, { hidden: true, tint, of: 'wood' });
};
drum(0.17, 0, 0.16, 120);
for (let i = 0; i < 8; i++) drum(0.085, 0.16 + i * 0.06, 0.22 + i * 0.06, i % 2 ? 150 : 60);
const globe = new THREE.SphereGeometry(0.13, 20, 14);
globe.translate(px, 0.75, pz);
add(globe, { hidden: true, tint: 225, of: 'glass' });

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
