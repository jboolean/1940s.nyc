import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { seeded } from '../src/seed.ts';
import type { SceneItem } from '../src/scene.ts';
import { bar, box, Pieces } from './pieces.ts';

const IRON = '#23262a';
const CHROME = '#b9bbb8';
const RUBBER = '#1b1a19';

/** A turned shape: radius and height, from the ground up. */
const turned = (profile: [radius: number, height: number][], sides = 14) =>
  new LatheGeometry(
    profile.map(([radius, height]) => new Vector2(radius, height)),
    sides
  );

/** The bishop's crook lamp: +x points over the road. */
const addLamp = (pieces: Pieces) => {
  const TOP = 6.6;
  const REACH = 0.62;
  pieces.add(
    'iron',
    IRON,
    turned([
      [0.26, 0],
      [0.26, 0.12],
      [0.2, 0.2],
      [0.19, 0.75],
      [0.23, 0.82],
      [0.15, 0.95],
      [0.1, 1.15],
      [0.075, 1.5],
      [0.1, 1.55],
      [0.07, 1.62],
      [0.05, TOP - 0.6],
      [0.075, TOP - 0.56],
      [0.045, TOP - 0.5],
      [0.04, TOP],
    ]),
    new TorusGeometry(REACH, 0.032, 8, 24, Math.PI).translate(REACH, TOP, 0),
    new TorusGeometry(0.2, 0.018, 6, 20, Math.PI * 1.6)
      .rotateZ(0.4)
      .translate(0.3, TOP - 0.05, 0),
    new TorusGeometry(0.11, 0.014, 6, 16, Math.PI * 1.7)
      .rotateZ(2.4)
      .translate(0.22, TOP - 0.42, 0),
    bar(
      new Vector3(2 * REACH, TOP, 0),
      new Vector3(2 * REACH, TOP - 0.22, 0),
      0.05
    ),
    turned([
      [0.05, 0.26],
      [0.12, 0.2],
      [0.25, 0.04],
      [0.26, 0],
      [0.2, 0],
    ]).translate(2 * REACH, TOP - 0.46, 0)
  );
  pieces.add(
    'paint',
    '#e9e4d2',
    new SphereGeometry(0.2, 16, 12)
      .scale(1, 1.15, 1)
      .translate(2 * REACH, TOP - 0.6, 0)
  );
};

const addHydrant = (pieces: Pieces) => {
  const color = '#2b2a28';
  pieces.add(
    'iron',
    color,
    turned([
      [0.17, 0],
      [0.17, 0.06],
      [0.11, 0.08],
      [0.1, 0.55],
      [0.14, 0.57],
      [0.14, 0.62],
      [0.11, 0.7],
      [0.05, 0.77],
      [0.04, 0.83],
      [0, 0.83],
    ]),
    new CylinderGeometry(0.07, 0.07, 0.36, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0.46, 0),
    new CylinderGeometry(0.08, 0.08, 0.2, 10)
      .rotateZ(Math.PI / 2)
      .translate(0.12, 0.44, 0)
  );
};

/** Most cars of 1940 were black; the rest wore dark, dull colors. */
const PAINTS = [
  '#0b0b0c',
  '#0d0d0f',
  '#0b0c0b',
  '#10141c',
  '#121812',
  '#1d1112',
  '#23201b',
];

const wheel = (x: number, z: number, radius: number) => ({
  tire: new TorusGeometry(radius - 0.085, 0.09, 10, 24).translate(x, radius, z),
  rim: new CylinderGeometry(radius - 0.15, radius - 0.15, 0.1, 18)
    .rotateX(Math.PI / 2)
    .translate(x, radius, z),
  cap: new SphereGeometry(0.11, 12, 8)
    .scale(1, 1, 0.5)
    .translate(x, radius, z + Math.sign(z) * 0.05),
});

/** A side outline given depth across the car, with rounded edges. */
const across = (shape: Shape, width: number, round: number, middle = 0) =>
  new ExtrudeGeometry(shape, {
    depth: width - 2 * round,
    bevelEnabled: true,
    bevelThickness: round,
    bevelSize: round * 0.8,
    bevelOffset: -round * 0.8,
    bevelSegments: 5,
    curveSegments: 14,
  }).translate(0, 0, middle - (width - 2 * round) / 2);

const fender = (x: number, reach: number, height: number) => {
  const shape = new Shape()
    .moveTo(x - reach, 0.32)
    .bezierCurveTo(x - reach, height, x - 0.3, height + 0.1, x, height + 0.05)
    .bezierCurveTo(
      x + 0.4,
      height,
      x + reach * 0.9,
      height * 0.72,
      x + reach,
      0.32
    )
    .lineTo(x + reach * 0.72, 0.32)
    .bezierCurveTo(x + 0.42, 0.78, x - 0.42, 0.78, x - reach * 0.72, 0.32)
    .closePath();
  return [-1, 1].map((side) => across(shape, 0.34, 0.12, side * 0.7));
};

/** A sedan or coupe of the later 1930s, with its front towards +x. */
const addCar = (pieces: Pieces, seed: string, color: string) => {
  const isCoupe = seeded(`${seed}-body`) > 0.75;
  const back = isCoupe ? -1.15 : -1.75;
  const lower = new Shape()
    .moveTo(-2.12, 0.42)
    .bezierCurveTo(-2.25, 0.8, -2.05, 1.02, -1.8, 1.08)
    .lineTo(0.62, 1.1)
    .bezierCurveTo(1.3, 1.1, 1.95, 1.06, 2.05, 0.94)
    .bezierCurveTo(2.14, 0.8, 2.12, 0.55, 2.08, 0.42)
    .closePath();
  const cabin = new Shape()
    .moveTo(back - 0.28, 1.0)
    .bezierCurveTo(back - 0.12, 1.4, back + 0.25, 1.62, back + 0.85, 1.67)
    .bezierCurveTo(-0.2, 1.72, 0.1, 1.68, 0.28, 1.6)
    .lineTo(0.68, 1.06)
    .closePath();
  pieces.add(
    'enamel',
    color,
    across(lower, 1.28, 0.24),
    across(cabin, 1.36, 0.2),
    ...fender(1.32, 0.78, 0.84),
    ...fender(-1.36, 0.8, 0.82),
    box([-0.7, 0.34, 0.6], [0.7, 0.4, 0.9]),
    box([-0.7, 0.34, -0.9], [0.7, 0.4, -0.6])
  );
  const glass = '#20272b';
  const windows: [number, number][] = isCoupe
    ? [[-0.62, 0.36]]
    : [
        [-0.42, 0.36],
        [-1.12, -0.5],
      ];
  for (const [from, to] of windows) {
    const pane = new Shape()
      .moveTo(from, 1.14)
      .lineTo(to, 1.14)
      .lineTo(to - 0.22 * Number(to > 0), 1.5)
      .lineTo(from + 0.08, 1.52)
      .closePath();
    for (const z of [-0.69, 0.685]) {
      pieces.add(
        'pane',
        glass,
        new ExtrudeGeometry(pane, {
          depth: 0.008,
          bevelEnabled: false,
        }).translate(0, 0, z)
      );
    }
  }
  for (const z of [-0.29, 0.29]) {
    pieces.add(
      'pane',
      glass,
      new BoxGeometry(0.02, 0.44, 0.5).rotateZ(0.62).translate(0.5, 1.34, z)
    );
  }
  pieces.add(
    'pane',
    glass,
    new BoxGeometry(0.02, 0.24, 0.66)
      .rotateZ(-0.62)
      .translate(back + 0.1, 1.45, 0)
  );
  for (const x of [1.36, -1.36]) {
    for (const z of [-0.7, 0.7]) {
      const { tire, rim, cap } = wheel(x, z, 0.36);
      pieces.add('cloth', RUBBER, tire);
      pieces.add('enamel', color, rim);
      pieces.add('chrome', CHROME, cap);
    }
  }
  for (const z of [-0.56, 0.56]) {
    pieces.add(
      'enamel',
      color,
      new SphereGeometry(0.13, 14, 10).scale(1.5, 1, 1).translate(1.78, 0.93, z)
    );
    pieces.add(
      'iron',
      '#d8d8cc',
      new CylinderGeometry(0.115, 0.115, 0.03, 16)
        .rotateZ(Math.PI / 2)
        .translate(1.95, 0.93, z)
    );
  }
  for (let y = 0.55; y < 0.95; y += 0.045) {
    pieces.add('chrome', CHROME, box([2.0, y, -0.2], [2.1, y + 0.018, 0.2]));
  }
  for (const x of [2.32, -2.34]) {
    pieces.add(
      'chrome',
      CHROME,
      new CylinderGeometry(0.055, 0.055, 1.6, 10)
        .rotateX(Math.PI / 2)
        .translate(x, 0.45, 0),
      box(
        [Math.min(x, x * 0.88), 0.42, -0.4],
        [Math.max(x, x * 0.88), 0.47, -0.35]
      ),
      box(
        [Math.min(x, x * 0.88), 0.42, 0.35],
        [Math.max(x, x * 0.88), 0.47, 0.4]
      )
    );
  }
  pieces.add('dark', '#0d0d0d', box([-2, 0.28, -0.6], [2, 0.5, 0.6]));
};

const addTruck = (pieces: Pieces, color: string) => {
  const cab = new Shape()
    .moveTo(0.35, 0.6)
    .lineTo(0.35, 1.95)
    .bezierCurveTo(0.7, 2.05, 1.15, 2.05, 1.25, 1.95)
    .lineTo(1.4, 1.35)
    .bezierCurveTo(2, 1.33, 2.5, 1.28, 2.55, 1.1)
    .lineTo(2.55, 0.6)
    .closePath();
  pieces.add(
    'enamel',
    color,
    across(cab, 1.4, 0.16),
    ...fender(1.95, 0.72, 0.92)
  );
  pieces.add('enamel', color, box([-2.7, 0.85, -0.95], [0.3, 2.55, 0.95]));
  pieces.add(
    'paint',
    '#15161a',
    box([-2.75, 0.62, -0.5], [1.4, 0.85, 0.5]),
    box([-2.72, 1.62, -0.965], [0.28, 1.68, 0.965]),
    box([-2.72, 0.85, -0.965], [0.28, 0.92, 0.965])
  );
  for (const z of [-0.705, 0.69]) {
    pieces.add('pane', '#20272b', box([0.5, 1.4, z], [1.15, 1.85, z + 0.015]));
  }
  for (const [x, radius] of [
    [1.95, 0.4],
    [-1.75, 0.42],
  ] as const) {
    for (const z of [-0.74, 0.74]) {
      const { tire, rim, cap } = wheel(x, z, radius);
      pieces.add('cloth', RUBBER, tire);
      pieces.add('enamel', color, rim);
      pieces.add('chrome', CHROME, cap);
    }
  }
  for (const z of [-0.55, 0.55]) {
    pieces.add(
      'iron',
      '#d8d8cc',
      new SphereGeometry(0.13, 12, 8).translate(2.45, 1.12, z)
    );
  }
  pieces.add('iron', IRON, box([2.72, 0.45, -0.85], [2.8, 0.58, 0.85]));
};

/** A bare young street tree in its iron guard. */
const addTree = (pieces: Pieces, seed: string) => {
  let count = 0;
  const random = () => seeded(`${seed}-${(count += 1)}`);
  const bark = '#4a423a';
  const grow = (from: Vector3, way: Vector3, size: number, thick: number) => {
    const to = from.clone().addScaledVector(way, size);
    pieces.add('cloth', bark, bar(from, to, thick));
    if (thick < 0.012) return;
    const forks = thick > 0.05 ? 3 : 2;
    for (let fork = 0; fork < forks; fork += 1) {
      const turn = new Vector3(
        random() - 0.5,
        random() * 0.45,
        random() - 0.5
      ).multiplyScalar(1.5);
      grow(
        to,
        way.clone().add(turn).normalize(),
        size * (0.6 + random() * 0.25),
        thick * 0.62
      );
    }
  };
  grow(new Vector3(0, 0, 0), new Vector3(0.02, 1, 0.01), 2.3, 0.1);
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const [x, z] = [Math.cos(angle) * 0.3, Math.sin(angle) * 0.3];
    pieces.add(
      'iron',
      IRON,
      bar(new Vector3(x, 0, z), new Vector3(x, 1.5, z), 0.018)
    );
  }
  for (const y of [0.15, 0.8, 1.45]) {
    pieces.add(
      'iron',
      IRON,
      new TorusGeometry(0.3, 0.012, 6, 20)
        .rotateX(Math.PI / 2)
        .translate(0, y, 0)
    );
  }
};

const addPump = (pieces: Pieces) => {
  pieces.add(
    'iron',
    '#8d2f22',
    box([-0.24, 0.1, -0.2], [0.24, 1.6, 0.2]),
    box([-0.3, 0, -0.26], [0.3, 0.1, 0.26])
  );
  pieces.add(
    'paint',
    '#e6dfcb',
    new CylinderGeometry(0.2, 0.2, 0.12, 18)
      .rotateX(Math.PI / 2)
      .translate(0, 1.85, 0),
    box([-0.16, 1.15, -0.21], [0.16, 1.45, 0.21])
  );
};

const addSignPost = (pieces: Pieces, isPolice: boolean) => {
  pieces.add(
    'iron',
    IRON,
    turned([
      [0.24, 0],
      [0.24, 0.08],
      [0.05, 0.14],
      [0.03, 0.2],
      [0.03, isPolice ? 1.5 : 2.6],
    ])
  );
  pieces.add(
    'paint',
    isPolice ? '#d8d2bd' : '#2b4a78',
    isPolice
      ? box([-0.02, 1.1, -0.26], [0.02, 1.65, 0.26])
      : box([-0.02, 2.4, -0.4], [0.02, 2.6, 0.4])
  );
};

export const VEHICLES = ['car', 'taxi', 'truck', 'bus'];
const CURB = 0.15;

/** One thing on the street, standing in its place. */
export const buildItem = (item: SceneItem) => {
  const { type, at, along, side } = item;
  const seed = `${at[0].toFixed(1)}:${at[1].toFixed(1)}`;
  const pieces = new Pieces();
  const isVehicle = VEHICLES.includes(type);
  if (type === 'lamp') addLamp(pieces);
  else if (type === 'hydrant') addHydrant(pieces);
  else if (type === 'tree') addTree(pieces, seed);
  else if (type === 'gas-pump') addPump(pieces);
  else if (type === 'street-sign' || type === 'police-post') {
    addSignPost(pieces, type === 'police-post');
  } else if (type === 'truck') {
    addTruck(pieces, PAINTS[Math.floor(seeded(seed) * PAINTS.length)]!);
  } else if (isVehicle) {
    addCar(
      pieces,
      seed,
      type === 'taxi'
        ? '#b98a1e'
        : PAINTS[Math.floor(seeded(seed) * PAINTS.length)]!
    );
  } else return null;

  // `along` runs to the right as seen from the street, so traffic that keeps
  // right goes with it at the far curb and against it at the near one.
  const way = side === 'near' ? 1 : -1;
  const [x, z] = [along[0] * way, along[1] * way];
  // Curb objects point over the road instead.
  const turn = isVehicle ? Math.atan2(-z, x) : Math.atan2(-z, x) - Math.PI / 2;
  return pieces.build(
    new Matrix4()
      .makeRotationY(turn)
      .setPosition(at[0], isVehicle ? -CURB : 0, at[1])
  );
};
