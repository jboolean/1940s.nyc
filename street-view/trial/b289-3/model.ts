/**
 * 9 Bowery (block 289 lot 3): four light floors over the front of the Belmar
 * Hotel, with an iron stair before the windows. Measured in `row.ts`.
 */
import {
  CylinderGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
} from 'three';
import type { Kit } from '../page.ts';
import { block, maker } from '../parts.ts';
import { finish, light, LOTS, photosOf, sash, shell } from './row.ts';

export const photos = photosOf(3);
const W = LOTS[3].width;
const TOP = 16;
const h = maker();
const { box, face, run, reveal, openings } = h;

for (const [i, centre] of [1, 3.15, 5.35].entries())
  for (const [k, [foot, top]] of (
    [
      [4.95, 6.95],
      [8.2, 10.05],
      [11.1, 12.95],
      [13.9, 15.2],
    ] as const
  ).entries()) {
    sash(h, [centre - 0.53, centre + 0.53], [foot, top, top], {
      wall: 165,
      tint: 78,
      hidden: true,
      blind: [0.3, 0.52, 0.18, 0.42, 0.25][(i * 2 + k * 3) % 5],
    });
    box([centre - 0.66, centre + 0.66], [top, top + 0.2], [0, 0.07], {
      tint: 170,
    });
  }
face(block([0, W], [3.42, TOP - 0.2]), 0, { tint: 160 }, openings);
run(
  [
    [0, 15.38],
    [0.06, 15.4],
    [0.08, 15.5],
    [0.2, 15.56],
    [0.22, 15.66],
    [0.4, 15.72],
    [0.45, 15.88],
    [0.45, TOP],
    [0, TOP],
  ],
  [0, W],
  { tint: 120, sky: 190 }
);

// The front of the hotel: panels over windows, a door set back between them.
const wood = { tint: 84 };
run(
  [
    [0, 3.3],
    [0.1, 3.31],
    [0.12, 3.4],
    [0, 3.44],
  ],
  [0, 4.62],
  wood
);
for (const [a, b] of [
  [0.02, 1.16],
  [1.16, 2.62],
  [2.62, 4.5],
] as const)
  light(h, [a, b], [2.84, 3.3], 0, { tint: 100, wood: 84, deep: 0.03 });
box([0, 4.5], [2.72, 2.84], [-0.06, 0.07], wood);
light(h, [0.02, 1.16], [1.46, 2.72], 0, { lights: 2, tint: 110 });
light(h, [2.66, 4.5], [1.46, 2.72], 0, { lights: 2, tint: 70 });
for (const [a, b] of [
  [0.02, 1.16],
  [2.66, 4.5],
] as const) {
  box([a, b], [1.38, 1.46], [0, 0.07], wood);
  face(block([a, b], [0.56, 1.38]), 0, wood);
  box([a, b], [0.48, 0.56], [0, 0.09], { tint: 120 });
  face(block([a, b], [0, 0.48]), 0.02, { tint: 62 });
}
for (const [a, b] of [
  [1.16, 1.26],
  [2.56, 2.66],
] as const)
  box([a, b], [0, 2.72], [-0.5, 0.03], wood);
const door = block([1.26, 2.56], [0.12, 2.72]);
box([1.26, 2.56], [0, 0.12], [-0.5, 0.02], { tint: 110 });
box([1.26, 2.56], [2.2, 2.3], [-0.5, 0], wood);
face(door, -0.5, { tint: 44 });
light(h, [1.4, 2.42], [0.14, 2.18], -0.44, { tint: 40, wood: 60 });
// The passage to the stairs, right of a pale post, and the last pier.
box([4.5, 4.64], [0, 3.3], [-0.05, 0.05], { tint: 150 });
const passage = block([4.64, 6.42], [0, 3.42]).reverse();
reveal(passage, [-1.1, 0], { hidden: true, tint: 92 });
face(passage, -1.1, { tint: 46 });
light(h, [4.95, 6.1], [0.02, 2.5], -1.04, { tint: 40, wood: 64, bar: 0.12 });
face(block([6.42, W], [0, 3.42]), 0, { tint: 140 });
face(block([4.5, 4.64], [3.3, 3.42]), 0, { hidden: true, tint: 140 });
shell(h, W, TOP - 0.2);

/** The lamp on its bent pipe. */
const lamp = () => {
  const path = new CatmullRomCurve3(
    [
      [1.05, 3.72, 0],
      [1.05, 3.74, 0.5],
      [1.05, 3.88, 0.75],
      [1.05, 3.82, 0.95],
      [1.05, 3.62, 0.98],
    ].map((at) => new Vector3(...at))
  );
  const shade = new CylinderGeometry(0.04, 0.19, 0.2, 14, 1, true);
  shade.translate(1.05, 3.52, 0.98);
  return [new TubeGeometry(path, 14, 0.016, 5), shade];
};

export const build = (kit: Kit) =>
  finish(
    kit,
    h,
    3,
    [
      { x: [2.7, 4.46], y: [0.64, 1.35], z: 0.012, lines: ['BELMAR', 'HOTEL'] },
      { x: [0.1, 1.08], y: [0.68, 1.32], z: 0.012, lines: ['BELMAR', 'HOTEL'] },
    ],
    lamp()
  );
