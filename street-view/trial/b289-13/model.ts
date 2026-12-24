/**
 * 29 Bowery (block 289 lot 13) in 1940, at the corner of Bayard Street: three
 * brick floors under a pitched roof. Its gable on Bayard Street carries two
 * chimneys and the painted Edelbrau Beer and Adam Hats; behind it stands a
 * lower wing. One shop front runs round the corner under a deep cornice.
 */
import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Vector3,
} from 'three';
import { balcony, bar, place, plane, sash, shot } from '../b289-10/row.ts';
import type { Kit } from '../page.ts';
import { block, house, maker, type Spot } from '../parts.ts';

const W = 8;
/** Length of the front on Bayard Street, and of its house with the gable. */
const LONG = 22.21;
const GABLE = 14.1;
/** Bayard Street leaves the corner at a little more than a right angle. */
const LEAN = 0.075;
const EAVE = 12.74;

/** Hides a rope or a wire: a narrow band along these places in a photo. */
const strip = (along: [number, number][], half = 3): [number, number][] => [
  ...along.map(([u, v]): [number, number] => [u, v - half]),
  ...along.toReversed().map(([u, v]): [number, number] => [u, v + half]),
];

export const photos = [
  shot('0013', 0, [
    strip([
      [55, 897],
      [100, 895],
      [140, 901],
      [280, 905],
      [400, 898],
    ]),
    strip([
      [30, 914],
      [120, 917],
      [190, 926],
      [260, 931],
      [340, 927],
      [400, 919],
    ]),
    // The balcony of number 27.
    [
      [488, 458],
      [535, 455],
      [560, 520],
      [560, 612],
      [500, 520],
      [487, 502],
    ],
  ]),
  shot('0011', 0, [
    [
      [378, 436],
      [412, 432],
      [440, 500],
      [440, 600],
      [392, 520],
      [378, 482],
    ],
    [
      [292, 775],
      [340, 795],
      [399, 822],
      [399, 990],
      [288, 990],
    ],
    // The light smear of somebody who moved.
    [
      [150, 830],
      [262, 830],
      [262, 930],
      [150, 930],
    ],
  ]),
  shot('0012', 0, [
    strip([
      [0, 903],
      [50, 897],
      [100, 901],
      [210, 905],
      [300, 904],
      [390, 900],
    ]),
    strip([
      [0, 921],
      [60, 914],
      [130, 921],
      [200, 928],
      [270, 928],
      [390, 920],
    ]),
    // The men at the shop on the Bowery; the other photo sees more of it.
    [
      [392, 770],
      [430, 785],
      [480, 806],
      [480, 960],
      [392, 960],
    ],
    [
      [452, 458],
      [500, 455],
      [530, 520],
      [530, 612],
      [470, 520],
      [452, 502],
    ],
  ]),
  shot('0015', 0),
];

const h = maker();

// --- The Bowery front.
{
  const { box, face, run, reveal, slab } = h;
  const bays: Spot[] = [
    [1.0, 2.22],
    [3.33, 4.46],
    [5.57, 6.72],
  ];
  const openings = [
    [5.2, 7.46],
    [8.85, 10.95],
  ].flatMap((y) =>
    bays.map((x) => sash(h, { x, y: y as Spot, look: { tint: 90 } }))
  );
  face(block([0, W], [4.4, 12.2]), 0, { tint: 104 }, openings);
  run(
    [
      [0, 11.86],
      [0.06, 11.88],
      [0.08, 12.0],
      [0.05, 12.05],
      [0.05, 12.2],
      [0.18, 12.28],
      [0.2, 12.4],
      [0.36, 12.48],
      [0.38, 12.66],
      [0, EAVE + 0.04],
    ],
    [0.28, W],
    { tint: 72, sky: 170 }
  );
  plane(
    h,
    [
      [W, 0, 0],
      [W, 12.7, 0],
      [W, 12.7, -GABLE],
      [W, 0, -GABLE],
    ],
    [1, 0, 0],
    { hidden: true, tint: 96 }
  );
  // Shop: a panel, the folding gate before the door, a panel.
  const HEAD = 3.18;
  const GATE: Spot = [2.72, 4.98];
  face(block([0, W], [HEAD + 0.12, 4.35]), 0, { tint: 46 });
  run(
    [
      [0, HEAD],
      [0.07, HEAD + 0.01],
      [0.1, HEAD + 0.1],
      [0, HEAD + 0.14],
    ],
    [0, W],
    { tint: 44 }
  );
  for (const [x0, x1] of [
    [0.3, GATE[0]],
    [GATE[1], 7.7],
  ] as Spot[]) {
    face(block([x0, x1], [0.7, HEAD]), -0.02, { tint: 72 });
    box([x0, x1], [2.72, HEAD], [-0.02, 0.02], { tint: 110 });
    box([x0, x1], [0, 0.66], [-0.3, 0.02], { tint: 88 });
    run(
      [
        [0, 0.64],
        [0.07, 0.65],
        [0.08, 0.71],
        [0, 0.74],
      ],
      [x0, x1],
      { tint: 150 }
    );
  }
  box([0, 0.3], [0, HEAD], [-0.3, 0.03], { tint: 150 });
  box([7.7, W - 0.03], [0, HEAD], [-0.3, 0.05], { tint: 60 });
  reveal(block(GATE, [0.05, HEAD]).reverse(), [-0.7, -0.02], {
    hidden: true,
    tint: 40,
  });
  face(block(GATE, [0.05, HEAD]), -0.7, { hidden: true, tint: 24 });
  slab(
    block([3.25, 4.45], [0.12, 2.4]),
    [-0.7, -0.64],
    { hidden: true, tint: 44 },
    [block([3.42, 4.28], [0.9, 2.25])]
  );
  box(GATE, [0, 0.08], [-0.7, 0.02], { hidden: true, tint: 104 });
  const iron = { hidden: true, tint: 62 };
  for (const y of [0.12, 1.3, 2.62])
    box(GATE, [y, y + 0.03], [-0.13, -0.1], iron);
  const SPLIT = 18;
  for (let i = 0; i <= SPLIT; i += 1) {
    const x = GATE[0] + ((GATE[1] - GATE[0]) * i) / SPLIT;
    box([x - 0.009, x + 0.009], [0.08, 2.66], [-0.125, -0.105], iron);
    if (i === SPLIT) continue;
    const next = GATE[0] + ((GATE[1] - GATE[0]) * (i + 1)) / SPLIT;
    for (let y = 0.12; y < 2.5; y += 0.42) {
      bar(h, [x, y, -0.1], [next, y + 0.21, -0.1], 0.01, iron);
      bar(h, [next, y + 0.21, -0.1], [x, y + 0.42, -0.1], 0.01, iron);
    }
  }
}

// --- Bayard Street, drawn from its far end to the corner.
const b = maker();
/** A place so far from the corner, or a span of such places. */
const at = (t: number) => LONG - t;
const span = (near: number, far: number): Spot => [at(far), at(near)];
{
  const { box, face, run, slab, reveal } = b;
  const holes: Spot[][] = [];
  const open = (near: number, far: number, y: Spot, look = {}) =>
    holes.push(sash(b, { x: span(near, far), y, look: { tint: 96, ...look } }));
  open(0.94, 2.12, [5.22, 7.48]);
  open(4.7, 5.9, [5.18, 7.47]);
  open(6.75, 7.8, [5.18, 7.47]);
  open(8.7, 9.85, [5.18, 7.47]);
  open(12.6, 13.7, [5.18, 7.47]);
  open(4.72, 5.88, [9.1, 11]);
  open(6.55, 7.65, [9.1, 11]);
  open(8.8, 9.8, [9.1, 11]);
  for (const near of [15.6, 18.15, 20.6]) open(near, near + 1.12, [5.2, 7.46]);
  // The painted window behind the beer sign is walled up.
  const walled = block(span(0.94, 2.12), [8.95, 10.95]).reverse();
  holes.push(walled);
  reveal(walled, [-0.07, 0], { tint: 110 });
  face(walled, -0.07, { tint: 130 });
  b.box(span(0.82, 2.24), [8.84, 8.95], [-0.07, 0.07], { tint: 90 });

  // In the gable a round window between two halves of a fan.
  const fan = (near: number, far: number, isLeft: boolean) => {
    const [x0, x1] = span(near, far);
    const [foot, top] = [12.42, 13.9];
    const curve = Array.from({ length: 9 }, (_, i): Spot => {
      const turn = (Math.PI / 2) * (i / 8);
      return isLeft
        ? [
            x1 - (x1 - x0) * Math.sin(turn),
            foot + (top - foot) * Math.cos(turn),
          ]
        : [
            x0 + (x1 - x0) * Math.cos(turn),
            foot + (top - foot) * Math.sin(turn),
          ];
    });
    return isLeft
      ? ([[x1, foot], ...curve] as Spot[])
      : ([[x0, foot], ...curve] as Spot[]);
  };
  const [mid0, mid1] = span(6.55, 7.6);
  const middle: Spot[] = [
    [mid1, 12.42],
    [mid0, 12.42],
    ...Array.from({ length: 13 }, (_, i): Spot => {
      const turn = Math.PI * (1 - i / 12);
      return [
        (mid0 + mid1) / 2 + ((mid1 - mid0) / 2) * Math.cos(turn),
        14.05 + ((mid1 - mid0) / 2) * Math.sin(turn),
      ];
    }),
  ];
  for (const hole of [fan(4.72, 5.85, false), fan(8.5, 9.65, true), middle]) {
    holes.push(hole);
    // Turned the way round that makes its sides look inward.
    const area = hole.reduce((sum, [x, y], i) => {
      const [u, v] = hole[(i + 1) % hole.length]!;
      return sum + x * v - u * y;
    }, 0);
    reveal(area > 0 ? hole.toReversed() : hole, [-0.16, 0], { tint: 56 });
    face(hole, -0.16, { tint: 110 });
  }
  for (const [near, far] of [
    [4.65, 5.95],
    [6.45, 7.7],
    [8.4, 9.75],
  ] as Spot[])
    box(span(near, far), [12.3, 12.42], [-0.1, 0.08], { tint: 96 });

  const wall: Spot[] = [
    [0, 4.4],
    [LONG, 4.4],
    [LONG, 12.95],
    [at(0.42), 12.95],
    [at(2.6), 14.88],
    [at(2.6), 17.1],
    [at(11.6), 17.1],
    [at(11.6), 14.8],
    [at(GABLE), 12.9],
    [at(GABLE), 8.75],
    [0, 8.75],
  ];
  face(wall, 0, { tint: 112 }, holes);
  // The edge of the gable: a coping, and the back of the wall that rises.
  const ridge = wall.slice(2, 9);
  ridge.forEach(([x, y], i) => {
    const next = ridge[i + 1];
    if (!next) return;
    const long = Math.hypot(next[0] - x, next[1] - y);
    const n: Spot = [
      ((next[1] - y) / long) * 0.06,
      (-(next[0] - x) / long) * 0.06,
    ];
    slab(
      [[x, y], [x + n[0], y + n[1]], [next[0] + n[0], next[1] + n[1]], next],
      [-0.36, 0.05],
      { hidden: true, tint: 104 }
    );
  });
  const unseen = { hidden: true, tint: 100 };
  plane(
    b,
    [
      [at(2.6), 14.5, -0.35],
      [at(2.6), 17.1, -0.35],
      [at(11.6), 17.1, -0.35],
      [at(11.6), 14.5, -0.35],
    ],
    [0, 0, -1],
    unseen
  );
  for (const [near, far] of [
    [2.15, 4],
    [9.7, 11.6],
  ] as Spot[]) {
    box(span(near, far), [14.8, 18.05], [-1.5, 0.04], {
      tint: 104,
      sky: 190,
    });
    box([at(far) - 0.06, at(near) + 0.06], [17.9, 18.12], [-1.56, 0.1], {
      hidden: true,
      tint: 78,
    });
  }
  // Between the ends of the wing's own cornice.
  run(
    [
      [0, 8.3],
      [0.08, 8.34],
      [0.1, 8.5],
      [0.3, 8.62],
      [0.34, 8.82],
      [0, 8.95],
    ],
    [0, at(GABLE + 0.1)],
    { tint: 84 }
  );
  for (let x = 0.3; x < at(GABLE + 0.3); x += 0.62)
    box([x, x + 0.12], [8.36, 8.6], [0.06, 0.24], { tint: 70 });
  // The roof: two slopes behind the gable, and that of the wing.
  const roof = { hidden: true, tint: 66 };
  const rise: Spot[] = [
    [at(0.1), 12.6],
    [at(2.6), 14.7],
    [at(6.8), 16.6],
    [at(11.6), 14.7],
    [at(GABLE), 12.6],
  ];
  rise.forEach(([x, y], i) => {
    const next = rise[i + 1];
    if (next)
      plane(
        b,
        [
          [x, y, -0.05],
          [next[0], next[1], -0.05],
          [next[0], next[1], -W],
          [x, y, -W],
        ],
        [0, 1, 0],
        roof
      );
  });
  plane(
    b,
    rise.map(([x, y]) => [x, y, -W]),
    [0, 0, -1],
    unseen
  );
  const wing = at(GABLE);
  plane(
    b,
    [
      [0, 8.7, 0],
      [wing, 8.7, 0],
      [wing, 8.7, -W],
      [0, 8.7, -W],
    ],
    [0, 1, 0],
    roof
  );
  for (const [x, foot, top] of [
    [0, 0, 8.72],
    [wing, 8.7, 12.7],
  ] as [number, number, number][])
    plane(
      b,
      [
        [x, foot, 0],
        [x, top, 0],
        [x, top, -W],
        [x, foot, -W],
      ],
      [-1, 0, 0],
      unseen
    );

  // Shop windows: posts, a low wall, panels over the glass.
  const HEAD = 3.24;
  const SILL = 0.92;
  face(block([0, LONG], [HEAD, 4.4]), -0.05, { tint: 96 });
  run(
    [
      [-0.05, HEAD],
      [0.05, HEAD + 0.01],
      [0.08, HEAD + 0.1],
      [-0.05, HEAD + 0.14],
    ],
    [0, LONG],
    { tint: 170 }
  );
  const posts = [0.02, 1.95, 4.5, 6.5, 11.6, 14.3, 16.9, 19.5, 21.95];
  for (const [i, t] of posts.entries()) {
    const wide = i < 2 ? 0.36 : i === 2 ? 0.08 : 0.2;
    box(span(t, Math.min(LONG, t + wide)), [SILL, HEAD], [-0.2, 0.03], {
      tint: 170,
    });
    if (i !== 2 && i !== 3)
      box(
        span(t, Math.min(LONG, t + 0.12)),
        [HEAD + 0.1, 4.05],
        [-0.05, 0.02],
        {
          tint: 170,
        }
      );
  }
  // Two house doors break the row of windows.
  const doors: Spot[] = [
    [6.72, 7.5],
    [11.8, 12.65],
  ];
  const glazed: Spot[] = [
    [0.02, 6.72],
    [7.5, 11.8],
    [12.65, LONG],
  ];
  for (const [near, far] of glazed) {
    face(block(span(near, far), [SILL, HEAD]), -0.1, { tint: 74 });
    box(span(near, far), [0, SILL - 0.06], [-0.4, 0.02], { tint: 150 });
    box(span(near, far), [SILL - 0.06, SILL + 0.02], [-0.2, 0.07], {
      tint: 190,
    });
    box(span(near, far), [2.82, 2.9], [-0.1, -0.03], { tint: 160 });
  }
  for (const [near, far] of doors) {
    const x = span(near, far);
    reveal(block(x, [0.12, HEAD]).reverse(), [-0.4, 0.01], {
      hidden: true,
      tint: 60,
    });
    face(block(x, [0.1, HEAD]), -0.4, { hidden: true, tint: 40 });
    slab(
      block([x[0] + 0.05, x[1] - 0.05], [0.1, 2.4]),
      [-0.4, -0.35],
      { hidden: true, tint: 70 },
      [block([x[0] + 0.2, x[1] - 0.2], [1, 2.25])]
    );
    box(x, [2.44, 2.52], [-0.4, -0.31], { hidden: true, tint: 80 });
    box([x[0] - 0.02, x[1] + 0.02], [0, 0.12], [-0.42, 0.1], {
      hidden: true,
      tint: 130,
    });
  }
  box(span(0.02, 0.38), [3.34, 3.8], [0.0, 0.16], { tint: 205 });

  // The iron balconies on the third floor and before the gable's windows.
  balcony(b, { x: span(4.5, 10), y: 9.0, out: 0.85, rail: 1 });
  balcony(b, { x: span(6.4, 10), y: 12.2, out: 0.8, rail: 0.85 });
}
place(
  h,
  b,
  new Matrix4()
    .makeBasis(
      // Lengths are counted along the street line of the map.
      new Vector3(LEAN, 0, 1),
      new Vector3(0, 1, 0),
      new Vector3(-1, 0, LEAN).normalize()
    )
    .setPosition(-LEAN * LONG, 0, -LONG)
);

// The cornice of the shop, round the corner; its ends are cut at the walls.
const shelf: Spot[] = [
  [-0.05, 4.0],
  [0.2, 4.02],
  [0.28, 4.08],
  [0.3, 4.16],
  [0.22, 4.24],
  [0.22, 4.46],
  [0.3, 4.52],
  [0.58, 4.55],
  [0.6, 4.62],
  [0.66, 4.68],
  [0.68, 4.76],
  [-0.05, 4.9],
];
{
  /** The profile at a corner: every point is moved along `way`. */
  const ring = (x: number, z: number, wayX: number, wayZ: number) =>
    shelf.map(([out, y]) => new Vector3(x + wayX * out, y, z + wayZ * out));
  const far = ring(-LEAN * LONG, -LONG, -1, LEAN);
  const corner = ring(0, 0, -1 - LEAN * 0.5, 1);
  const near = ring(W + 0.3, 0, 0, 1);
  const join = (from: Vector3[], to: Vector3[]) => {
    from.forEach((p, i) => {
      const k = (i + 1) % from.length;
      const [q, r, s] = [to[i]!, to[k]!, from[k]!];
      const normal = q.clone().sub(p).cross(s.clone().sub(p)).normalize();
      const part = new BufferGeometry();
      const list = [p, q, r, p, r, s];
      part.setAttribute(
        'position',
        new Float32BufferAttribute(
          list.flatMap((v) => v.toArray()),
          3
        )
      );
      part.setAttribute(
        'normal',
        new Float32BufferAttribute(
          list.flatMap(() => normal.toArray()),
          3
        )
      );
      h.add(part, { tint: 150 });
    });
  };
  join(far, corner);
  join(corner, near);
}
h.run(shelf, [W + 0.28, W + 0.3], { hidden: true, tint: 90 });
// Small brackets under the shelf.
for (let x = 0.35; x < W; x += 0.72)
  h.box([x, x + 0.13], [4.36, 4.55], [0.2, 0.5], { tint: 60 });
for (let t = 0.35; t < LONG; t += 0.72)
  h.box([-LEAN * t - 0.5, -LEAN * t - 0.2], [4.36, 4.55], [-t - 0.13, -t], {
    tint: 130,
  });

export const build = (kit: Kit) => house(kit, h, photos);
