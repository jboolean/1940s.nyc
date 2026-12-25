/** Block 538 lot 7: corner loft, two floors of stone under six of brick, fire escape on the side street. */
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';
import { block, house, maker, type Spot } from '../parts.ts';
import { at, body, corner } from '../row.ts';

const seen = (px: number, py: number): [number, number] => [0 + px / 1.1815, 0 + py / 1.1815];
const area = (...p: Spot[]) => p.map(([x, y]) => seen(x, y));
const W = 15;
const TOP = 27;
/** How far the side wall goes back. */
const D = 14;

export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00538_0007',
    start: [-34.3, 1, 37.1],
    pairs: [
      at(0, 0, 0, 531, 822),
      at(0, 27, 0, 531, -125),
      at(15, 27, 0, 840, 12),
      at(15, 0, 0, 871, 812),
    ],
    masks: [
      // The sky on either side.
      area([-20, -40], [500, -40], [472, 4], [298, 238], [296, 530], [-20, 530]),
      area([990, -40], [1000, 110], [1004, 200], [1130, 200], [1130, -40]),
      // The burnt film and the board.
      area([370, 1010], [420, 915], [470, 885], [475, 825], [510, 820], [545, 850], [594, 830], [594, 940], [565, 1010], [600, 1015], [600, 1075], [370, 1075]),
      area([600, 790], [640, 770], [688, 822], [680, 850], [630, 840]),
      area([594, 895], [662, 895], [655, 950], [594, 950]),
      area([690, 780], [745, 780], [745, 803], [690, 803]),
      // The hydrant, and the lamp on the side street.
      area([654, 950], [672, 950], [672, 988], [654, 988]),
      area([468, 722], [500, 722], [500, 825], [468, 790]),
      // The cars at the side.
      area([240, 990], [250, 930], [320, 925], [395, 930], [402, 1000], [300, 1000]),
      // The truck and the cars before the front.
      area([752, 990], [760, 935], [798, 925], [800, 888], [830, 865], [880, 850], [886, 905], [895, 905], [895, 855], [912, 855], [912, 885], [960, 858], [1130, 840], [1130, 1080], [740, 1080]),
      // The stairs of the fire escape.
      area([398, 215], [420, 160], [440, 160], [440, 185], [415, 260], [398, 285]),
      area([398, 330], [412, 262], [440, 262], [414, 360], [398, 385]),
      area([398, 440], [412, 365], [440, 365], [414, 460], [398, 490]),
      area([398, 545], [412, 470], [440, 470], [414, 560], [398, 600]),
      area([398, 660], [412, 580], [440, 585], [414, 680], [398, 705]),
      area([398, 800], [430, 795], [455, 855], [430, 858]),
    ],
    levels: [30, 255],
  },
];

const h = maker();
const { openings, box, run, reveal, face } = h;

// The three bays. Low on the wall the photo has them a little further right.
const BAYS: Spot[] = [[1.72, 4.68], [5.93, 8.88], [10.1, 12.97]];
const FLOORS: Spot[] = [[8.65, 10.95], [12.0, 14.25], [15.45, 17.45], [18.52, 20.5], [21.55, 23.7]];
const hole = (x: Spot, y: Spot, z: number, look = {}) => {
  const o = block(x, y);
  openings.push(o);
  reveal(o, [z, 0]);
  face(o, z, look);
};
for (const y of FLOORS) {
  const s = (23 - y[0]) * 0.012;
  for (const [a, b] of BAYS) hole([a + s, b + s], y, -0.22);
}
// The top floor; the photo stops short of its left end.
for (const [i, x] of ([[1.75, 4.45], [5.98, 8.6], [10.18, 12.72]] as Spot[]).entries())
  hole(x, [24.85, 26.45], -0.22, i === 2 ? {} : { borrow: [10.18 - x[0], 0] });
// The second floor, its columns left in the photo.
for (const x of [[1.98, 3.05], [3.55, 4.7], [6.28, 7.35], [7.85, 9.0], [10.52, 11.55], [12.05, 13.0]] as Spot[])
  hole(x, [5.35, 7.35], -0.2);
// The great doors: the first is clear, the others wear it below.
hole([2.05, 4.82], [0, 4.05], -0.25);
for (const x of [6.36, 10.62]) {
  const o = block([x, x + 2.74], [0, 4.05]);
  openings.push(o);
  reveal(o, [-0.25, 0], { hidden: true, tint: 60, of: 'limestone' });
  face(block([x, x + 2.74], [3.3, 4.05]), -0.25);
  face(block([x, x + 2.74], [0, 3.3]), -0.25, { borrow: [2.07 - x, 0] });
}
// The feet of the piers behind the truck and the car, after the corner pier.
box([4.84, 6.34], [0, 1.15], [0, 0.01], { borrow: [-4.6, 0] });
box([9.12, 10.6], [0, 2.85], [0, 0.01], { borrow: [-8.95, 0] });
box([13.38, W], [0, 2.85], [0, 0.01], { borrow: [-13.2, 0] });

// Their dark granite foot, plain: on the photo it has burnt spots.
for (const x of [[0, 2.03], [4.84, 6.34], [9.12, 10.6], [13.38, W]] as Spot[])
  box(x, [0, 0.86], [0, 0.03], { hidden: true, tint: 42, of: 'granite' });

face(block([0, W], [0, TOP]), 0, {}, openings);

// The courses and cornices.
run([[0, 4.72], [0.1, 4.75], [0.18, 4.9], [0.18, 5.25], [0, 5.32]], [-0.18, W]);
run([[0, 7.38], [0.14, 7.42], [0.2, 7.55], [0.42, 7.68], [0.46, 7.95], [0, 8.05]], [-0.46, W]);
run([[0, 23.7], [0.08, 23.72], [0.1, 24.35], [0.32, 24.5], [0.36, 24.72], [0, 24.82]], [-0.36, W]);
// The carved brackets of the upper cornice.
for (const x of [0.35, 1.25, 4.95, 5.6, 9.2, 9.85, 13.35, 14.35])
  run([[0, 23.95], [0.12, 24.0], [0.3, 24.35], [0.32, 24.72], [0, 24.75]], [x - 0.22, x + 0.22], x < 5 ? { borrow: [9.2 - (x < 1 || x > 4 ? x : x - 0.65), 0] } : {});
box([0, W], [TOP - 0.1, TOP + 0.05], [-0.35, 0.06], { hidden: true, tint: 120, of: 'limestone' });

const iron = { hidden: true, tint: 45, of: 'iron' as const };
corner(h, 'left', W, (wall) => {
  wall.face(block([-D, 0], [0, TOP]), 0, {}, [...wall.openings]);
  // The street floor, where the film is burnt: rusticated piers between dark openings.
  wall.box([-9.0, -1.45], [0, 3.35], [0, 0.01], { hidden: true, tint: 52, of: 'limestone' });
  for (const x of [[-9.0, -8.4], [-7.1, -6.3], [-4.7, -3.2]] as Spot[]) {
    wall.box(x, [0, 0.8], [0, 0.05], { hidden: true, tint: 42, of: 'granite' });
    for (let y = 0.84; y < 3; y += 0.5) wall.box(x, [y, y + 0.46], [0, 0.05], { hidden: true, tint: 84, of: 'limestone' });
  }
  for (const x of [[-8.4, -7.1], [-6.3, -4.7], [-3.2, -1.45]] as Spot[]) {
    wall.box(x, [0.55, 3.0], [0, 0.02], { hidden: true, tint: 34, of: 'glass' });
    wall.box(x, [0, 0.55], [0, 0.03], { hidden: true, tint: 40, of: 'wood' });
    wall.box(x, [2.3, 2.38], [0, 0.04], { hidden: true, tint: 45, of: 'wood' });
    wall.box(x, [3.0, 3.35], [0, 0.05], { hidden: true, tint: 80, of: 'limestone' });
  }
  // The courses follow the photo, which has them fall towards the back.
  const course = (a: Spot, b: Spot, out: number) =>
    wall.slab([[-D, b[0]], [0, a[0]], [0, a[1]], [-D, b[1]]], [0, out]);
  course([4.75, 5.25], [3.75, 4.12], 0.18);
  course([7.42, 8.0], [5.8, 6.2], 0.42);
  course([24.0, 24.75], [18.25, 18.85], 0.34);
  wall.box([-D, 0], [TOP - 0.1, TOP + 0.05], [-0.35, 0.06], { hidden: true, tint: 85, of: 'limestone' });

  const bar = (x: Spot, y: Spot, z: Spot) => wall.box(x, y, z, iron);
  const L = -10.4;
  const E = -6.9;
  const OUT = 1.0;
  const DECKS = [6.95, 9.95, 12.85, 15.65, 18.35, 21.2];
  for (const [i, y] of DECKS.entries()) {
    bar([L, E], [y - 0.09, y], [OUT - 0.05, OUT]);
    bar([L, E], [y - 0.06, y], [0.05, 0.1]);
    for (const x of [L, E - 0.05]) {
      bar([x, x + 0.05], [y - 0.09, y], [0, OUT]);
      wall.run([[0, y - 0.6], [0.05, y - 0.6], [OUT - 0.1, y - 0.09], [OUT - 0.18, y - 0.09], [0, y - 0.54]], [x, x + 0.04], iron);
    }
    for (let z = 0.14; z < OUT - 0.07; z += 0.1) {
      if (i && z > 0.38) {
        bar([L, -8.7], [y - 0.03, y], [z, z + 0.045]);
        bar([-7.5, E], [y - 0.03, y], [z, z + 0.045]);
      } else bar([L, E], [y - 0.03, y], [z, z + 0.045]);
    }
    for (const up of [0.42, 0.85]) {
      bar([L, E], [y + up, y + up + 0.03], [OUT - 0.03, OUT]);
      for (const x of [L, E - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.03], [0, OUT]);
    }
    for (let k = 0; k <= 5; k++) {
      const x = L + (k * (E - L - 0.03)) / 5;
      bar([x, x + 0.025], [y, y + 0.86], [OUT - 0.03, OUT]);
    }
    if (!i) continue;
    const low = DECKS[i - 1];
    for (const z of [0.42, 0.88])
      wall.slab([[-9.3, low], [-9.16, low], [-7.56, y], [-7.7, y]], [z, z + 0.03], iron);
    for (let k = 1; k < 12; k++) {
      const x = -9.3 + (1.6 * k) / 12;
      const s = low + ((y - low) * k) / 12;
      bar([x - 0.03, x + 0.17], [s - 0.03, s], [0.42, 0.9]);
    }
  }
});
body(h, W, TOP, D, 'left');

export const build = (kit: Kit) => house(kit, h, photos);
