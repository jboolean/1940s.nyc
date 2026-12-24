/**
 * 70 Perry Street (block 621 lot 50): mansard, on each floor one window and a
 * pair, quoins at both edges, a plain round-arched door on a low stoop.
 */
import { BoxGeometry } from 'three';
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

const W = 5.89;
const TOP = 14.4;
const SINGLE = 1.05;
const PAIR = [3.4, 4.35];

export const photos = [shot('0051', 50)];

const h = maker();
const { openings, box, slab, run, reveal, face, window, sill } = h;

/** A square-headed window of the top floor. */
const square = (centre: number, half: number) => {
  const hole = block([centre - half, centre + half], [11.05, 13.0]);
  openings.push(hole);
  reveal(hole, [-0.18, 0.05], { twin: centre, tint: 56 });
  face(hole, -0.18, { twin: centre, tint: 110 });
  slab(
    block([centre - half - 0.1, centre + half + 0.1], [10.98, 13.12]),
    [0, 0.06],
    { twin: centre, tint: 70 },
    [hole]
  );
  box([centre - half, centre + half], [12.0, 12.06], [-0.18, -0.14], {
    twin: centre,
    tint: 50,
  });
};
square(SINGLE, 0.45);
for (const x of PAIR) square(x, 0.38);
course(h, [0, W], 10.98, 0.14);
for (const [centre, half] of [
  [SINGLE, 0.45],
  [PAIR[0]!, 0.38],
  [PAIR[1]!, 0.38],
] as Spot[])
  window(centre, half, 0.1, [6.05, 8.9, 9.2], -0.18, 80);
for (const x of [
  [0.35, 1.75],
  [2.8, 4.98],
] as Spot[])
  run(
    [
      [0, 9.45],
      [0.07, 9.47],
      [0.1, 9.58],
      [0.19, 9.65],
      [0.2, 9.82],
      [0, 9.86],
    ],
    x,
    { tint: 70 }
  );
course(h, [0, W], 6.0, 0.16);
course(h, [0, W], 5.55, 0.1, 70);

// The door: a round arch with a moulding, no hood.
const doorway = arched(SINGLE - 0.55, SINGLE + 0.55, 1.9, 4.3, 4.85);
openings.push(doorway);
reveal(doorway, [-0.55, 0.02], { twin: SINGLE, tint: 40 });
face(doorway, -0.55, { twin: SINGLE, tint: 28 });
box([SINGLE - 0.025, SINGLE + 0.025], [1.9, 4.3], [-0.55, -0.5], {
  twin: SINGLE,
  tint: 36,
});
slab(
  arched(SINGLE - 0.72, SINGLE + 0.72, 1.9, 4.3, 5.05),
  [0, 0.09],
  { twin: SINGLE, tint: 68 },
  [doorway]
);

for (const centre of [3.35, 4.42]) {
  const hole = arched(centre - 0.36, centre + 0.36, 2.1, 4.4, 4.78);
  openings.push(hole);
  reveal(hole, [-0.18, 0.05], { twin: centre, tint: 55 });
  face(hole, -0.18, { twin: centre, tint: 60 });
  slab(
    arched(centre - 0.48, centre + 0.48, 2.1, 4.4, 4.93),
    [0, 0.07],
    { twin: centre, tint: 76 },
    [hole]
  );
}
box([2.75, 5.05], [1.96, 2.1], [0, 0.12], { tint: 76 });

// Quoins: blocks at both edges, long and short by turns.
for (let y = 2, i = 0; y < 13.2; y += 0.42, i += 1)
  for (const side of [0, 1]) {
    const wide = i % 2 ? 0.2 : 0.3;
    const part = new BoxGeometry(wide, 0.37, 0.05);
    part.translate(side ? W - wide / 2 : wide / 2, y + 0.19, 0.025);
    h.add(part, { tint: 70 });
  }

mansard(h, W);
dormer(h, 1.05, 1);
dormer(h, 3.85, 2);
body(h, W, TOP);

const basement: Spot[][] = [];
for (const centre of [3.0, 4.65]) {
  const hole = block([centre - 0.45, centre + 0.45], [0.35, 1.3]).reverse();
  basement.push(hole);
  reveal(hole, [-0.2, 0], { hidden: true, tint: 50 });
  face(hole, -0.2, { hidden: true, tint: 34 });
}
face(block([0, W], [0, 1.9]), 0, { hidden: true, tint: 58 }, basement);
face(
  [
    [0, 1.9],
    [SINGLE - 0.55, 1.9],
    ...arc(SINGLE - 0.55, SINGLE + 0.55, 4.3, 4.85),
    [SINGLE + 0.55, 1.9],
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
  posts: [2.35, 4.1, W - 0.05],
});
for (const { look } of h.parts.slice(before)) look.hidden = true;

export const build = (kit: Kit) => house(kit, h, photos);
