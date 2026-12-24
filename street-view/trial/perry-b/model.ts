import {
  BoxGeometry,
  type BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import type { Kit } from '../page.ts';
import type { Photo } from '../projector.ts';

/** 72 Perry Street, wrapped mostly from the neighbour lot's photo (0048). */
const W = 6.35;
const ID = 'nynyma_rec0040_1_00621_0048';
const pairs: Photo['pairs'] = [
  { at: [2.91, 12.82, 0.6], seen: [300, 245] },
  { at: [4.77, 12.83, 0.6], seen: [360, 287] },
  { at: [0.25, 12.81, 0.6], seen: [200, 176] },
  { at: [0.61, 10.6, 0], seen: [179, 330] },
  { at: [3.67, 11.03, 0], seen: [294, 370] },
  { at: [5.6, 11.14, 0], seen: [355, 400] },
  { at: [0.67, 7.6, 0], seen: [175, 520] },
  { at: [5.6, 8.14, 0], seen: [352, 560] },
  { at: [0.54, 4.05, 0], seen: [161, 750] },
  { at: [2.59, 4.14, 0], seen: [245, 760] },
  { at: [5.79, 4.52, 0], seen: [354, 760] },
  { at: [5.21, 2.86, 0], seen: [334, 851] },
  { at: [0.35, 1.39, 3.35], seen: [340, 929] },
  { at: [2.6, 1.39, 3.35], seen: [429, 933] },
];
/** The trash can and the neighbour's balustrade in front. */
const street: [number, number][] = [
  [60, 1070],
  [60, 960],
  [150, 965],
  [215, 963],
  [335, 970],
  [338, 1050],
  [240, 1070],
];
/** The sky over the dormers, so that no hood takes it. */
const sky: [number, number][] = [
  [185, 44],
  [205, 74],
  [230, 83],
  [250, 101],
  [268, 134],
  [285, 143],
  [306, 148],
  [328, 162],
  [348, 182],
  [368, 211],
  [360, 223],
  [371, 268],
  [385, 278],
  [385, 30],
];
const start: [number, number, number] = [-16, 1.2, 15];
export const photos: Photo[] = [
  { id: ID, start, pairs, masks: [street, sky] },
  // For the wall: the stoop is cut out, or its balusters print on the stone.
  {
    id: ID,
    start,
    pairs,
    masks: [
      street,
      sky,
      [
        [143, 832],
        [196, 830],
        [240, 848],
        [228, 838],
        [276, 838],
        [470, 975],
        [470, 1070],
        [140, 1070],
      ],
    ],
  },
];

export const build = (kit: Kit) => {
  const house = new Group();
  /** A stone or brick picture for what the photo does not reach. */
  const stone = (tone: number, course: number, block: number) =>
    kit.drawn(512, 1024, (pen) => {
      pen.fillStyle = `rgb(${tone},${tone},${tone})`;
      pen.fillRect(0, 0, 512, 1024);
      let seed = 7;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26000; i += 1) {
        const v = tone + (random() - 0.5) * 34;
        pen.fillStyle = `rgba(${v},${v},${v},0.5)`;
        pen.fillRect(
          random() * 512,
          random() * 1024,
          2 + random() * 5,
          2 + random() * 3
        );
      }
      pen.fillStyle = 'rgba(0,0,0,0.16)';
      const step = (course / 16) * 1024;
      for (let row = 0, y = 1024; y > 0; row += 1, y -= step) {
        pen.fillRect(0, y, 512, 2);
        for (
          let x = (row % 2) * (block / W) * 256;
          x < 512;
          x += (block / W) * 512
        )
          pen.fillRect(x, y - step, 2, step);
      }
    });
  const wall = kit.photo(1, { map: stone(70, 0.38, 1.7) });
  const trim = kit.photo(0, { map: stone(62, 3, 3) });
  const slate = kit.photo(0, { map: stone(88, 0.16, 0.22) });
  const stoopStone = kit.photo(0, { map: stone(52, 0.6, 1.4) });
  const iron = new MeshStandardMaterial({ color: '#2e2e2e', roughness: 0.8 });
  const rail = new MeshStandardMaterial({ color: '#565656', roughness: 0.7 });
  const baluster = new MeshStandardMaterial({
    color: '#3d3d3d',
    roughness: 0.8,
  });
  const riser = new MeshStandardMaterial({ color: '#363636', roughness: 0.9 });
  const tread = new MeshStandardMaterial({ color: '#4c4c4c', roughness: 0.9 });
  const side = new MeshBasicMaterial({ map: stone(68, 0.3, 0.5), side: 2 });
  /** A sash window drawn for the slivers the reveal hides from the photo. */
  const sash = kit.drawn(128, 256, (pen) => {
    pen.fillStyle = '#2b2b2b';
    pen.fillRect(0, 0, 128, 256);
    pen.fillStyle = '#a8a8a8';
    pen.fillRect(12, 12, 104, 112);
    pen.fillStyle = '#606060';
    pen.fillRect(12, 134, 104, 110);
  });
  const glass = kit.photo(0, { map: sash });
  /** Panelled double doors, for what the deep reveal hides. */
  const doors = kit.drawn(256, 512, (pen) => {
    pen.fillStyle = '#1c1c1c';
    pen.fillRect(0, 0, 256, 512);
    for (const x of [22, 136]) {
      for (const [y, h] of [
        [60, 250],
        [335, 70],
        [425, 70],
      ] as const) {
        pen.fillStyle = '#383838';
        pen.fillRect(x, y, 98, h);
        pen.fillStyle = '#161616';
        pen.fillRect(x + 10, y + 10, 78, h - 20);
      }
    }
    pen.fillStyle = '#404040';
    pen.fillRect(125, 40, 6, 472);
  });
  const door = new MeshBasicMaterial({ map: doors, side: 2 });
  const dark = kit.photo(1, { color: '#1c1c1c' });
  const panel = kit.photo(1, { color: '#2f2f2f' });

  const add = (geometry: BufferGeometry, material: Material) => {
    const mesh = new Mesh(geometry, material);
    house.add(mesh);
    return mesh;
  };
  /** Fills see the whole front as one picture. */
  const frontUv = (geometry: BufferGeometry) => {
    const at = geometry.attributes.position!;
    const uv: number[] = [];
    for (let i = 0; i < at.count; i += 1)
      uv.push((at.getX(i) + at.getZ(i)) / W, at.getY(i) / 16);
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    return geometry;
  };
  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    material: Material = trim
  ) => {
    const geometry = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(frontUv(geometry), material);
  };
  const solid = (shape: Shape, z0: number, z1: number, material: Material) => {
    const geometry = new ExtrudeGeometry(shape, {
      depth: z1 - z0,
      bevelEnabled: false,
      curveSegments: 10,
    });
    geometry.translate(0, 0, z0);
    return add(frontUv(geometry), material);
  };

  /** An opening with a segmental or round head; `top` is the crown. */
  const outline = <T extends Path>(
    path: T,
    x0: number,
    x1: number,
    y0: number,
    top: number,
    rise: number
  ) => {
    path.moveTo(x0, y0);
    path.lineTo(x1, y0);
    path.lineTo(x1, top - rise);
    path.bezierCurveTo(
      x1,
      top - rise * 0.35,
      x1 - (x1 - x0) * 0.22,
      top,
      (x0 + x1) / 2,
      top
    );
    path.bezierCurveTo(
      x0 + (x1 - x0) * 0.22,
      top,
      x0,
      top - rise * 0.35,
      x0,
      top - rise
    );
    path.lineTo(x0, y0);
    return path;
  };

  type Opening = [number, number, number, number, number, number, Material];
  const openings: Opening[] = [];
  for (const [x0, x1] of [
    [0.62, 1.78],
    [2.55, 3.67],
    [4.47, 5.6],
  ] as const)
    openings.push([x0, x1, 10.02, 11.72, 0.38, 0.09, glass]);
  for (const [x0, x1] of [
    [0.67, 1.82],
    [2.64, 3.73],
    [4.58, 5.64],
  ] as const)
    openings.push([x0, x1, 6.82, 8.58, 0.34, 0.09, glass]);
  openings.push([0.54, 1.94, 1.95, 5.42, 0.7, 0.4, door]);
  for (const [x0, x1] of [
    [2.62, 3.82],
    [4.58, 5.78],
  ] as const)
    openings.push([x0, x1, 2.86, 5.44, 0.3, 0.08, panel]);

  const face = new Shape([
    new Vector2(0, 0),
    new Vector2(W, 0),
    new Vector2(W, 12.4),
    new Vector2(0, 12.4),
  ]);
  for (const [x0, x1, y0, top, rise] of openings)
    face.holes.push(outline(new Path(), x0, x1, y0, top, rise));
  add(frontUv(new ShapeGeometry(face, 10)), wall);

  for (const [x0, x1, y0, top, rise, depth, material] of openings) {
    // The reveal and the pane at the back of it.
    const points = outline(new Shape(), x0, x1, y0, top, rise).getPoints(10);
    const position: number[] = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i]!;
      const b = points[i + 1]!;
      position.push(
        a.x,
        a.y,
        0,
        b.x,
        b.y,
        0,
        b.x,
        b.y,
        -depth,
        a.x,
        a.y,
        0,
        b.x,
        b.y,
        -depth,
        a.x,
        a.y,
        -depth
      );
    }
    const reveal = add(new ShapeGeometry(), trim);
    reveal.geometry.setAttribute(
      'position',
      new Float32BufferAttribute(position, 3)
    );
    reveal.geometry.setIndex(null);
    reveal.geometry.computeVertexNormals();
    // Its normals must look into the opening.
    const normal = reveal.geometry.attributes.normal!;
    for (let i = 0; i < normal.count; i += 1)
      normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
    frontUv(reveal.geometry);
    const pane = new ShapeGeometry(
      outline(new Shape(), x0, x1, y0, top, rise),
      10
    );
    const at = pane.attributes.position!;
    const uv: number[] = [];
    for (let i = 0; i < at.count; i += 1)
      uv.push((at.getX(i) - x0) / (x1 - x0), (at.getY(i) - y0) / (top - y0));
    pane.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    pane.translate(0, 0, -depth);
    add(pane, material);
    // The raised frame around the opening.
    if (material !== door) {
      const frame = outline(
        new Shape(),
        x0 - 0.11,
        x1 + 0.11,
        y0,
        top + 0.11,
        rise + 0.03
      );
      frame.holes.push(outline(new Path(), x0, x1, y0 + 0.01, top, rise));
      solid(frame, 0, 0.05, trim);
    }
  }

  // Sills and hoods of the two upper floors.
  for (const [x0, x1] of openings.slice(0, 3)) {
    box(x0 - 0.17, x1 + 0.17, 9.86, 10.02, 0, 0.14);
    for (const x of [x0 - 0.1, x1 - 0.02])
      box(x, x + 0.12, 9.72, 9.86, 0, 0.09);
  }
  for (const [x0, x1] of openings.slice(3, 6)) {
    box(x0 - 0.17, x1 + 0.17, 6.66, 6.82, 0, 0.14);
    for (const x of [x0 - 0.1, x1 - 0.02])
      box(x, x + 0.12, 6.52, 6.66, 0, 0.09);
    box(x0 - 0.22, x1 + 0.22, 8.84, 9.02, 0, 0.2);
    box(x0 - 0.15, x1 + 0.15, 8.74, 8.84, 0, 0.11);
  }

  /** A curved moulding: ends at `foot`, crown at `crown`. */
  const hood = (
    x0: number,
    x1: number,
    foot: number,
    crown: number,
    thick: number,
    depth: number,
    material: Material = trim
  ) => {
    const mid = (x0 + x1) / 2;
    const shape = new Shape();
    shape.moveTo(x0, foot);
    shape.quadraticCurveTo(mid, 2 * crown - foot, x1, foot);
    shape.lineTo(x1, foot - thick);
    shape.quadraticCurveTo(
      mid,
      2 * (crown - thick) - (foot - thick),
      x0,
      foot - thick
    );
    solid(shape, 0, depth, material);
  };
  // Parlour pediments over the blind windows. What sticks out is seen from
  // the side, so it sits left of and below where the photo puts it on the wall.
  for (const x of [3.21, 5.18]) {
    hood(x - 0.9, x + 0.9, 5.63, 6.08, 0.15, 0.16);
    box(x - 0.83, x + 0.83, 5.45, 5.54, 0, 0.1);
  }
  // Door hood, its two blocks and scrolled brackets.
  // The photo smears on anything this deep: it is cut in plain lit stone.
  const carved = new MeshStandardMaterial({ color: '#555555', roughness: 0.9 });
  hood(0.2, 2.25, 5.86, 6.42, 0.1, 0.4, carved);
  hood(0.3, 2.15, 5.76, 6.3, 0.09, 0.28, carved);
  for (const x of [-0.04, 1.94]) {
    box(x, x + 0.52, 5.76, 5.88, 0, 0.4, carved);
    box(x + 0.05, x + 0.47, 5.52, 5.76, 0, 0.26, carved);
  }
  box(0.36, 2.1, 5.52, 5.62, 0, 0.12, carved);
  for (const x of [0.08, 2.02]) {
    const scroll = new Shape();
    // Drawn in the depth (first number) and the height.
    scroll.moveTo(0, 4.55);
    scroll.bezierCurveTo(0.22, 4.6, 0.04, 5.0, 0.18, 5.15);
    scroll.bezierCurveTo(0.45, 5.3, 0.34, 5.55, 0.34, 5.62);
    scroll.lineTo(0, 5.62);
    const geometry = new ExtrudeGeometry(scroll, {
      depth: 0.3,
      bevelEnabled: false,
      curveSegments: 8,
    });
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(x + 0.3, 0, 0);
    add(frontUv(geometry), carved);
    box(x + 0.03, x + 0.27, 1.95, 4.55, 0, 0.09);
  }
  // Band under the parlour windows, the panels below it and the water table.
  box(2.45, W, 2.6, 2.84, 0, 0.13, wall);
  box(0, W, 0, 0.3, 0, 0.08, wall);
  // Basement windows behind the areaway.
  for (const x of [3.25, 4.95]) {
    box(x - 0.08, x + 0.93, 1.55, 1.7, 0, 0.09, wall);
    box(x, x + 0.85, 0.55, 1.55, 0, 0.02, dark);
    for (let i = 1; i < 6; i += 1)
      box(x + i * 0.14, x + i * 0.14 + 0.025, 0.55, 1.55, 0.02, 0.06, iron);
  }

  // Cornice: bed moulding, frieze, brackets, shelf.
  box(0, W, 11.98, 12.1, 0, 0.12);
  box(0, W, 12.1, 12.45, 0, 0.07);
  box(0, W, 12.45, 12.64, 0, 0.45);
  box(0, W, 12.64, 12.84, 0, 0.6);
  for (let i = 0; i < 9; i += 1) {
    const x = Math.min(0.1 + i * 0.782, W - 0.17);
    const shape = new Shape();
    shape.moveTo(0, 11.95);
    shape.bezierCurveTo(0.2, 11.98, 0.08, 12.25, 0.4, 12.32);
    shape.lineTo(0.42, 12.46);
    shape.lineTo(0, 12.46);
    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: false,
      curveSegments: 6,
    });
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(x + 0.16, 0, 0);
    add(frontUv(geometry), trim);
  }

  /** A four-cornered flat piece. */
  const quad = (corners: number[][], material: Material) => {
    const [a, b, c, d] = corners as [number[], number[], number[], number[]];
    const geometry = new BoxGeometry(1, 1, 1);
    geometry.setIndex(null);
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)
    );
    geometry.deleteAttribute('normal');
    geometry.clearGroups();
    geometry.computeVertexNormals();
    return add(frontUv(geometry), material);
  };
  // Mansard, its curb and the flat roof behind.
  quad(
    [
      [0, 12.84, 0.05],
      [W, 12.84, 0.05],
      [W, 15.3, -0.95],
      [0, 15.3, -0.95],
    ],
    slate
  );
  box(0, W, 15.22, 15.42, -1.15, -0.85);
  quad(
    [
      [0, 15.3, -0.95],
      [W, 15.3, -0.95],
      [W, 15.3, -11],
      [0, 15.3, -11],
    ],
    iron
  );
  // Dormers.
  const dormer = (
    x0: number,
    x1: number,
    windows: [number, number][],
    hx0: number,
    hx1: number
  ) => {
    const front = new Shape([
      new Vector2(x0, 12.84),
      new Vector2(x1, 12.84),
      new Vector2(x1, 14.72),
    ]);
    front.quadraticCurveTo((x0 + x1) / 2, 15.5, x0, 14.72);
    for (const [a, b] of windows)
      front.holes.push(outline(new Path(), a, b, 13.0, 14.74, 0.34));
    add(frontUv(new ShapeGeometry(front, 10)), trim).position.z = 0.02;
    for (const [a, b] of windows) {
      const pane = new ShapeGeometry(
        outline(new Shape(), a, b, 13.0, 14.74, 0.34),
        10
      );
      const at = pane.attributes.position!;
      const uv: number[] = [];
      for (let i = 0; i < at.count; i += 1)
        uv.push((at.getX(i) - a) / (b - a), (at.getY(i) - 13) / 1.74);
      pane.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      add(pane, glass).position.z = -0.08;
      const frame = outline(
        new Shape(),
        a - 0.09,
        b + 0.09,
        12.95,
        14.84,
        0.37
      );
      frame.holes.push(outline(new Path(), a, b, 13, 14.74, 0.34));
      solid(frame, -0.08, 0.07, trim);
    }
    for (const x of [x0, x1])
      quad(
        [
          [x, 12.84, 0.02],
          [x, 14.75, 0.02],
          [x, 14.75, -0.74],
          [x, 12.84, 0.02],
        ],
        trim
      );
    hood(hx0, hx1, 14.86, 15.28, 0.2, 0.2);
    // The hood runs back to the roof.
    const mid = (hx0 + hx1) / 2;
    for (let i = 0; i < 8; i += 1) {
      const point = (t: number) => [
        (1 - t) ** 2 * hx0 + 2 * t * (1 - t) * mid + t * t * hx1,
        (1 - t) ** 2 * 14.82 + 2 * t * (1 - t) * 15.66 + t * t * 14.82,
      ];
      const [ax, ay] = point(i / 8) as [number, number];
      const [bx, by] = point((i + 1) / 8) as [number, number];
      quad(
        [
          [ax, ay, 0.02],
          [bx, by, 0.02],
          [bx, by, -0.95],
          [ax, ay, -0.95],
        ],
        trim
      );
    }
  };
  dormer(0.98, 2.55, [[1.28, 2.14]], 0.72, 2.78);
  dormer(
    3.22,
    5.66,
    [
      [3.5, 4.2],
      [4.5, 5.18],
    ],
    2.98,
    5.92
  );

  // The row goes on either side: plain brick ends, seen only past neighbours.
  const sideways = (mesh: Mesh) => {
    const at = mesh.geometry.attributes.position!;
    const uv: number[] = [];
    for (let i = 0; i < at.count; i += 1)
      uv.push(-at.getZ(i) / 11, at.getY(i) / 16);
    mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  };
  for (const x of [0, W]) {
    sideways(
      quad(
        [
          [x, 0, 0],
          [x, 12.84, 0],
          [x, 12.84, -11],
          [x, 0, -11],
        ],
        side
      )
    );
    sideways(
      quad(
        [
          [x, 12.84, 0.02],
          [x, 15.3, -0.95],
          [x, 15.3, -11],
          [x, 12.84, -11],
        ],
        side
      )
    );
  }
  box(-0.02, 0.22, 12.8, 15.75, -3.2, -2.5, side);

  // The stoop: a landing, eleven steps, cheeks, balusters, rails, newels.
  const LEFT = 0.2;
  const RIGHT = 2.75;
  const TOP = 1.95;
  box(LEFT, RIGHT, 0, TOP - 0.14, 0, 0.75, stoopStone);
  box(LEFT - 0.05, RIGHT + 0.05, TOP - 0.14, TOP, 0, 0.8, tread);
  const STEPS = 11;
  const rise = TOP / STEPS;
  const going = 0.27;
  for (let i = 1; i < STEPS; i += 1) {
    const y = TOP - i * rise;
    const z = 0.75 + (i - 1) * going;
    box(
      LEFT + 0.08,
      RIGHT - 0.08,
      0,
      y - 0.05,
      z,
      z + going - 0.01,
      stoopStone
    );
    box(
      LEFT + 0.1,
      RIGHT - 0.1,
      y - rise,
      y - 0.05,
      z + going - 0.01,
      z + going,
      riser
    );
    box(LEFT + 0.06, RIGHT - 0.06, y - 0.05, y, z, z + going + 0.04, tread);
  }
  const profile = [
    [0.05, 0],
    [0.05, 0.06],
    [0.03, 0.1],
    [0.078, 0.22],
    [0.066, 0.33],
    [0.03, 0.52],
    [0.028, 0.86],
    [0.05, 0.9],
    [0.05, 1],
  ].map(([r, y]) => new Vector2(r, y));
  const turned = (x: number, z: number, y0: number, y1: number) => {
    const geometry = new LatheGeometry(profile, 8);
    geometry.scale(1, y1 - y0, 1);
    geometry.translate(x, y0, z);
    add(geometry, baluster);
  };
  /** Height of the steps at a distance from the wall. */
  const floor = (z: number) =>
    z < 0.75
      ? TOP
      : Math.max(0, TOP - (Math.floor((z - 0.75) / going) + 1) * rise);
  const END = 3.2;
  const railAt = (z: number) => (z < 0.72 ? 2.77 : 2.77 - (z - 0.72) * 0.69);
  for (const x of [0.36, 2.6]) {
    for (let z = 0.1; z < END; z += 0.215)
      turned(x, z, floor(z), railAt(z) - 0.05);
    box(x - 0.09, x + 0.09, 2.7, 2.82, 0, 0.74, rail);
    const length = Math.hypot(END - 0.72, railAt(0.72) - railAt(END));
    const slope = add(new BoxGeometry(0.18, 0.12, length), rail);
    slope.position.set(x, (railAt(0.72) + railAt(END)) / 2, (0.72 + END) / 2);
    slope.rotation.x = Math.atan(0.69);
    // The string that carries the balusters, down the open side of the steps.
    const string = new Shape();
    string.moveTo(0.72, 0);
    string.lineTo(3.45, 0);
    string.lineTo(3.45, 0.2);
    string.lineTo(0.75, 1.93);
    const geometry = new ExtrudeGeometry(string, {
      depth: 0.14,
      bevelEnabled: false,
    });
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(x + 0.02, 0, 0);
    add(frontUv(geometry), stoopStone);
    // Newel.
    const newel = 3.35;
    box(x - 0.18, x + 0.18, 0, 0.18, newel - 0.18, newel + 0.18, iron);
    box(x - 0.13, x + 0.13, 0.18, 1.08, newel - 0.13, newel + 0.13, baluster);
    box(x - 0.18, x + 0.18, 1.08, 1.2, newel - 0.18, newel + 0.18, rail);
    const ball = new SphereGeometry(0.11, 12, 8);
    ball.translate(x, 1.34, newel);
    add(ball, baluster);
    box(x - 0.05, x + 0.05, 1.2, 1.26, newel - 0.05, newel + 0.05, baluster);
  }
  // Iron railing round the areaway to the right of the stoop.
  for (let x = 2.86; x < W; x += 0.14)
    box(x, x + 0.025, 0.1, 1.0, 3.33, 3.355, iron);
  box(2.75, W, 0.93, 0.97, 3.32, 3.37, iron);
  box(2.75, W, 0, 0.12, 3.25, 3.45, riser);
  box(W - 0.1, W - 0.02, 0, 1.05, 3.3, 3.38, iron);
  return house;
};
