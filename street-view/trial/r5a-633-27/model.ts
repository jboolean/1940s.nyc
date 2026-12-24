/**
 * Block 633 lot 27: an ornate tenement of six floors over a rusticated base,
 * arched fourth floor, central fire escape, bracketed cornice.
 */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { arched, block, house, maker, type Spot } from '../parts.ts';
import { at, body } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [283 + px / 1.54, 339 + py / 1.54];

const W = 7.6;
const TOP = 21;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00633_0027',
    start: [36.8, 1.6, 18.8],
    pairs: [
      at(0, 0, 0, 343, 1222),
      at(0, 21, 0, 363, 511),
      at(7.6, 21, 0, 496, 409),
      at(7.6, 0, 0, 494, 1233),
    ],
    masks: [
      // The fire stairs and the hanging ladder, modelled in iron.
      [seen(188, 330), seen(214, 336), seen(158, 535), seen(134, 528)],
      [seen(206, 478), seen(232, 486), seen(154, 705), seen(130, 696)],
      [seen(190, 688), seen(214, 694), seen(140, 885), seen(118, 878)],
      [seen(146, 935), seen(172, 935), seen(170, 1085), seen(144, 1085)],
      // The sky.
      [seen(-20, -20), seen(440, -20), seen(440, 20), seen(330, 75), seen(300, 68), seen(258, 92), seen(225, 87), seen(140, 170), seen(105, 235), seen(100, 130), seen(40, 195), seen(-20, 240)],
      // The board.
      [seen(84, 1390), seen(420, 1388), seen(420, 1462), seen(86, 1458)],
      // The car.
      [seen(-5, 1288), seen(55, 1295), seen(82, 1370), seen(80, 1450), seen(-5, 1460)],
    ],
  },
];

const h = maker();
const { openings, box, reveal, face, run, slab, band, sash, sill } = h;

/** A window with its own glass: blinds and shade differ from one to the next. */
const glaze = (x: number, half: number, foot: number, spring: number, top: number, blind: number, shade: number) => {
  const way = top > spring ? arched(x - half, x + half, foot, spring, top) : block([x - half, x + half], [foot, top]);
  openings.push(way);
  reveal(way, [-0.22, 0]);
  sash([x - half, x + half], [foot, top], -0.22, { glass: 60, wood: 95, blind, shade });
};

const BAYS = [1.4, 3.1, 4.75, 6.5];
const HALF = 0.47;
// Second, third, fifth and sixth floors: foot, head, then blind and shade of each bay.
const FLOORS: [number, number, [number, number][]][] = [
  [5.0, 7.0, [[120, 0.2], [210, 0.55], [190, 0.35], [130, 0.4]]],
  [8.4, 10.3, [[180, 0.3], [220, 0.8], [215, 0.6], [200, 0.45]]],
  [15.0, 16.55, [[190, 0.6], [200, 0.7], [220, 0.8], [215, 0.55]]],
  [17.95, 19.7, [[205, 0.75], [210, 0.6], [225, 0.7], [225, 0.55]]],
];
for (const x of BAYS) {
  const i = BAYS.indexOf(x);
  for (const [foot, top, glass] of FLOORS) {
    glaze(x, HALF, foot, top, top, ...glass[i]);
    box([x - 0.6, x + 0.6], [top + 0.05, top + 0.32], [0, 0.12]);
    sill(x - 0.56, x + 0.56, foot);
  }
  // Fourth floor: round arches with carved bands.
  const heads: [number, number][] = [[170, 0.4], [215, 0.7], [225, 0.75], [190, 0.35]];
  glaze(x, 0.5, 11.45, 12.9, 13.4, ...heads[i]);
  band([x - 0.5, x + 0.5], 12.9, 13.4, 0.26, [0, 0.14]);
  sill(x - 0.56, x + 0.56, 11.45);
}
// Carved panels under the outer arches, and the bowed balconies over them.
for (const x of [1.15, 6.5]) {
  box([x - 0.5, x + 0.5], [10.7, 11.3], [0, 0.07]);
  box([x - 0.95, x + 0.95], [14.45, 14.65], [0, 0.3]);
  box([x - 0.9, x + 0.9], [14.65, 14.85], [0, 0.42]);
  // The ribbed aprons of the top floor.
  box([x - 0.65, x + 0.65], [17.6, 17.95], [0, 0.14]);
}
// Pilasters and their capitals.
for (const x of [0.28, 2.25, 3.95, 5.6, 7.32]) {
  box([x - 0.2, x + 0.2], [17.5, 20.1], [0, 0.1]);
  box([x - 0.26, x + 0.26], [19.8, 20.1], [0, 0.16]);
  box([x - 0.2, x + 0.2], [11.0, 12.6], [0, 0.1]);
  box([x - 0.27, x + 0.27], [12.6, 12.95], [0, 0.18]);
}
// The courses.
box([0, W], [20.15, 20.35], [0, 0.14]);
box([0, W], [17.2, 17.45], [0, 0.14]);
box([0, W], [10.55, 10.7], [0, 0.1]);
box([0, W], [7.85, 8.15], [0, 0.18]);
box([0, W], [4.4, 4.75], [0, 0.25]);
for (const x of [1.35, 6.2]) box([x - 0.22, x + 0.22], [3.85, 4.4], [0, 0.35]);
box([0, W], [1.2, 1.4], [0, 0.1]);

// The ground floor.
for (const [x, blind, shade] of [[1.5, 210, 0.55], [6.2, 150, 0.7]]) {
  glaze(x, 0.56, 1.4, 3.45, 3.45, blind, shade);
  box([x - 0.7, x + 0.7], [3.5, 3.8], [0, 0.07]);
}
const LANDING = 0.95;
const way = block([3.0, 4.6], [LANDING, 3.75]);
openings.push(way);
reveal(way, [-0.7, 0]);
face(way, -0.7, {});
box([3.0, 4.6], [3.0, 3.1], [-0.7, -0.62], { tint: 80 });
box([3.76, 3.84], [LANDING, 3.0], [-0.7, -0.64], { tint: 70 });
// Carved columns and the hood.
for (const x of [2.7, 4.9]) {
  box([x - 0.14, x + 0.14], [LANDING, 3.75], [0, 0.35]);
  box([x - 0.2, x + 0.2], [LANDING, LANDING + 0.35], [0, 0.4]);
  box([x - 0.2, x + 0.2], [3.45, 3.75], [0, 0.42]);
}
box([2.45, 5.15], [3.75, 4.15], [0, 0.45]);
box([2.35, 5.25], [4.15, 4.4], [0, 0.65]);

face(block([0, W], [0, TOP]), 0, {}, openings);

// The cornice.
run([[0, 21], [0.6, 21.05], [0.65, 21.35], [0.85, 21.55], [0.9, 21.85], [0, 21.95]], [0, W]);
box([0, W], [20.7, 21], [0, 0.15]);
for (const x of [0.15, 1.95, 3.8, 5.65, 7.45])
  run([[0, 20.35], [0.2, 20.4], [0.3, 20.8], [0.7, 21.1], [0.72, 21.5], [0, 21.5]], [x - 0.13, x + 0.13]);

// The fire escape.
const LEFT = 0.15;
const RIGHT = 5.4;
const OUT = 1.0;
const iron = { tint: 55 };
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const DECKS = [4.85, 8.2, 11.35, 14.6, 17.6];
for (const [floor, y] of DECKS.entries()) {
  bar([LEFT, RIGHT], [y - 0.09, y], [OUT - 0.05, OUT]);
  for (const x of [LEFT, RIGHT - 0.05]) bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
  for (let z = 0.15; z < OUT - 0.08; z += 0.14) bar([LEFT, RIGHT], [y - 0.03, y], [z, z + 0.04]);
  bar([LEFT, RIGHT], [y + 0.9, y + 0.93], [OUT - 0.03, OUT]);
  for (let x = LEFT; x < RIGHT; x += 0.17) bar([x, x + 0.018], [y, y + 0.9], [OUT - 0.02, OUT]);
  for (const x of [LEFT, RIGHT - 0.03]) bar([x, x + 0.03], [y + 0.9, y + 0.93], [0, OUT]);
  if (floor === 0) continue;
  const low = DECKS[floor - 1];
  const from = 1.1;
  const to = 2.9;
  for (const z of [0.4, 0.85])
    slab([[from, low], [from + 0.1, low], [to + 0.1, y], [to, y]], [z, z + 0.03], iron);
  for (let i = 1; i < 12; i++) {
    const x = from + ((to - from) * i) / 12;
    const step = low + ((y - low) * i) / 12;
    bar([x - 0.05, x + 0.13], [step - 0.03, step], [0.4, 0.88]);
  }
}
// The hanging ladder.
for (const x of [1.85, 2.45]) bar([x, x + 0.04], [4.5, 8.6], [OUT + 0.02, OUT + 0.06]);
for (let y = 4.6; y < 8.5; y += 0.3) bar([1.85, 2.49], [y, y + 0.025], [OUT + 0.02, OUT + 0.05]);

// The stoop, its rails and the yard fence.
const STAIRS: Spot = [2.8, 4.8];
box(STAIRS, [0, LANDING], [0, 0.6]);
for (let i = 1; i < 5; i++)
  box(STAIRS, [0, LANDING - i * 0.19], [0.6 + (i - 1) * 0.28, 0.6 + i * 0.28]);
for (const x of STAIRS) {
  run([[0.5, 1.85], [0.55, 1.9], [1.75, 1.05], [1.75, 0.99]], [x - 0.03, x + 0.03], iron);
  for (let z = 0.3; z < 1.7; z += 0.28)
    bar([x - 0.012, x + 0.012], [0, z < 0.6 ? 1.85 : 1.88 - (z - 0.55) * 0.7], [z, z + 0.024]);
  bar([x - 0.08, x + 0.08], [0, 1.2], [1.72, 1.88]);
}
for (const [a, b] of [[0, 2.7], [4.9, W]]) {
  bar([a, b], [0.75, 0.8], [1.75, 1.8]);
  for (let x = a + 0.05; x < b; x += 0.16) bar([x, x + 0.03], [0, 0.85], [1.76, 1.79]);
}

body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
