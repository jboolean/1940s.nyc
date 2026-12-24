import type { Kit, Photo } from '../page.ts';
import { block, house, maker } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 10.1;
const TOP = 12.5;

const seen = (px: number, py: number): [number, number] => [362 + px / 2.1645, 405 + py / 2.1645];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01905_0002',
    start: [27, 2.7, 29.7],
    pairs: [
      at(0, 0, 0, 422, 1000),
      at(0, 12.5, 0, 422, 540),
      at(10.1, 12.5, 0, 747, 475),
      at(10.1, 0, 0, 752, 1018),
    ],
    masks: [
      [seen(0, 0), seen(1002, 0), seen(1002, 80), seen(808, 118), seen(825, 148), seen(600, 190), seen(452, 222), seen(450, 209), seen(125, 288), seen(135, 310), seen(0, 338)],
      [seen(80, 1375), seen(140, 1305), seen(200, 1295), seen(300, 1270), seen(330, 1232), seen(400, 1213), seen(560, 1222), seen(645, 1275), seen(705, 1310), seen(765, 1420), seen(690, 1440), seen(90, 1420)],
      [seen(0, 1425), seen(270, 1425), seen(315, 1362), seen(360, 1428), seen(610, 1430), seen(610, 1500), seen(0, 1500)],
    ],
    levels: [13, 197],
  },
];

const h = maker();
const { openings, box, run, reveal, face, window, sill } = h;

// Upper two floors: x0, x1, foot, top, hood x0, x1
for (const [x0, x1, foot, top, a, b] of [
  [1.05, 2.0, 9.05, 10.75, 0.6, 2.3],
  [3.07, 4.05, 9.0, 10.8, 2.65, 4.35],
  [6.08, 7.1, 9.05, 10.85, 5.8, 7.3],
  [7.87, 8.93, 9.1, 10.9, 7.6, 9.15],
  [1.02, 1.97, 6.0, 7.85, 0.5, 2.25],
  [3.07, 4.06, 6.0, 7.9, 2.65, 4.35],
  [6.1, 7.1, 6.0, 7.98, 5.8, 7.3],
  [7.9, 8.96, 6.0, 8.03, 7.6, 9.15],
] as const) {
  window((x0 + x1) / 2, (x1 - x0) / 2, 0.08, [foot, top, top], -0.18, 110);
  box([a, b], [top + 0.27, top + 0.47], [0, 0.2], {});
  box([a + 0.2, b - 0.2], [top + 0.08, top + 0.27], [0, 0.07], {});
  sill(x0 - 0.1, x1 + 0.1, foot - 0.02);
}
// Sill course and the two cornices.
box([0, W], [8.82, 8.95], [0, 0.09], {});
box([0, 4.9], [11.72, 11.86], [0, 0.14], {});
box([0, 4.9], [12.36, 12.55], [0, 0.3], {});
box([4.9, W], [11.68, 11.8], [0, 0.12], {});
box([4.9, W], [12.25, 12.45], [0, 0.3], {});

// Furrier bay, 1 m out.
const big = [
  block([4.68, 6.37], [3.08, 5.31]),
  block([6.56, 8.34], [3.08, 5.31]),
  block([8.66, 9.66], [3.12, 5.31]),
];
face(block([4.47, W], [2.45, 5.95]), 1, {}, big);
for (const hole of big) {
  reveal(hole, [0.85, 1], {});
  face(hole, 0.85, {});
}
box([W - 0.08, W], [2.45, 5.95], [0, 0.99], {});
box([4.47, 4.55], [2.45, 5.95], [0, 0.99], {});
box([4.47, W], [5.85, 6.0], [0, 1.08], {});
box([4.47, W], [2.45, 2.62], [0, 1.06], {});
box([4.47, W], [2.92, 3.02], [1, 1.07], {});
// Roof railing.
box([5.7, W], [6.66, 6.7], [0.95, 0.99], { tint: 40 });
for (let x = 5.72; x < W; x += 0.62)
  box([x, x + 0.03], [6.0, 6.68], [0.955, 0.985], { tint: 40 });

// Real estate office, slightly out.
const office = [block([0.38, 2.1], [3.05, 5.35]), block([2.28, 3.92], [3.05, 5.35])];
face(block([0, 4.47], [2.45, 5.95]), 0.35, {}, office);
for (const hole of office) {
  reveal(hole, [0.2, 0.35], {});
  face(hole, 0.2, {});
}
box([0, 4.47], [5.9, 6.0], [0, 0.42], {});
box([0.2, 3.45], [5.47, 5.95], [0.35, 0.45], {});
box([0, 4.47], [2.55, 2.85], [0.35, 0.48], {});

// Ground floor: left shop with its awning, open entrance, tailor.
const left = block([0.4, 3.2], [0.3, 2.1]);
face(block([0, 3.45], [0, 2.45]), 0.35, {}, [left]);
reveal(left, [0.1, 0.35], {});
face(left, 0.1, {});
box([0, 0.08], [0, 2.45], [0, 0.34], {});
box([3.37, 3.45], [0, 2.45], [0, 0.34], {});
run([[0.35, 2.45], [0.95, 2.2], [0.95, 2.08], [0.9, 2.08], [0.9, 2.17], [0.35, 2.38]], [0, 3.4], {});

const door = block([3.45, 6.65], [0, 2.45]);
reveal(door, [-0.6, 0], { tint: 40 });
face(door, -0.6, {});

const shop = block([7.0, 9.45], [0.35, 2.0]);
face(block([6.65, W], [0, 2.45]), 0.8, {}, [shop]);
reveal(shop, [0.6, 0.8], {});
face(shop, 0.6, {});
box([6.65, 6.73], [0, 2.45], [0, 0.79], {});
box([W - 0.08, W], [0, 2.45], [0, 0.79], {});
box([6.65, 9.55], [2.15, 2.4], [0.8, 0.95], {});

face(block([0, W], [0, TOP]), 0, {}, [...openings, door]);
body(h, W, TOP);

export const build = (kit: Kit) => house(kit, h, photos);
