import { CylinderGeometry, LatheGeometry, TorusGeometry, Vector2 } from 'three';
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body } from '../row.ts';

const W = 5.9;
const TOP = 17.8;
const seen = (px: number, py: number): [number, number] => [351 + px / 1.54, 58 + py / 1.54];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01140_0139',
    start: [15.4, -0.8, 23.1],
    pairs: [
      at(0, 0, 0, 411, 952),
      at(0, 17.8, 0, 413, 212),
      at(5.9, 17.8, 0, 634, 128),
      at(5.9, 0, 0, 668, 948),
    ],
    masks: [
      // The sky.
      [seen(176, -60), seen(415, -60), seen(415, 38), seen(255, 108), seen(205, 138), seen(176, 122)],
      // The pointer, the bundle and the board.
      [seen(250, 1250), seen(300, 1188), seen(362, 1250), seen(362, 1400), seen(205, 1400), seen(205, 1360), seen(250, 1345)],
      [seen(-40, 1385), seen(600, 1372), seen(600, 1520), seen(-40, 1520)],
      // Our stoop and the next, modelled.
      [seen(-40, 1220), seen(75, 1130), seen(135, 1130), seen(140, 1175), seen(198, 1120), seen(242, 1120), seen(256, 1150), seen(256, 1230), seen(222, 1260), seen(216, 1400), seen(-40, 1400)],
      // The yard rail.
      [seen(358, 1290), seen(480, 1290), seen(480, 1306), seen(358, 1308)],
    ],
    levels: [37, 189],
  },
  {
    // The second photo.
    id: 'nynyma_rec0040_1_01140_0039',
    start: [18, -0.5, 22.7],
    pairs: [
      at(0, 0, 0, 515.8, 941.9),
      at(0, 17.8, 0, 518.2, 246.6),
      at(5.9, 17.8, 0, 717.9, 151.6),
      at(5.9, 0, 0, 746.5, 943.1),
    ],
    masks: [
      // The branches and the sky.
      [[440, 0], [960, 0], [960, 215], [820, 215], [735, 300], [690, 280], [640, 180], [600, 165], [440, 170]],
      [[290, 935], [670, 935], [670, 1500], [290, 1500]],
      [[445, 832], [510, 832], [510, 945], [445, 945]],
      [[430, 870], [530, 790], [610, 790], [612, 850], [584, 865], [582, 945], [430, 945]],
      [[582, 893], [745, 893], [745, 908], [582, 908]],
    ],
    levels: [37, 201],
  },
];

const h = maker();
const { add, openings, box, slab, run, reveal, face } = h;
const stone = { hidden: true, tint: 112, of: 'brownstone' as const };
const iron = { hidden: true, tint: 78, of: 'iron' as const };
const wood = { hidden: true, tint: 42, of: 'wood' as const };

/** An opening whose glass wears the photo. */
const win = (x: Spot, y: Spot) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [-0.16, 0], {});
  face(o, -0.16, {});
};
win([0.95, 1.73], [14.5, 16.5]);
win([2.7, 3.55], [14.5, 16.6]);
win([4.45, 5.32], [14.6, 16.7]);
win([1.0, 1.85], [11.05, 13.05]);
win([2.8, 3.65], [10.95, 13.05]);
win([4.55, 5.4], [11.0, 13.15]);
win([1.2, 1.97], [7.25, 9.42]);
win([2.9, 3.7], [7.2, 9.5]);
win([4.6, 5.46], [7.25, 9.55]);
{
  const o = arched(3.4, 5.22, 3.2, 5.3, 5.72);
  openings.push(o);
  reveal(o, [-0.22, 0], {});
  face(o, -0.22, {});
}

// Hoods and sills.
for (const x of [[2.4, 3.95], [4.12, 5.72]] as Spot[])
  run([[0, 13.42], [0.08, 13.45], [0.12, 13.58], [0.25, 13.65], [0.27, 13.78], [0, 13.82]], x, {});
run([[0, 14.2], [0.08, 14.24], [0.14, 14.42], [0, 14.48]], [0.15, 2.4], {});
for (const x of [[2.6, 3.75], [4.3, 5.5]] as Spot[]) box(x, [14.36, 14.5], [0, 0.13], {});
run([[0, 10.74], [0.1, 10.78], [0.14, 10.9], [0, 10.95]], [2.4, W], {});
// The broken pediments on their small pilasters.
for (const [a, b, p, q] of [
  [0.78, 2.3, 1.18, 1.98],
  [2.45, 4.0, 2.88, 3.72],
  [4.18, 5.75, 4.58, 5.48],
] as const) {
  const c = (a + b) / 2;
  box([p - 0.32, p - 0.03], [7.25, 9.72], [0, 0.1], {});
  box([q + 0.03, q + 0.3], [7.25, 9.72], [0, 0.1], {});
  run([[0, 9.68], [0.12, 9.72], [0.16, 9.84], [0.26, 9.9], [0.26, 9.98], [0, 10.02]], [a, b], {});
  slab([[a, 9.98], [b, 9.98], [b, 10.05], [c + 0.3, 10.32], [c - 0.3, 10.32], [a, 10.05]], [0, 0.16], {});
}
// The course over the parlour floor, and the sill of its window.
run([[0, 6.3], [0.08, 6.34], [0.1, 6.55], [0.2, 6.62], [0.24, 6.82], [0.12, 6.9], [0.12, 7.08], [0, 7.12]], [2.6, W], {});
box([3.25, 5.4], [3.04, 3.18], [0, 0.16], {});

// The door behind its porch, under the balcony.
{
  const o = block([1.05, 2.12], [2.9, 5.75]);
  openings.push(o);
  reveal(o, [-0.45, 0], { ...stone, tint: 62 });
  face(o, -0.45, wood);
  box([1.05, 2.12], [5.0, 5.1], [-0.45, -0.38], { ...wood, tint: 58 });
  box([1.57, 1.6], [2.9, 5.0], [-0.45, -0.41], { ...wood, tint: 26 });
  for (const x of [[1.14, 1.5], [1.67, 2.03]] as Spot[]) {
    box(x, [3.05, 3.7], [-0.45, -0.42], { ...wood, tint: 52 });
    box(x, [3.85, 4.85], [-0.45, -0.435], { hidden: true, tint: 34, of: 'glass' });
  }
  const pier = { ...stone, tint: 104 };
  for (const x of [[0.68, 1.03], [2.38, 2.74]] as Spot[]) {
    box(x, [2.9, 4.75], [0, 0.3], pier);
    box([x[0] - 0.04, x[1] + 0.04], [2.9, 3.05], [0, 0.35], pier);
    box([x[0] - 0.04, x[1] + 0.04], [4.75, 5.15], [0, 0.36], {});
    run([[0, 5.12], [0.32, 5.15], [0.38, 5.4], [0.6, 5.62], [0.8, 5.75], [0.84, 5.95], [0, 5.95]], [x[0], x[1]], pier);
  }
  // Mouldings, floor and pierced parapet of the balcony.
  box([0.5, 2.65], [5.92, 6.0], [0, 0.88], { ...stone, tint: 90 });
  box([0.47, 2.68], [6.0, 6.18], [0, 0.92], {});
  box([0.42, 2.73], [6.18, 6.42], [0, 0.98], {});
  box([0.38, 2.77], [6.42, 6.56], [0, 1.02], {});
  const rail = { ...stone, tint: 122 };
  const dark = { ...stone, tint: 58 };
  box([0.47, 2.68], [6.56, 6.66], [0.8, 0.95], rail);
  box([0.45, 2.7], [6.94, 7.05], [0.78, 0.97], rail);
  box([0.5, 2.65], [6.66, 6.94], [0.86, 0.88], dark);
  for (const y of [6.78]) box([0.5, 2.65], [y, y + 0.045], [0.83, 0.93], rail);
  for (let i = 0; i <= 14; i += 1) {
    const x = 0.47 + i * 0.1536;
    box([x, x + 0.06], [6.66, 6.94], [0.82, 0.94], rail);
  }
  for (const x of [0.47, 2.56]) {
    box([x, x + 0.12], [6.56, 6.66], [0, 0.8], rail);
    box([x - 0.02, x + 0.14], [6.94, 7.05], [0, 0.8], rail);
    box([x + 0.05, x + 0.07], [6.66, 6.94], [0, 0.8], dark);
    for (let z = 0.02; z < 0.8; z += 0.155) box([x, x + 0.12], [6.66, 6.94], [z, z + 0.06], rail);
  }
}

// The small rounded balcony with its thin rail.
{
  const g = new LatheGeometry(
    [[0.02, 10.25], [0.3, 10.3], [0.6, 10.45], [0.82, 10.66], [0.9, 10.8], [0.97, 10.84], [0.97, 10.95], [0.02, 10.97]].map(([r, y]) => new Vector2(r, y)),
    28,
    -Math.PI / 2,
    Math.PI
  );
  g.scale(1, 1, 0.6);
  g.translate(1.45, 0, 0);
  add(g, {});
  const t = new TorusGeometry(0.93, 0.02, 6, 28, Math.PI);
  t.rotateX(Math.PI / 2);
  t.scale(1, 1, 0.6);
  t.translate(1.45, 11.2, 0);
  add(t, iron);
  for (let i = 0; i <= 6; i += 1) {
    const f = (Math.PI * i) / 6;
    const x = 1.45 + 0.93 * Math.cos(f);
    const z = 0.558 * Math.sin(f);
    box([x - 0.01, x + 0.01], [10.95, 11.2], [z - 0.01, z + 0.01], iron);
  }
}

// The cornice, the gable to the left, the roof slope and the party wall.
run([[0, 17.45], [0.08, 17.5], [0.12, 17.72], [0.3, 17.82], [0.42, 18.0], [0.45, 18.18], [0, 18.24]], [2.4, W], {});
run([[0, 17.4], [0.1, 17.45], [0.16, 17.68], [0.42, 17.76], [0.5, 17.94], [0, 18.0]], [0.1, 2.55], {});
slab([[0.25, 17.9], [2.4, 17.9], [1.32, 19.05]], [-3, 0.3], {});
slab([[0.02, 17.92], [0.32, 17.92], [1.32, 18.92], [2.33, 17.92], [2.62, 17.92], [1.32, 19.25]], [-3, 0.5], { ...stone, tint: 105 });
for (const x of [0.2, 2.2])
  run([[0, 16.8], [0.1, 16.85], [0.16, 17.2], [0.42, 17.5], [0.44, 17.72], [0, 17.72]], [x, x + 0.22], {});
run([[0, 18.2], [-0.9, 19.1], [-1.2, 19.1], [-1.2, 17.8], [0, 17.8]], [1.4, W - 0.3], { ...stone, tint: 128 });
box([W - 0.3, W], [TOP, 19.5], [-2.2, 0.12], { ...stone, tint: 108 });
// The water tank.
{
  const g = new CylinderGeometry(1, 1.05, 2.4, 28);
  g.translate(2, 22, -4);
  add(g, { hidden: true, tint: 150, of: 'planks' });
  box([1.1, 2.9], [TOP, 20.8], [-4.9, -3.1], { hidden: true, tint: 95, of: 'brick' });
}

face(block([0, W], [0, TOP]), 0, {}, [...openings]);
face(block([2.8, W], [0, 0.2]), 0.012, stone);
// The wall beside the porch, which its pier hides.
face(block([2.3, 2.85], [2.9, 5.9]), 0.012, stone);
body(h, W, TOP);

// The stoop: stone parapets with a pipe rail, a rough post at the foot.
{
  const [a, b, land, edge, reach, n] = [0.55, 2.8, 2.9, 1.3, 4.1, 12];
  const going = (reach - edge) / n;
  const w = 0.3;
  box([a + w, b - w], [0, land], [0, edge], { ...stone, tint: 105 });
  for (let i = 0; i < n; i += 1) {
    const y = land - ((i + 1) * land) / (n + 1);
    const z = edge + i * going;
    box([a + w, b - w], [0, y - 0.05], [z, z + going], { ...stone, tint: 58 });
    box([a + w, b - w], [y - 0.05, y], [z, z + going + 0.03], { ...stone, tint: 108 });
  }
  for (const x of [a, b - w]) {
    run([[0, 0], [reach, 0], [reach, 0.6], [edge, land + 0.08], [0, land + 0.08]], [x, x + w], { ...stone, tint: 98 });
    run([[0, land + 0.08], [edge, land + 0.08], [reach, 0.6], [reach, 0.72], [edge, land + 0.2], [0, land + 0.2]], [x - 0.03, x + w + 0.03], { ...stone, tint: 145 });
    box([x - 0.06, x + w + 0.06], [0, 1.05], [reach, reach + 0.42], { ...stone, tint: 98 });
    box([x - 0.1, x + w + 0.1], [1.05, 1.18], [reach - 0.04, reach + 0.46], { ...stone, tint: 118 });
    const m = x + 0.13;
    run([[0.4, land + 0.5], [edge, land + 0.5], [reach, 1.02], [reach, 1.06], [edge, land + 0.54], [0.4, land + 0.54]], [m, m + 0.04], iron);
    for (const z of [0.42, edge, 2.2, 3.1, reach - 0.05]) {
      const y = z <= edge ? land + 0.18 : land + 0.18 - ((z - edge) * (land - 0.52)) / (reach - edge);
      box([m, m + 0.035], [y, y + 0.34], [z - 0.017, z + 0.017], iron);
    }
  }
}
// The yard: a low curb and its rail.
box([2.9, W], [0, 0.18], [1.6, 1.8], stone);
for (const y of [0.45, 0.9]) box([2.9, W], [y, y + 0.04], [1.68, 1.72], iron);
for (const x of [2.9, 3.9, 4.9, W - 0.05]) box([x, x + 0.04], [0.18, 0.92], [1.68, 1.72], iron);

export const build = (kit: Kit) => house(kit, h, photos);
