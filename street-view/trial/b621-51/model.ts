/**
 * 68 Perry Street (block 621 lot 51): mansard with two dormers, two floors of
 * three windows over a rusticated raised floor, hooded door on a low stoop.
 */
import type { Kit } from '../page.ts';
import {
  arc,
  arched,
  balustrade,
  block,
  house,
  maker,
  type Spot,
} from '../parts.ts';
import { shot } from '../b621-46/cameras.ts';
import { body, course, dormer, lowStoop, mansard } from '../b621-46/helpers.ts';

const W = 6.08;
const TOP = 14.4;
const BAYS = [0.88, 2.9, 4.87];

export const photos = [shot('0051', 51)];

const h = maker();
const { openings, box, slab, run, band, reveal, face, window, sill } = h;

for (const centre of BAYS) {
  window(centre, 0.54, 0.12, [10.36, 12.25, 12.55], -0.2, 120);
  sill(centre - 0.79, centre + 0.79, 10.34);
  window(centre, 0.54, 0.12, [6.02, 8.55, 8.85], -0.2, 90);
  // Segmental hoods of the second floor.
  const look = { twin: centre, tint: 72 };
  band([centre - 0.82, centre + 0.82], 8.98, 9.32, 0.15, [0, 0.17], look);
}
course(h, [0, W], 5.95, 0.14);
course(h, [0, W], 5.3, 0.08, 72);
// Sunk panels under the windows.
for (const centre of BAYS.slice(1))
  slab(
    block([centre - 0.6, centre + 0.6], [5.38, 5.7]),
    [0, 0.03],
    { tint: 70 },
    [block([centre - 0.53, centre + 0.53], [5.44, 5.64])]
  );

// The rusticated floor: courses of stone that stand out, with joints between.
const ROUND = [2.9, 4.82];
for (let y = 1.92; y < 4.95; y += 0.42) {
  const cuts: Spot[] = ROUND.map((c) => [c - 0.62, c + 0.62]);
  let from = 2.1;
  for (const [a, b] of [...cuts, [W, W] as Spot]) {
    if (a - from > 0.05) box([from, a], [y, y + 0.37], [0, 0.04], { tint: 72 });
    from = b;
  }
}
for (const centre of ROUND) {
  const hole = arched(centre - 0.5, centre + 0.5, 2.1, 3.9, 4.4);
  openings.push(hole);
  reveal(hole, [-0.18, 0.05], { twin: centre, tint: 55 });
  face(hole, -0.18, { twin: centre, tint: 70 });
  slab(
    arched(centre - 0.62, centre + 0.62, 2.1, 3.9, 4.55),
    [0, 0.07],
    { twin: centre, tint: 78 },
    [hole]
  );
  box([centre - 0.65, centre + 0.65], [1.96, 2.1], [0, 0.12], {
    twin: centre,
    tint: 80,
  });
}

// The door with its consoles and arched hood.
const C = 0.95;
const doorway = arched(C - 0.62, C + 0.62, 1.9, 4.2, 4.55);
openings.push(doorway);
reveal(doorway, [-0.7, 0.02], { twin: C, tint: 40 });
face(doorway, -0.7, { twin: C, tint: 28 });
box([C - 0.03, C + 0.03], [1.9, 4.1], [-0.7, -0.65], { twin: C, tint: 36 });
slab(
  [
    [C - 0.62, 1.9],
    ...arc(C - 0.62, C + 0.62, 4.2, 4.55),
    [C + 0.62, 1.9],
    [C + 0.74, 1.9],
    [C + 0.74, 4.95],
    [C - 0.74, 4.95],
    [C - 0.74, 1.9],
  ],
  [0, 0.05],
  { twin: C, tint: 68 }
);
for (const side of [-1, 1]) {
  const x = C + side * 0.9;
  box([x - 0.14, x + 0.14], [1.9, 3.9], [0, 0.09], { twin: C, tint: 68 });
  run(
    [
      [0, 3.9],
      [0.14, 3.9],
      [0.21, 4.1],
      [0.17, 4.4],
      [0.36, 4.7],
      [0.38, 4.95],
      [0, 4.95],
    ],
    [x - 0.13, x + 0.13],
    { twin: C, tint: 74 }
  );
}
run(
  [
    [0, 4.93],
    [0.34, 4.95],
    [0.42, 5.05],
    [0.42, 5.12],
    [0, 5.12],
  ],
  [0, C + 1.3],
  { tint: 66 }
);
band([C - 1.15, C + 1.25], 5.15, 5.5, 0.17, [0, 0.42], { tint: 70 });

mansard(h, W);
dormer(h, 1.15, 1);
dormer(h, 4.15, 1);
body(h, W, TOP);

const basement: Spot[][] = [];
for (const centre of [3.0, 4.85]) {
  const hole = block([centre - 0.45, centre + 0.45], [0.35, 1.3]).reverse();
  basement.push(hole);
  reveal(hole, [-0.2, 0], { hidden: true, tint: 50 });
  face(hole, -0.2, { hidden: true, tint: 34 });
}
face(block([0, W], [0, 1.9]), 0, { hidden: true, tint: 58 }, basement);
face(
  [
    [0, 1.9],
    [C - 0.62, 1.9],
    ...arc(C - 0.62, C + 0.62, 4.2, 4.55),
    [C + 0.62, 1.9],
    [W, 1.9],
    [W, TOP],
    [0, TOP],
  ],
  0,
  {},
  openings.filter((hole) => hole !== doorway)
);
lowStoop(h, 0);
// Its posts and balusters too are too small for the photo: plain stone.
const before = h.parts.length;
balustrade(h, {
  look: { hidden: true, tint: 58 },
  from: 2.3,
  to: W - 0.05,
  out: 2.8,
  posts: [2.35, 4.2, W - 0.05],
});
for (const { look } of h.parts.slice(before)) look.hidden = true;

export const build = (kit: Kit) => house(kit, h, photos);
