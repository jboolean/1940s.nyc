/** 1067-30: right half of a paired brownstone, radio shop in the basement. */
import type { Kit, Photo } from '../page.ts';
import { arc, fence, house, maker, type Spot, stoop } from '../parts.ts';
import { at, body } from '../row.ts';

const W = 6.3;
const TOP = 17.2;

const seen = (px: number, py: number): [number, number] => [422 + px / 1.9255, 243 + py / 1.9255]; // from picture 3, for masks
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_01067_0030',
    start: [-4.3, 1.8, 36.3],
    pairs: [
      at(0, 0, 0, 482, 938),
      at(0, 16.9, 0, 516, 313),
      at(6.3, 16.9, 0, 737, 334),
      at(6.3, 0, 0, 718, 942),
    ],
    masks: [
      [seen(-20, -20), seen(740, -20), seen(740, 20), seen(662, 25), seen(640, 60), seen(620, 112), seen(400, 85), seen(0, 54), seen(-20, 54)],
      [seen(165, 1345), seen(185, 1300), seen(260, 1280), seen(350, 1275), seen(400, 1245), seen(470, 1235), seen(560, 1245), seen(620, 1285), seen(668, 1335), seen(660, 1380), seen(580, 1410), seen(165, 1390)],
      [seen(85, 1372), seen(730, 1405), seen(730, 1510), seen(85, 1510)],
      [seen(378, 1345), seen(416, 1308), seen(455, 1345), seen(455, 1400), seen(378, 1400)],
    ],
    levels: [29, 220],
  },
];

const h = maker();
const { openings, box, run, band, reveal, face, slab, window, sill } = h;

// Three upper floors, three windows each: [centres, foot, top, hood]
for (const [centres, foot, top, hood] of [
  [[1.07, 3.15, 5.26], 14.12, 15.65, 15.96],
  [[1.02, 3.13, 5.22], 10.96, 12.72, 13.0],
  [[0.97, 3.08, 5.2], 7.55, 9.6, 9.88],
] as const) {
  for (const c of centres) {
    window(c, 0.44, 0.08, [foot, top, top], -0.2, 120);
    for (const s of [-1, 1])
      box([c + s * 0.56 - 0.12, c + s * 0.56 + 0.12], [foot, top + 0.14], [0, 0.06], { tint: 80 });
    box([c - 0.68, c + 0.68], [top + 0.12, hood], [0, 0.07], { tint: 80 });
    box([c - 0.77, c + 0.77], [hood, hood + 0.18], [0, 0.17], { tint: 72 });
    sill(c - 0.72, c + 0.72, foot - 0.03);
  }
}

// Parlour windows.
for (const c of [3.03, 5.17]) {
  window(c, 0.48, 0.08, [3.42, 6.17, 6.17], -0.2, 110);
  for (const s of [-1, 1])
    box([c + s * 0.6 - 0.12, c + s * 0.6 + 0.12], [3.42, 6.3], [0, 0.06], { tint: 80 });
  box([c - 0.72, c + 0.72], [6.26, 6.44], [0, 0.07], { tint: 80 });
  box([c - 0.82, c + 0.82], [6.44, 6.62], [0, 0.17], { tint: 72 });
}

// The arched door under its pediment.
const DC = 0.86;
const doorway: Spot[] = [[DC - 0.7, 3.0], ...arc(DC - 0.7, DC + 0.7, 5.5, 6.22), [DC + 0.7, 3.0]];
openings.push(doorway);
reveal(doorway, [-0.45, 0]);
face(doorway, -0.45);
band([DC - 0.7, DC + 0.7], 5.5, 6.22, 0.14, [0, 0.1]);
for (const x of [-0.09, 1.82]) {
  box([x - 0.16, x + 0.16], [3.0, 6.7], [0, 0.14]);
  box([x - 0.13, x + 0.13], [5.6, 6.7], [0.14, 0.3]);
}
box([-0.3, 2.04], [6.7, 6.95], [0, 0.3]);
slab([[-0.38, 6.95], [2.12, 6.95], [2.12, 7.05], [DC, 7.45], [-0.38, 7.05]], [0, 0.35], {});

// Cornice.
run([[0, 16.4], [0.08, 16.45], [0.08, 16.95], [0, 16.95]], [0, W], {});
run([[0, 17.15], [0.45, 17.17], [0.5, 17.3], [0.62, 17.4], [0.62, 17.55], [0, 17.55]], [0, W], {});
for (let i = 0; i < 11; i += 1) {
  const x = 0.14 + i * 0.601;
  const big = i % 5 === 0;
  box([x - (big ? 0.14 : 0.08), x + (big ? 0.14 : 0.08)], [big ? 16.6 : 16.92, 17.17], [0, 0.42], {});
}
body(h, W, TOP);

// Basement: shop door, arched window, signs.
const shopDoor: Spot[] = [[2.6, 0], [2.6, 2.1], [3.5, 2.1], [3.5, 0]];
const shopWin: Spot[] = [[4.6, 0.7], ...arc(4.6, 5.75, 2.1, 2.35), [5.75, 0.7]];
for (const o of [shopDoor, shopWin]) {
  reveal(o, [-0.2, 0]);
  face(o, -0.2);
}
band([4.6, 5.75], 2.1, 2.35, 0.1, [0, 0.07], {});
box([2.04, 5.8], [2.62, 3.42], [0, 0.14]); // RADIOS-BATTERIES
box([2.32, 3.72], [2.02, 2.62], [0.02, 0.1]); // Putlock
box([3.75, 4.4], [1.05, 1.95], [0, 0.06]); // Exide

face(
  [[0, 0], [2.6, 0], [2.6, 2.1], [3.5, 2.1], [3.5, 0], [W, 0], [W, TOP], [0, TOP]],
  0,
  {},
  [...openings, shopWin]
);
const first = h.parts.length;
stoop(h, { left: 0, width: 2.05, landing: 3.0, steps: 15, run: 0.27 });
// Seen aslant and behind the car: plain stone, or the rails wear the sign.
for (const part of h.parts.slice(first))
  part.look = { ...part.look, borrow: undefined, hidden: true, tint: part.look?.tint ?? 62 };
fence(h, { from: 2.5, to: W, posts: [2.55, 3.8, 5.05, W - 0.04] });

export const build = (kit: Kit) => house(kit, h, photos);
