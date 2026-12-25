/** Light masonry, two windows wide, rusticated base, iron balconies, slate mansard. */
import type { Kit, Photo } from '../page.ts';
import { arc, block, house, maker } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const W = 6.1;
const TOP = 14.7;
const seen = (px: number, py: number): [number, number] => [244 + px / 1.663, 265 + py / 1.663];
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01390_0013',
    start: [-14.8, 2.4, 17.4],
    pairs: [
      at(0, 0, 0, 328, 1087),
      at(0, 14.7, 0, 304, 335),
      at(6.1, 14.7, 0, 502, 423),
      at(6.1, 0, 0, 542, 1049),
    ],
    masks: [
      // The iron balconies.
      [seen(166, 345), seen(270, 372), seen(272, 444), seen(166, 418)],
      [seen(316, 398), seen(406, 424), seen(408, 490), seen(316, 466)],
      [seen(184, 638), seen(289, 655), seen(289, 740), seen(184, 722)],
      [seen(331, 670), seen(425, 686), seen(425, 760), seen(331, 748)],
      [seen(144, 1002), seen(476, 1014), seen(478, 1077), seen(144, 1075)],
      // The brownstone to the left, before the white flank.
      [seen(-420, -200), seen(-10, 60), seen(16, 70), seen(34, 430), seen(40, 860), seen(74, 1130), seen(106, 1205), seen(108, 1372), seen(-420, 1420)],
      // The fence.
      [seen(130, 1252), seen(290, 1252), seen(290, 1352), seen(130, 1372)],
    ],
    levels: [23, 136],
  },
];

const h = maker();
const { openings, box, slab, run, reveal, face, sash } = h;
const iron = { hidden: true, tint: 38 };

const win = (x0: number, x1: number, y0: number, y1: number, glass: number, blind: number, shade: number) => {
  const o = block([x0, x1], [y0, y1]);
  openings.push(o);
  reveal(o, [-0.2, 0], { tint: 165 });
  sash([x0, x1], [y0, y1], -0.2, { glass, wood: 42, blind, shade });
  for (const f of [0.25, 0.75]) {
    const y = y0 + (y1 - y0) * f;
    box([x0 + 0.06, x1 - 0.06], [y - 0.012, y + 0.012], [-0.19, -0.165], { tint: 48 });
  }
};

// A railing with its two returns.
const rail = (x0: number, x1: number, y: number, high: number, out: number, gap: number) => {
  for (const up of [0.06, high]) {
    box([x0, x1], [y + up - 0.03, y + up], [out - 0.03, out], iron);
    for (const x of [x0, x1 - 0.03]) box([x, x + 0.03], [y + up - 0.03, y + up], [0, out], iron);
  }
  const n = Math.round((x1 - x0) / gap);
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + (i * (x1 - x0 - 0.018)) / n;
    box([x, x + 0.018], [y, y + high], [out - 0.024, out - 0.006], iron);
  }
};
const ring = (c: number, y: number, r: number, z: number) => {
  slab([...arc(c - r, c + r, y, y + r), ...arc(c - r + 0.022, c + r - 0.022, y, y + r - 0.022).reverse()], [z - 0.02, z], iron);
  slab([...arc(c - r, c + r, y, y - r), ...arc(c - r + 0.022, c + r - 0.022, y, y - r + 0.022).reverse()], [z - 0.02, z], iron);
};

[[1.1, 2.2], [3.68, 4.78]].forEach(([x0, x1], i) => {
  win(x0, x1, 11.48, 13.25, 72, [98, 92][i], [0.45, 0.5][i]);
  win(x0 + 0.01, x1 + 0.07, 7.7, 10.03, 58, [82, 76][i], [0.45, 0.4][i]);
  win(x0 + 0.05, x1 + 0.19, 3.15, 6.13, 45, [62, 66][i], [0.4, 0.35][i]);
  for (const [y, wide] of [[11.4, 0], [7.62, 0.08]]) {
    const a = x0 - 0.12;
    const b = x1 + 0.12 + wide;
    box([a, b], [y, y + 0.08], [0, 0.33], { hidden: true, tint: 165 });
    box([a, b], [y - 0.02, y + 0.01], [0.3, 0.34], iron);
    rail(a, b, y + 0.06, 0.55, 0.33, 0.3);
    for (const x of [a + 0.02, b - 0.05]) {
      ring((x === a + 0.02 ? a : b - 0.03) + 0.015, y + 0.36, 0.1, 0.33);
      // Scrolled brackets below.
      run([[0, y - 0.26], [0.1, y - 0.28], [0.17, y - 0.2], [0.12, y - 0.12], [0.24, y], [0, y]], [x, x + 0.03], iron);
    }
  }
});

// The long balcony on its stone ledge.
run([[0, 2.74], [0.08, 2.76], [0.12, 2.88], [0.26, 2.93], [0.3, 3.0], [0.3, 3.12], [0, 3.14]], [0, W]);
rail(0.04, 5.95, 3.12, 0.78, 0.27, 0.115);
for (const x of [0.5, 2.75, 5.05]) {
  for (const s of [0, 0.44]) box([x + s, x + s + 0.03], [3.12, 3.94], [0.24, 0.28], iron);
  for (const y of [3.36, 3.65]) ring(x + 0.235, y, 0.13, 0.28);
}

// The two doors of the ground floor.
for (const [x0, x1, top] of [[1.4, 2.27, 2.33], [3.86, 4.95, 2.43]]) {
  const o = block([x0, x1], [0.08, top]);
  openings.push(o);
  reveal(o, [-0.3, 0], { tint: 135 });
  face(o, -0.3, { hidden: true, tint: 36 });
  const half = (x1 - x0) / 2;
  for (const x of [x0 + 0.08, x0 + half + 0.03])
    for (const [a, b] of [[0.25, 0.85], [0.97, 1.55], [1.67, top - 0.14]])
      box([x, x + half - 0.11], [a, b], [-0.3, -0.275], { hidden: true, tint: 46 });
}

// Low fence before the left door.
rail(0.02, 2.0, 0.02, 1.02, 0.45, 0.11);
box([0.02, 2.0], [0.84, 0.86], [0.42, 0.45], iron);

// Cornice.
run([[0, 13.62], [0.04, 13.64], [0.06, 14.3], [0.14, 14.38], [0.26, 14.5], [0.32, 14.62], [0.36, 14.8], [0, 14.86]], [0, W]);

// The slate mansard with two dormers.
const slope = (y: number) => -0.1 - ((y - 14.8) * 1.3) / 3.2;
run([[-0.1, 14.8], [-1.4, 18], [-5, 18.2], [-5, 14.7]], [0, W], { hidden: true, tint: 178 });
for (let y = 15; y < 18; y += 0.2)
  box([0, W], [y, y + 0.02], [slope(y) - 0.05, slope(y) + 0.012], { hidden: true, tint: 150 });
const wood = { hidden: true, tint: 165 };
for (const c of [1.7, 4.3]) {
  box([c - 0.58, c + 0.58], [15.2, 16.95], [-1.4, -0.24], wood);
  sash([c - 0.4, c + 0.4], [15.4, 16.75], -0.22, { glass: 95, wood: 150, blind: 145, shade: 0.4 });
  for (const s of [-1, 1]) box([c + s * 0.49 - 0.09, c + s * 0.49 + 0.09], [15.2, 16.95], [-0.24, -0.12], wood);
  box([c - 0.58, c + 0.58], [15.2, 15.4], [-0.24, -0.1], wood);
  box([c - 0.58, c + 0.58], [16.75, 16.95], [-0.24, -0.12], wood);
  run([[-1.5, 16.95], [-0.08, 16.95], [0.02, 17.07], [0.02, 17.13], [-1.5, 17.35]], [c - 0.7, c + 0.7], { hidden: true, tint: 125 });
}

face(block([0, W], [0, TOP]), 0, {}, openings);
// The flank of white brick, which stands out before the house to the left.
const D = 12;
corner(h, 'left', W, (wall) => {
  wall.face(block([-D, 0], [0, TOP]), 0, { tint: 185 });
});
body(h, W, TOP, D, 'left');

export const build = (kit: Kit) => house(kit, h, photos);
