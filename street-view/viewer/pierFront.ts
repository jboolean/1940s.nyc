import { Group, Mesh, Shape, Vector3 } from 'three';
import type { Box, FrontLayout } from '../src/frontLayout.ts';
import type { Look } from '../src/scene.ts';
import { HEAD_HOUSE } from '../src/pier.ts';
import { slab } from './facade.ts';
import { bar, box, boxSides, Pieces } from './pieces.ts';
import { addSign } from './signs.ts';

/** Sheet metal and timber, painted at different times. All invented. */
const WALLS = [
  '#686e68',
  '#76776e',
  '#5f6566',
  '#7b7363',
  '#6d605a',
  '#5f6655',
];
const TRIMS = ['#a9a595', '#5c5a50', '#b0a58c', '#4d5550'];
const DOORS = ['#4a3a30', '#3b4a41', '#57403a', '#454a4e', '#6a5842'];
const RUST = '#6b4a35';
/** How far the walls of a shed run back over the water. */
const DEPTH = 46;
/** Doors and windows stand back in the thickness of the wall. */
const WALL = 0.5;
const OPEN_SHARE = 0.16;
const CANOPY_SHARE = 0.55;
const PILASTER = { half: 0.3, out: 0.3 };
const RIB = 0.8;

const shade = (color: string, by: number) => {
  const value = Number.parseInt(color.slice(1), 16);
  return `#${[16, 8, 0]
    .map((shift) =>
      Math.min(255, Math.round(((value >> shift) & 255) * by))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
};

type Random = () => number;

/** A pair of leaves of rails and stiles, set back in its opening. */
const addLeaves = (
  pieces: Pieces,
  [left, bottom, right, top]: Box,
  color: string,
  random: Random
) => {
  if (random() < OPEN_SHARE) {
    // Run back on its track: the dark of the shed, and a floor of planks.
    pieces.add(
      'dark',
      '#14120f',
      boxSides([left, bottom, -4], [right, top, -3.9], 'front'),
      boxSides([left - 0.02, bottom, -4], [left, top, -WALL], 'right'),
      boxSides([right, bottom, -4], [right + 0.02, top, -WALL], 'left')
    );
    pieces.add(
      'dark',
      '#4a3f33',
      boxSides([left, bottom, -4], [right, bottom + 0.01, 0], 'top')
    );
    return;
  }
  const middle = (left + right) / 2;
  const face = shade(color, 0.8 + random() * 0.35);
  const frame = shade(face, 1.3);
  for (const [a, b] of [
    [left, middle - 0.03],
    [middle + 0.03, right],
  ] as const) {
    pieces.add('paint', face, box([a, bottom, -0.46], [b, top, -0.4]));
    const tall = top - bottom;
    for (const share of [0, 0.34, 0.66, 1]) {
      const y = bottom + (tall - 0.16) * share;
      pieces.add(
        'paint',
        frame,
        boxSides([a, y, -0.4], [b, y + 0.16, -0.34], 'front', 'top', 'bottom')
      );
    }
    for (const x of [a, (a + b) / 2 - 0.07, b - 0.14]) {
      pieces.add(
        'paint',
        frame,
        boxSides(
          [x, bottom, -0.4],
          [x + 0.14, top, -0.345],
          'front',
          'left',
          'right'
        )
      );
    }
  }
};

const addWindow = (
  pieces: Pieces,
  [left, bottom, right, top]: Box,
  trim: string,
  out: number
) => {
  pieces.add(
    'transom',
    '#3f4a4c',
    boxSides([left, bottom, out], [right, top, out + 0.02], 'front')
  );
  const rail = (x1: number, y1: number, x2: number, y2: number) =>
    box([x1, y1, out], [x2, y2, out + 0.1]);
  pieces.add(
    'paint',
    trim,
    rail(left - 0.1, top, right + 0.1, top + 0.18),
    rail(left - 0.14, bottom - 0.14, right + 0.14, bottom),
    rail(left - 0.08, bottom, left, top),
    rail(right, bottom, right + 0.08, top),
    rail(left, (bottom + top) / 2 - 0.02, right, (bottom + top) / 2 + 0.02),
    ...[1, 2].map((third) => {
      const x = left + ((right - left) * third) / 3;
      return rail(x - 0.02, bottom, x + 0.02, top);
    })
  );
};

/** A wall with its openings cut out, as solid as a box, so that no joint leaks. */
const addWall = (
  pieces: Pieces,
  color: string,
  [from, to]: [number, number],
  [head, top]: [number, number],
  doors: Box[],
  out: number
) => {
  let x = from;
  for (const [left, , right] of [...doors, [to, 0, to, 0] as Box]) {
    if (left - x > 0.02) {
      pieces.add(
        'paint',
        color,
        boxSides(
          [x, -0.2, out - WALL],
          [left, head + 0.02, out],
          'front',
          'left',
          'right'
        )
      );
    }
    x = right;
  }
  pieces.add(
    'paint',
    color,
    boxSides(
      [from, head, out - WALL],
      [to, top, out],
      'front',
      'left',
      'right',
      'bottom',
      'top'
    )
  );
};

const addCornice = (
  pieces: Pieces,
  trim: string,
  [from, to]: [number, number],
  top: number,
  out: number
) => {
  pieces.add(
    'paint',
    trim,
    box(
      [from - 0.3, top - 0.28, out - 0.1],
      [to + 0.3, top + 0.08, out + 0.75]
    ),
    box(
      [from - 0.15, top - 0.55, out - 0.1],
      [to + 0.15, top - 0.28, out + 0.4]
    )
  );
  for (let x = from + 0.2; x < to - 0.2; x += 1.25) {
    pieces.add(
      'paint',
      trim,
      boxSides(
        [x, top - 0.55, out + 0.4],
        [x + 0.22, top - 0.28, out + 0.66],
        'front',
        'left',
        'right',
        'bottom'
      )
    );
  }
};

/**
 * A pier shed with its head house: doors set back between pilasters, a deep
 * cornice, and an arched or gabled front over the middle. It builds its own
 * sides and roof, which run out over the water.
 */
export const pierFacade = (layout: FrontLayout, look: Look, seed: number) => {
  let turn = seed;
  const random = () => {
    const wave = Math.sin((turn += 1) * 91.73) * 43758.5453;
    return wave - Math.floor(wave);
  };
  const pick = (choices: string[]) =>
    choices[Math.floor(random() * choices.length)]!;
  const [, , width, height] = layout.wall;
  const wall = pick(WALLS);
  const trim = pick(TRIMS);
  const door = pick(DOORS);
  const pieces = new Pieces();
  /** The layout measures down from the top; here up from the ground. */
  const up = ([a, b, c, d]: Box): Box => [a, height - d, c, height - b];
  const all = layout.groundFloor.map(({ kind, box: at }) => ({
    kind,
    at: up(at),
  }));
  const doors = all.filter(({ kind }) => kind === 'garage-door');
  const windows = all.filter(({ kind }) => kind === 'window');
  const headWidth = Math.min(HEAD_HOUSE, width - 4);
  const [a, b] = [(width - headWidth) / 2, (width + headWidth) / 2];
  const isHead = (at: Box) => at[0] >= a && at[2] <= b;
  const head = Math.max(
    ...doors.filter(({ at }) => !isHead(at)).map(({ at }) => at[3])
  );

  // The wings, each side of the head house.
  for (const [from, to] of [
    [0, a],
    [b, width],
  ] as const) {
    const own = doors
      .map(({ at }) => at)
      .filter((at) => at[0] >= from - 0.01 && at[2] <= to + 0.01);
    addWall(pieces, wall, [from, to], [head, height], own, 0);
    addCornice(pieces, trim, [from, to], height, 0);
    for (let x = from + RIB; x < to - 0.3; x += RIB) {
      const isWindow = windows.some(
        ({ at }) => x > at[0] - 0.25 && x < at[2] + 0.2
      );
      if (isWindow) continue;
      pieces.add(
        'paint',
        shade(wall, 0.86),
        boxSides(
          [x, head + 0.3, 0],
          [x + 0.07, height - 0.55, 0.05],
          'front',
          'left',
          'right'
        )
      );
    }
    if (random() < CANOPY_SHARE && own.length > 0) {
      const y = head + 0.3;
      const [left, right] = [own[0]![0] - 0.3, own.at(-1)![2] + 0.3];
      pieces.add(
        'paint',
        shade(trim, 0.7),
        box([left, y, 0], [right, y + 0.12, 1.5]),
        box([left, y - 0.2, 1.42], [right, y + 0.1, 1.5])
      );
      for (let x = left + 0.1; x < right; x += 3.2) {
        pieces.add(
          'iron',
          '#2c2c2a',
          bar(new Vector3(x, y + 1.5, 0.05), new Vector3(x, y + 0.1, 1.4), 0.05)
        );
      }
    }
  }
  // Pilasters stand between the bays.
  const posts = [
    0.3,
    ...doors.slice(1).map(({ at }, index) => (doors[index]!.at[2] + at[0]) / 2),
    width - 0.3,
  ].filter((x) => x <= a + 0.01 || x >= b - 0.01);
  for (const x of posts) {
    const { half, out } = PILASTER;
    pieces.add(
      'paint',
      trim,
      box([x - half, -0.1, 0], [x + half, height - 0.5, out]),
      box([x - half - 0.1, -0.1, 0], [x + half + 0.1, 0.7, out + 0.1]),
      box(
        [x - half - 0.08, height - 0.85, 0],
        [x + half + 0.08, height - 0.55, out + 0.08]
      )
    );
  }
  for (const { at } of doors.filter(({ at }) => !isHead(at))) {
    addLeaves(pieces, at, door, random);
  }
  for (const { at } of windows) addWindow(pieces, at, trim, 0.01);

  // The head house stands taller and a step forward.
  const OUT = 0.6;
  const rise = 1.4 + random() * 1.6;
  const tall = height + rise;
  const paint = shade(wall, 1.12);
  const gate = doors.filter(({ at }) => isHead(at)).map(({ at }) => at);
  const gateTop = gate[0]?.[3] ?? 5.4;
  addWall(pieces, paint, [a, b], [gateTop, tall], gate, OUT);
  for (const at of gate) addLeaves(pieces, at, door, () => 0.5 + random() / 2);
  addCornice(pieces, trim, [a, b], tall, OUT);
  for (const x of [a + 0.45, b - 0.45]) {
    pieces.add(
      'paint',
      trim,
      box([x - 0.45, -0.1, OUT], [x + 0.45, tall + 0.5, OUT + 0.3]),
      box([x - 0.55, tall + 0.5, OUT - 0.1], [x + 0.55, tall + 0.75, OUT + 0.4])
    );
  }
  const middle = width / 2;
  const isArched = random() < 0.5;
  const crest = 1.6 + random() * 1.2;
  const gable = new Shape().moveTo(a + 0.9, tall - 0.3);
  gable.lineTo(b - 0.9, tall - 0.3).lineTo(b - 0.9, tall + 0.5);
  if (isArched) {
    gable.quadraticCurveTo(middle, tall + 2 * crest, a + 0.9, tall + 0.5);
  } else {
    gable.lineTo(middle, tall + crest + 0.5).lineTo(a + 0.9, tall + 0.5);
  }
  pieces.add('paint', paint, slab(gable.closePath(), OUT));
  // A coping along the top of the gable, and a flagpole.
  const along = Array.from({ length: 9 }, (_, index) => {
    const share = index / 8;
    const x = a + 0.9 + (b - a - 1.8) * share;
    const y = isArched
      ? tall + 0.5 + 4 * crest * share * (1 - share)
      : tall + 0.5 + crest * (1 - Math.abs(2 * share - 1));
    return new Vector3(x, y, OUT);
  });
  for (const [index, to] of along.slice(1).entries()) {
    pieces.add('paint', trim, bar(along[index]!, to, 0.32));
  }
  pieces.add(
    'iron',
    '#2c2c2a',
    bar(
      new Vector3(middle, tall + crest, OUT - 0.2),
      new Vector3(middle, tall + crest + 4, OUT - 0.2),
      0.08
    )
  );
  // The arch over the way in.
  const reach = gate.length > 0 ? (gate.at(-1)![2] - gate[0]![0]) / 2 : 3;
  const arch = (radius: number) =>
    new Shape()
      .moveTo(middle - radius, gateTop)
      .absarc(middle, gateTop, radius, Math.PI, 0, true)
      .closePath();
  const flat = Math.min(1, (tall - gateTop - 2.4) / reach);
  const fan = (radius: number) =>
    slab(arch(radius), 0.04)
      .translate(0, -gateTop, 0)
      .scale(1, flat, 1)
      .translate(0, gateTop, 0);
  pieces.add('paint', trim, fan(reach + 0.35).translate(0, 0, OUT));
  pieces.add(
    'transom',
    '#3a4446',
    fan(reach - 0.05).translate(0, 0, OUT + 0.03)
  );
  for (const angle of [30, 60, 90, 120, 150]) {
    const [x, y] = [Math.cos, Math.sin].map((of) =>
      of((angle * Math.PI) / 180)
    );
    pieces.add(
      'paint',
      trim,
      bar(
        new Vector3(middle, gateTop, OUT + 0.09),
        new Vector3(
          middle + x! * reach,
          gateTop + y! * reach * flat,
          OUT + 0.09
        ),
        0.07
      )
    );
  }
  for (const x of [a + 1.5, b - 1.5]) {
    addWindow(
      pieces,
      [x - 0.45, gateTop + 0.5, x + 0.45, gateTop + 2],
      trim,
      OUT
    );
  }

  // Rust runs from the cornice and the joints.
  for (let index = 0; index < width / 2.5; index += 1) {
    const x = 0.4 + random() * (width - 0.8);
    const z = x > a && x < b ? OUT : 0;
    const from = z > 0 ? tall - 0.6 : height - 0.6;
    const long = 0.4 + random() * random() * 3;
    pieces.add(
      'cloth',
      shade(RUST, 0.8 + random() * 0.6),
      boxSides(
        [x, from - long, z],
        [x + 0.04 + random() * 0.1, from, z + 0.012],
        'front'
      )
    );
  }

  // Long side walls with their frames, and a low pitched roof.
  const side = shade(wall, 0.82);
  pieces.add(
    'paint',
    side,
    boxSides([0, -0.2, -DEPTH], [width, height, -WALL], 'left', 'right', 'back')
  );
  for (let z = -4; z > -DEPTH; z -= 4.5) {
    for (const x of [0, width]) {
      pieces.add(
        'paint',
        trim,
        boxSides(
          [x - 0.12, -0.2, z],
          [x + 0.12, height, z + 0.3],
          'front',
          'left',
          'right'
        )
      );
    }
  }
  const roof = new Shape()
    .moveTo(0, height - 0.3)
    .lineTo(width, height - 0.3)
    .lineTo(width / 2, height + 1.2)
    .closePath();
  pieces.add(
    'paint',
    '#46484a',
    slab(roof, DEPTH - WALL).translate(0, 0, -DEPTH)
  );

  const group: Group = pieces.build();
  for (const sign of layout.signs) {
    const board = addSign(sign, layout, look, Math.floor(seed)) as Mesh;
    board.position.z = OUT + 0.06;
    group.add(board);
  }
  return group;
};
