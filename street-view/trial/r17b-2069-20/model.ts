/** Block 2069 lot 20: a Cities Service station of brick, on a corner. */
import type { Kit } from '../page.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 12.2;
const TOP = 6.3;
const DEPTH = 13;
const seen = (px: number, py: number): [number, number] => [52 + px / 1.1603, 522 + py / 1.1603];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_02069_0020',
    start: [25, 0.9, 15],
    pairs: [
      at(0, 0, 0, 112, 1052),
      at(0, 6.4, 0, 124, 712),
      at(12.2, 6.4, 0, 608, 592),
      at(12.2, 0, 0, 612, 1072),
    ],
    masks: [
      // The car before the front.
      [
        seen(180, 600), seen(195, 570), seen(240, 545), seen(272, 535), seen(290, 495),
        seen(345, 478), seen(430, 476), seen(478, 490), seen(500, 535), seen(540, 598),
        seen(535, 615), seen(490, 648), seen(350, 662), seen(185, 645),
      ],
      // The placard, the hose, the board.
      [seen(562, 528), seen(620, 530), seen(625, 645), seen(540, 645)],
      [seen(648, 500), seen(684, 500), seen(690, 612), seen(648, 612)],
      [
        seen(305, 655), seen(560, 655), seen(590, 598), seen(620, 655),
        seen(830, 655), seen(830, 740), seen(305, 740),
      ],
      // The man and the car on the right.
      [
        seen(738, 600), seen(745, 550), seen(768, 500), seen(925, 500), seen(965, 450),
        seen(1000, 425), seen(1050, 395), seen(1100, 390), seen(1100, 670), seen(738, 660),
      ],
    ],
    levels: [1, 227],
  },
];

const h = maker();
const { openings, box, slab, run, face } = h;

/** An arched window: two sashes of six panes under a fanlight. */
const light = (on: typeof h, [a, b]: Spot, [low, spring, top]: number[], n: number) => {
  const z = -0.2;
  const hole = arched(a, b, low, spring, top);
  on.openings.push(hole);
  on.reveal(hole, [z, 0], { hidden: true, tint: 48 });
  on.box([a - 0.05, b + 0.05], [spring, top + 0.05], [z - 0.1, z - 0.02], {
    hidden: true,
    tint: 70 + ((n * 31) % 40),
  });
  on.sash([a, b], [low, spring], z, {
    glass: 85 + ((n * 37) % 50),
    wood: 215,
    blind: 150,
    shade: ((n * 29) % 50) / 100,
  });
  const white = { hidden: true, tint: 215 };
  const wide = b - a;
  for (const k of [1, 2]) {
    const x = a + (wide * k) / 3;
    on.box([x - 0.012, x + 0.012], [low + 0.05, spring], [z, z + 0.04], white);
  }
  for (const k of [0.25, 0.75]) {
    const y = low + (spring - low) * k;
    on.box([a + 0.04, b - 0.04], [y - 0.012, y + 0.012], [z, z + 0.04], white);
  }
  on.box([a, b], [spring - 0.04, spring + 0.03], [z, z + 0.05], white);
  // The fan.
  const mid = (a + b) / 2;
  const rise = top - spring;
  on.slab(arched(a, b, spring, spring + 0.001, top), [z, z + 0.04], white, [
    arched(a + 0.05, b - 0.05, spring + 0.02, spring + 0.021, top - 0.05),
  ]);
  for (const turn of [0.25, 0.5, 0.75]) {
    const c = Math.cos(turn * Math.PI);
    const s = Math.sin(turn * Math.PI);
    const w = 0.012;
    const x = mid + c * wide * 0.48;
    const y = spring + s * rise * 0.96;
    on.slab(
      [
        [mid + s * w, spring - c * w],
        [x + s * w, y - c * w],
        [x - s * w, y + c * w],
        [mid - s * w, spring + c * w],
      ],
      [z, z + 0.035],
      white
    );
  }
};
const HOLES: Spot[] = [[1.2, 2.06], [3.4, 4.25], [5.6, 6.47], [7.66, 8.52], [9.92, 10.92]];
for (const [n, x] of HOLES.entries()) {
  light(h, x, [1.02, 2.93, 3.38], n);
  const mid = (x[0] + x[1]) / 2;
  slab(
    [[mid - 0.1, 3.36], [mid + 0.1, 3.36], [mid + 0.14, 3.72], [mid - 0.14, 3.72]],
    [0, 0.06],
    {}
  );
}
box([0, W + 0.05], [0.87, 1.01], [0, 0.06], {});
box([0, W + 0.02], [0, 0.22], [0, 0.05], {});

// The parapet, one step up in the middle, under a stone coping.
const line: Spot[] = [[0, 6.36], [4.15, 6.36], [4.15, 7], [7.6, 7], [7.6, 6.48], [W, 6.48]];
face([[0, 0], [W, 0], ...[...line].reverse()], 0, {}, openings);
for (const [a, b, y] of [
  [0, 4.15, 6.36],
  [4.15, 7.6, 7],
  [7.6, W, 6.48],
]) {
  box([a, b], [TOP - 0.1, y - 0.08], [-0.35, -0.01], {});
  box([a - (a ? 0.04 : 0), b + 0.04], [y - 0.08, y], [-0.38, 0.05], {});
}
// The cornice and the string course.
const crown: Spot[] = [[0, 5.24], [0.06, 5.26], [0.1, 5.38], [0.2, 5.44], [0.24, 5.54], [0, 5.6]];
run(crown, [0, W + 0.24], {});
box([0, W + 0.07], [4.86, 4.96], [0, 0.07], {});
// The oil sign.
box([4.28, 7.63], [3.95, 4.58], [0, 0.07], {});
// The oval service sign on its rod.
const oval: Spot[] = [];
for (let k = 0; k < 28; k++) {
  const t = (k / 28) * Math.PI * 2;
  oval.push([1.35 + 0.52 * Math.cos(t), 3.85 + 0.32 * Math.sin(t)]);
}
run(oval, [11.3, 11.7], {});
const black = { hidden: true, tint: 35 };
box([11.55, 11.59], [4.28, 4.32], [0, 2.1], black);
for (const z of [1.05, 1.6]) box([11.56, 11.58], [4.1, 4.3], [z, z + 0.02], black);

corner(h, 'right', W, (wall) => {
  light(wall, [0.8, 1.72], [0.95, 2.95, 3.4], 6);
  light(wall, [4.45, 5.25], [0.95, 2.95, 3.35], 7);
  // The door.
  const door = arched(2.72, 3.6, 0.05, 2.93, 3.38);
  wall.openings.push(door);
  wall.reveal(door, [-0.3, 0], { hidden: true, tint: 45 });
  wall.face(door, -0.3, { hidden: true, tint: 40 });
  wall.box([2.72, 3.6], [2.55, 2.63], [-0.3, -0.24], { hidden: true, tint: 200 });
  for (const x of [2.72, 3.52])
    wall.box([x, x + 0.08], [0.05, 2.6], [-0.3, -0.25], { hidden: true, tint: 90 });
  wall.box([2.72, 3.6], [0.05, 0.75], [-0.3, -0.26], { hidden: true, tint: 60 });
  // The garage doors.
  for (const x of [[6.15, 8.8], [9.75, 12.4]] as Spot[]) {
    const hole = block(x, [0, 3.6]);
    wall.openings.push(hole);
    wall.reveal(hole, [-0.35, 0], { hidden: true, tint: 120 });
    wall.box(x, [0, 3.6], [-0.45, -0.35], { hidden: true, tint: 62 });
    for (let y = 0.6; y < 3.5; y += 0.6)
      wall.box(x, [y, y + 0.03], [-0.35, -0.32], { hidden: true, tint: 42 });
  }
  wall.face(block([0, DEPTH], [0, 6.4]), 0, {}, wall.openings);
  wall.box([0, DEPTH], [6.4, 6.48], [-0.35, 0.05], {});
  // The tiled hood and its ribs.
  wall.run([[0, 4.75], [0.7, 4.8], [0.75, 4.92], [0, 5.62]], [0.12, DEPTH], {});
  for (let x = 0.2; x < DEPTH; x += 0.24)
    wall.run([[0, 5.6], [0.76, 4.9], [0.79, 4.95], [0, 5.68]], [x, x + 0.1], {});
  // Signs.
  wall.box([1.95, 4.6], [4.05, 4.66], [0, 0.07], {});
  wall.box([1.8, 4.85], [5.45, 6.55], [0.3, 0.38], {});
  wall.box([6.9, 10.9], [5.3, 6.05], [0.3, 0.5], {});
  for (const x of [2, 4.6, 7.1, 10.6])
    wall.box([x, x + 0.04], [5.5, 5.95], [0, 0.3], black);
  wall.box([3.78, 4.32], [1.75, 2.6], [0, 0.03], {});
  wall.box([5.48, 6.02], [1.6, 3.1], [0, 0.04], {});
});
body(h, W, TOP, DEPTH, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
