import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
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

/** A turned shaft with flutes cut round it, as on cast iron posts. */
const fluted = (
  from: number,
  to: number,
  bottom: number,
  top: number,
  flutes: number
) => {
  const geometry = new CylinderGeometry(
    top,
    bottom,
    to - from,
    flutes * 4,
    1,
    true
  );
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index += 1) {
    const [x, z] = [position.getX(index), position.getZ(index)];
    const cut = 1 - 0.13 * Math.abs(Math.sin((Math.atan2(z, x) * flutes) / 2));
    position.setXYZ(index, x * cut, position.getY(index), z * cut);
  }
  geometry.computeVertexNormals();
  return geometry.translate(0, (from + to) / 2, 0);
};

/** The dark paint of lamps and posts, grey-green in daylight. */
const POST = '#2e3331';

/** The foot that lamps and sign posts share. */
const postFoot = (height: number) => [
  turned([
    [0.23, 0],
    [0.23, 0.1],
    [0.19, 0.16],
    [0.19, 0.42],
    [0.16, 0.5],
  ]),
  fluted(0.5, height, 0.165, 0.11, 10),
  turned([
    [0.11, height],
    [0.15, height + 0.08],
    [0.15, height + 0.16],
    [0.09, height + 0.26],
    [0.07, height + 0.3],
  ]),
];

/** A flat scroll of iron, in the plane of the crook. */
const scroll = (
  x: number,
  y: number,
  radius: number,
  from: number,
  turn: number
) =>
  new TorusGeometry(radius, 0.016, 4, 14, turn)
    .rotateZ(from)
    .translate(x, y, 0);

/**
 * The bishop's crook lamp of the tax photos: a fluted foot, a plain shaft, a
 * scrolled crook and a long housing over a milk glass globe. +x points over
 * the road.
 */
const addLamp = (pieces: Pieces) => {
  const TOP = 6.95;
  const REACH = 0.37;
  const hang = 2 * REACH;
  pieces.add(
    'iron',
    POST,
    ...postFoot(2),
    turned([
      [0.072, 2.3],
      [0.055, TOP - 0.55],
      [0.085, TOP - 0.5],
      [0.085, TOP - 0.42],
      [0.045, TOP - 0.36],
      [0.042, TOP],
    ]),
    // The bar a lamplighter's ladder rested on.
    box([-0.02, 5.53, -0.28], [0.02, 5.57, 0.28]),
    new TorusGeometry(REACH, 0.036, 6, 16, Math.PI).translate(REACH, TOP, 0),
    scroll(0.21, TOP + 0.04, 0.17, 0.2, Math.PI * 1.7),
    scroll(0.27, TOP + 0.02, 0.07, 2.6, Math.PI * 1.6),
    scroll(0.15, TOP - 0.24, 0.11, 2, Math.PI * 1.6),
    bar(new Vector3(hang, TOP, 0), new Vector3(hang, TOP - 0.16, 0), 0.04),
    turned([
      [0.04, 0.5],
      [0.07, 0.46],
      [0.05, 0.4],
      [0.09, 0.34],
      [0.1, 0.16],
      [0.15, 0.07],
      [0.15, 0],
      [0.11, 0],
    ]).translate(hang, TOP - 0.63, 0)
  );
  pieces.add(
    'paint',
    '#dedcd0',
    new SphereGeometry(0.17, 18, 14)
      .scale(1, 1.08, 1)
      .translate(hang, TOP - 0.76, 0)
  );
};

/** Lettering on an enamelled plate, painted once for each wording. */
const plates = new Map<string, MeshStandardMaterial>();
const plate = (text: string, ink: string, ground: string, shape: number) => {
  const key = `${text}|${ink}|${ground}`;
  let material = plates.get(key);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 / shape);
    const context = canvas.getContext('2d')!;
    context.fillStyle = ground;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = ink;
    context.lineWidth = 6;
    context.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
    context.fillStyle = ink;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const lines = text.split('\n');
    const size = (canvas.height / lines.length) * 0.7;
    context.font = `${size}px "League Gothic", sans-serif`;
    lines.forEach((line, index) =>
      context.fillText(
        line,
        canvas.width / 2,
        (canvas.height * (index + 0.52)) / lines.length,
        canvas.width * 0.9
      )
    );
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    material = new MeshStandardMaterial({ map, roughness: 0.55 });
    plates.set(key, material);
  }
  return material;
};

/** A thin plate lettered on both faces; `turn` 0 faces along x. */
const blade = (
  material: MeshStandardMaterial,
  [width, height]: [number, number],
  [x, y, z]: [number, number, number],
  turn: number
) =>
  [Math.PI / 2, -Math.PI / 2].map((face) => {
    const mesh = new Mesh(new PlaneGeometry(width, height), material);
    mesh.rotation.y = face + turn;
    mesh.position.set(
      x + Math.sin(face + turn) * 0.006,
      y,
      z + Math.cos(face + turn) * 0.006
    );
    mesh.castShadow = true;
    return mesh;
  });

const short = (name: string) =>
  name
    .replace(/ Street$/, ' ST')
    .replace(/ Avenue$/, ' AV')
    .toUpperCase();

/** Name blades for a corner. No photo shows which way each street ran. */
const nameSigns = (what: string, top: number, aside: number) => {
  const [first, second] = what.replace('corner: ', '').split(' | ');
  return [first!, second!].flatMap((name, index) => {
    // The first street runs along z here, the second along x.
    const turn = index === 0 ? 0 : Math.PI / 2;
    return blade(
      plate(short(name), '#e6e4da', '#1f2c49', 4.6),
      [0.86, 0.187],
      [index * aside, top - index * 0.22, (1 - index) * aside],
      turn
    );
  });
};

const addCornerPost = (pieces: Pieces) => {
  pieces.add(
    'iron',
    POST,
    ...postFoot(1.1),
    // The blades sit on top, so the post stops under them.
    turned([
      [0.055, 1.4],
      [0.04, 3.1],
      [0.07, 3.13],
      [0.03, 3.14],
      [0, 3.15],
    ])
  );
};

/** The black barrel hydrant with a ribbed bonnet; +x faces the road. */
const addHydrant = (pieces: Pieces, seed: string) => {
  const color = '#1f2020';
  const bonnet = seeded(`${seed}-cap`) > 0.7 ? '#6f726d' : color;
  pieces.add(
    'iron',
    color,
    turned([
      [0.21, 0],
      [0.21, 0.07],
      [0.17, 0.09],
      [0.17, 0.13],
    ]),
    fluted(0.13, 0.62, 0.155, 0.145, 14),
    turned([
      [0.145, 0.62],
      [0.19, 0.64],
      [0.19, 0.69],
    ]),
    new CylinderGeometry(0.1, 0.1, 0.12, 12)
      .rotateZ(Math.PI / 2)
      .translate(0.18, 0.45, 0),
    new CylinderGeometry(0.075, 0.075, 0.04, 8)
      .rotateZ(Math.PI / 2)
      .translate(0.26, 0.45, 0),
    new CylinderGeometry(0.065, 0.065, 0.44, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0.45, 0),
    new TorusGeometry(0.07, 0.007, 4, 12, Math.PI)
      .rotateZ(Math.PI)
      .translate(0.24, 0.37, 0)
  );
  pieces.add(
    'iron',
    bonnet,
    fluted(0.69, 0.79, 0.165, 0.115, 16),
    turned([
      [0.115, 0.79],
      [0.075, 0.85],
      [0.03, 0.87],
      [0.03, 0.92],
      [0, 0.92],
    ])
  );
};

/** A dented galvanised can, some with the lid off and full of ash. */
const addAshCans = (pieces: Pieces, seed: string) => {
  const count = 1 + Math.floor(seeded(`${seed}-count`) * 3);
  for (let index = 0; index < count; index += 1) {
    const x = (seeded(`${seed}-${index}`) - 0.5) * 0.14;
    const z = (index - (count - 1) / 2) * 0.55;
    const height = 0.68 + seeded(`${seed}-h${index}`) * 0.14;
    const isOpen = seeded(`${seed}-lid${index}`) > 0.65;
    pieces.add(
      'iron',
      index % 2 ? '#6d716e' : '#5b5f5d',
      fluted(0.03, height, 0.215, 0.245, 18).translate(x, 0, z),
      ...[0.03, height * 0.5, height].map((y) =>
        new TorusGeometry(0.23 + (y / height) * 0.02, 0.014, 6, 20)
          .rotateX(Math.PI / 2)
          .translate(x, y, z)
      )
    );
    if (isOpen) {
      pieces.add(
        'stucco',
        '#77736c',
        new CylinderGeometry(0.235, 0.235, 0.02, 18).translate(
          x,
          height - 0.05,
          z
        )
      );
    } else {
      pieces.add(
        'iron',
        '#646865',
        turned([
          [0.262, height],
          [0.25, height + 0.03],
          [0.12, height + 0.07],
          [0, height + 0.08],
        ]).translate(x, 0, z),
        box(
          [x - 0.07, height + 0.07, z - 0.015],
          [x + 0.07, height + 0.11, z + 0.015]
        )
      );
    }
  }
};

/** Mailboxes were olive green in 1940, not blue. */
const addMailbox = (pieces: Pieces) => {
  const olive = '#474c36';
  pieces.add(
    'iron',
    olive,
    box([-0.19, 0.55, -0.25], [0.19, 1.12, 0.25]),
    new CylinderGeometry(0.19, 0.19, 0.5, 16, 1, false, 0, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateY(Math.PI / 2)
      .translate(0, 1.12, 0),
    ...[-0.14, 0.14].flatMap((x) =>
      [-0.2, 0.2].map((z) =>
        box([x - 0.025, 0, z - 0.025], [x + 0.025, 0.56, z + 0.025])
      )
    )
  );
  pieces.add(
    'iron',
    '#2b2e22',
    box([0.19, 1.02, -0.17], [0.2, 1.06, 0.17]),
    box([0.19, 0.7, -0.15], [0.196, 0.9, 0.15])
  );
};

/** A fire alarm box on its post. */
const addAlarmBox = (pieces: Pieces) => {
  const red = '#6e231d';
  pieces.add(
    'iron',
    red,
    turned([
      [0.17, 0],
      [0.17, 0.08],
      [0.09, 0.18],
      [0.055, 0.3],
      [0.05, 1.05],
    ]),
    box([-0.11, 1.05, -0.15], [0.11, 1.45, 0.15]),
    new CylinderGeometry(0.15, 0.15, 0.22, 3)
      .rotateZ(Math.PI / 2)
      .rotateX(-Math.PI / 2)
      .scale(1, 0.55, 1.15)
      .translate(0, 1.49, 0),
    new SphereGeometry(0.05, 10, 8).translate(0, 1.6, 0)
  );
  pieces.add(
    'paint',
    '#c9c4b4',
    new CylinderGeometry(0.06, 0.06, 0.01, 14)
      .rotateZ(Math.PI / 2)
      .translate(0.112, 1.25, 0)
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
  /** A round limb that thins towards its end. */
  const limb = (from: Vector3, to: Vector3, thick: number, end: number) => {
    const sides = thick > 0.055 ? 6 : thick > 0.02 ? 4 : 3;
    const shape = new CylinderGeometry(
      end / 2,
      thick / 2,
      from.distanceTo(to),
      sides,
      1,
      true
    );
    shape.userData.thickness = thick;
    const way = to.clone().sub(from).normalize();
    shape.applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way)
    );
    const middle = from.clone().add(to).multiplyScalar(0.5);
    pieces.add('cloth', bark, shape.translate(middle.x, middle.y, middle.z));
  };
  const aside = (way: Vector3, lift: number) =>
    way
      .clone()
      .add(
        new Vector3(
          random() - 0.5,
          random() * lift,
          random() - 0.5
        ).multiplyScalar(1.5)
      )
      .normalize();
  const grow = (from: Vector3, way: Vector3, size: number, thick: number) => {
    const to = from.clone().addScaledVector(way, size);
    limb(from, to, thick, thick * 0.66);
    if (thick < 0.014) {
      // Twigs off the last shoots, finer than a finger.
      for (const share of [0.6]) {
        const at = from.clone().lerp(to, share);
        const tip = at.clone().addScaledVector(aside(way, 0.6), size * 0.6);
        limb(at, tip, 0.008, 0.003);
      }
      return;
    }
    const forks = thick > 0.05 ? 3 : 2;
    for (let fork = 0; fork < forks; fork += 1) {
      grow(to, aside(way, 0.45), size * (0.6 + random() * 0.25), thick * 0.64);
    }
  };
  grow(new Vector3(0, 0, 0), new Vector3(0.02, 1, 0.01), 2.3, 0.13);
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

/** Two tall pumps with glass globes on a low island, as at a garage door. */
const addGlobePumps = (pieces: Pieces) => {
  pieces.add('stucco', '#9a968c', box([-0.35, 0, -1], [0.35, 0.14, 1]));
  for (const z of [-0.5, 0.5]) {
    pieces.add(
      'paint',
      '#b5b2a4',
      box([-0.17, 0.5, z - 0.2], [0.17, 1.55, z + 0.2]),
      box([-0.14, 1.55, z - 0.16], [0.14, 1.75, z + 0.16]),
      new SphereGeometry(0.2, 18, 12).scale(0.55, 1, 1).translate(0, 2.05, z)
    );
    pieces.add(
      'iron',
      '#33373a',
      box([-0.18, 0.14, z - 0.21], [0.18, 0.5, z + 0.21]),
      box([0.17, 1.15, z - 0.12], [0.178, 1.42, z + 0.12]),
      bar(new Vector3(0, 1.73, z), new Vector3(0, 1.87, z), 0.06),
      new TorusGeometry(0.2, 0.022, 6, 24)
        .rotateY(Math.PI / 2)
        .translate(0, 2.05, z),
      new TorusGeometry(0.28, 0.018, 6, 18, Math.PI * 1.3)
        .rotateZ(Math.PI * 0.85)
        .translate(0, 0.72, z + 0.24)
        .scale(1, 1.3, 1)
        .translate(0, -0.2, 0)
    );
  }
};

/** The small wheeled oil and air cart that stood before a garage. */
const addPumpCart = (pieces: Pieces) => {
  pieces.add(
    'iron',
    '#3b3f3e',
    box([-0.2, 0.3, -0.24], [0.2, 0.85, 0.24]),
    bar(new Vector3(-0.1, 0.85, 0), new Vector3(-0.1, 1.45, 0), 0.04),
    bar(new Vector3(-0.1, 1.45, -0.16), new Vector3(-0.1, 1.45, 0.16), 0.035),
    bar(new Vector3(0.1, 0.3, 0), new Vector3(0.22, 0, 0), 0.04),
    new TorusGeometry(0.22, 0.016, 6, 18, Math.PI * 1.5)
      .rotateY(Math.PI / 2)
      .translate(0.21, 0.62, 0),
    ...[-0.28, 0.28].flatMap((z) => [
      new TorusGeometry(0.3, 0.025, 8, 24).translate(-0.05, 0.33, z),
      ...[0, 1, 2, 3].map((spoke) =>
        box([-0.34, 0.322, -0.008], [0.24, 0.338, 0.008])
          .translate(0.05, -0.33, 0)
          .rotateZ((spoke * Math.PI) / 4)
          .translate(-0.05, 0.33, z)
      ),
    ])
  );
  pieces.add(
    'paint',
    '#bdb9aa',
    new CylinderGeometry(0.09, 0.09, 0.02, 16)
      .rotateZ(Math.PI / 2)
      .translate(0.21, 0.72, 0)
  );
};

/** Small street signs on their own thin posts. */
const addSignPost = (pieces: Pieces, what: string) => {
  const isRound = /round/i.test(what);
  const isParking = /parking|fire zone/i.test(what);
  const height = isRound ? 1.15 : 2.3;
  pieces.add(
    'iron',
    POST,
    turned([
      [isRound ? 0.2 : 0.06, 0],
      [isRound ? 0.19 : 0.05, 0.04],
      [0.025, 0.08],
      [0.025, height],
    ])
  );
  if (isRound) {
    pieces.add(
      'iron',
      '#2b2d2c',
      new CylinderGeometry(0.22, 0.22, 0.02, 24)
        .rotateZ(Math.PI / 2)
        .translate(0, height + 0.2, 0)
    );
    return blade(
      plate('BUS\nSTOP', '#1c1d1e', '#d8d5c6', 1),
      [0.27, 0.27],
      [0, height + 0.2, 0],
      0
    ).map((mesh) => {
      // The lettering sits proud of the iron disc.
      mesh.position.x = Math.sign(Math.sin(mesh.rotation.y)) * 0.014;
      return mesh;
    });
  }
  const text = isParking ? 'NO PARKING\nFIRE ZONE' : 'NO\nPARKING';
  return blade(
    plate(text, '#7a231c', '#dedbce', 0.75),
    [0.33, 0.44],
    [0, height - 0.22, 0.02],
    0
  );
};

const addPolicePost = (pieces: Pieces) => {
  pieces.add(
    'iron',
    POST,
    turned([
      [0.24, 0],
      [0.24, 0.08],
      [0.05, 0.14],
      [0.03, 1.5],
    ])
  );
  pieces.add('paint', '#d8d2bd', box([-0.02, 1.1, -0.26], [0.02, 1.65, 0.26]));
};

export const VEHICLES = ['car', 'taxi', 'truck', 'bus'];
const CURB = 0.15;

/** One thing on the street, standing in its place. */
export const buildItem = (item: SceneItem) => {
  const { type, what, at, along, side } = item;
  const seed = `${at[0].toFixed(1)}:${at[1].toFixed(1)}`;
  const pieces = new Pieces();
  const lettered: Mesh[] = [];
  const isVehicle = VEHICLES.includes(type);
  const isCorner = what.startsWith('corner: ');
  if (type === 'lamp') {
    addLamp(pieces);
    if (isCorner) lettered.push(...nameSigns(what, 3.9, 0.5));
  } else if (type === 'hydrant') addHydrant(pieces, seed);
  else if (type === 'tree') addTree(pieces, seed);
  else if (type === 'ash-can') addAshCans(pieces, seed);
  else if (what === 'mailbox') addMailbox(pieces);
  else if (what === 'fire alarm box') addAlarmBox(pieces);
  else if (type === 'gas-pump') {
    if (/globe/i.test(what)) addGlobePumps(pieces);
    else addPumpCart(pieces);
  } else if (type === 'street-sign' && isCorner) {
    addCornerPost(pieces);
    lettered.push(...nameSigns(what, 3.46, 0));
  } else if (type === 'street-sign') {
    lettered.push(...addSignPost(pieces, what));
  } else if (type === 'police-post') addPolicePost(pieces);
  else if (type === 'truck') {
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
  const place = new Matrix4()
    .makeRotationY(turn)
    .setPosition(at[0], isVehicle ? -CURB : 0, at[1]);
  const group = pieces.build(new Matrix4());
  if (lettered.length > 0) group.add(...lettered);
  group.applyMatrix4(place);
  return group;
};
