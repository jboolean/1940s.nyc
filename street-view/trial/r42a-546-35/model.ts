/** 707-709: tall stone loft with a two-storey base; brick side wall. */
import type { Kit } from '../page.ts';
import { block, house, maker, type Look, type Spot } from '../parts.ts';
import type { Photo } from '../projector.ts';
import { at, body, corner } from '../row.ts';

const W = 15;
const TOP = 38;
const D = 13;
const seen = (px: number, py: number): [number, number] => [249 + px / 1.4019, 0 + py / 1.4019];
const mask = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00546_0035',
    start: [56, 0.1, 25.3],
    pairs: [
      at(0, 0, 0, 309, 984),
      at(0, 38, 0, 352, 118),
      at(15, 38, 0, 529, -80),
      at(15, 0, 0, 507, 990),
    ],
    masks: [
      // the edge of the film
      mask([-100, -500], [1300, -500], [1300, 37], [-100, 37]),
      // sky on the left
      mask([-100, 30], [136, 30], [126, 330], [-100, 270]),
      // truck, cars, board
      mask([-100, 1090], [140, 1098], [178, 1145], [165, 1205], [235, 1190], [440, 1212], [1100, 1212], [1100, 1600], [-100, 1600]),
      // the two houses to the right
      mask([379, 850], [500, 808], [578, 755], [575, 520], [560, 492], [882, 332], [1100, 420], [1100, 1300], [379, 1300]),
      // the cut-off words of the painted sign
      mask([520, 30], [662, 30], [662, 108], [520, 80]),
    ],
    levels: [74, 253],
  },
];

const h = maker();
const { openings, slab, face, reveal, sash } = h;

/** The windows of each floor: foot and head at the left end, fall per metre. */
const HIGH: Spot[] = [[0.8, 2.0], [3.2, 5.05], [5.45, 7.1], [7.7, 9.35], [9.75, 11.3], [12.4, 13.7]];
const LOW: Spot[] = [[0.6, 1.95], [2.95, 4.85], [5.3, 6.8], [7.6, 9.2], [9.7, 11.2], [12.2, 13.7]];
const FLOORS: [Spot[], number, number, number][] = [
  [HIGH, 31.42, 33.65, -0.015],
  [HIGH, 27.87, 30.0, -0.018],
  [HIGH, 24.35, 26.4, -0.028],
  [HIGH, 20.55, 22.85, -0.03],
  [LOW, 17.0, 19.3, -0.035],
  [LOW, 13.1, 15.68, -0.035],
  [[LOW[0], LOW[5]], 8.78, 11.7, -0.045],
];
const SHADES = [0.45, 0, 0.3, 0.5, 0.15, 0, 0.35, 0.55, 0, 0.25, 0.5];
for (const [floor, [bays, foot, top, fall]] of FLOORS.entries())
  for (const [bay, [a, b]] of bays.entries()) {
    const o: Spot[] = [
      [a, foot + fall * a],
      [b, foot + fall * b],
      [b, top + fall * b],
      [a, top + fall * a],
    ];
    openings.push(o);
    reveal(o, [-0.3, 0], {});
    const bright = floor < 4;
    sash([a, b], [foot + fall * b, top + fall * a], -0.3, {
      glass: bright ? 62 : 40,
      wood: bright ? 88 : 58,
      blind: bright ? 165 : 78,
      shade: SHADES[(floor * 5 + bay * 3) % SHADES.length],
      clear: true,
    });
  }

// The wall, as far as the photo shows it clear.
face(
  [
    [0, 8.6], [2.9, 8.6], [2.9, 7.65], [5.1, 7.65], [5.1, 4.85], [15, 4.85],
    [15, 33.55], [11.35, 33.55], [11.35, 35.4], [7.3, 35.4], [7.3, 38], [0, 38],
  ],
  0,
  {},
  openings
);
/** What it does not show wears a like part of this front. */
const patch = (x: Spot, y: Spot, borrow: Spot) => face(block(x, y), 0, { borrow });
// Above the edge of the film.
patch([11.35, 15], [33.55, 38], [-11.35, 0]);
patch([7.3, 11.35], [35.4, 38], [-4.2, 0]);
// Behind truck and cars: columns, piers and doors run on down.
for (let k = 0; k < 4; k++) {
  const step = 4.85 / 4;
  patch([5.1, 15], [4.85 - step * (k + 1), 4.85 - step * k], [0, step * (k + 1)]);
}
for (let k = 0; k < 3; k++)
  patch([2.9, 5.1], [7.65 - 2.55 * (k + 1), 7.65 - 2.55 * k], [0, 2.55 * (k + 1)]);
// The left portal is the twin of the right one.
patch([0, 2.9], [5.4, 8.6], [11.65, -0.55]);
for (let k = 0; k < 5; k++) {
  const foot = 5.4 - 1.08 * (k + 1);
  patch([0, 2.9], [foot, foot + 1.08], [11.65, 4.85 - foot]);
}

/** A cornice that falls with the lines of the photo. */
const course = (x: Spot, foot: number, top: number, fall: number, out: number, look: Look = {}) => {
  const strip = (y0: number, y1: number, z: number) =>
    slab(
      [
        [x[0], y0 + fall * x[0]],
        [x[1], y0 + fall * x[1]],
        [x[1], y1 + fall * x[1]],
        [x[0], y1 + fall * x[0]],
      ],
      [0, z],
      look
    );
  const middle = (foot + top) / 2;
  strip(foot, middle, out * 0.55);
  strip(middle, top, out);
};
course([0, W], 12.05, 12.72, -0.043, 0.6);
course([0, W], 15.85, 16.5, -0.035, 0.4);
course([0, W], 19.7, 20.25, -0.028, 0.25);
course([0, W], 22.92, 23.85, -0.022, 0.4);
course([0, 3.3], 33.7, 34.8, -0.012, 0.4);
course([11.4, W], 33.7, 34.8, -0.012, 0.4, { borrow: [-11.4, 0] });
course([3.3, 11.4], 33.6, 34.9, -0.012, 0.65);
course([0, 7], 37.1, 38.1, 0, 0.6);
course([7, 14], 37.1, 38.1, 0, 0.6, { borrow: [-7, 0] });
course([14, W], 37.1, 38.1, 0, 0.6, { borrow: [-14, 0] });
// Hood over the door on the right, and its twin.
course([10.95, 14.9], 8.3, 8.6, -0.04, 0.3);

corner(h, 'right', W, (wall) => {
  wall.face(block([0, D], [0, TOP]), 0, {}, wall.openings);
});
body(h, W, TOP, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
