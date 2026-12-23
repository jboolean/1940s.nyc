import {
  MathUtils,
  Path,
  Shape,
  ShapeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Box, FrontLayout } from '../src/frontLayout.ts';
import {
  fireEscapeOf,
  PLATFORM,
  STAIRS,
  type FireEscape,
} from '../src/fireEscape.ts';
import type { Look } from '../src/scene.ts';
import { stoopOf } from '../src/stoop.ts';
import type { KitMaterial } from './materials.ts';
import { bar, box, Pieces, run } from './pieces.ts';
import { addSign } from './signs.ts';
import { addFence, addStoop } from './stoops.ts';

const REVEAL = 0.2;
const SHOP_REVEAL = 0.35;
const FRAME = 0.07;
const GLASS_BACK = 0.04;
const ROOM_DEPTH = 0.9;
const ARCH_RISE = 0.18;
const CORNICE_OUT = { none: 0.12, simple: 0.42, bracketed: 0.68 };

export type Opening = {
  left: number;
  right: number;
  bottom: number;
  top: number;
  kind: 'window' | 'door' | 'show-window' | 'garage-door' | 'basement-window';
  arch: number;
};

/** The wall material and color of a front. */
const wallOf = ({ material, painted, colors }: Look) => {
  const kinds: Record<string, KitMaterial> = {
    brick: painted ? 'pressed' : 'brick',
    brownstone: 'stucco',
    limestone: 'stone',
    'terra-cotta': 'stone',
    'cast-iron': 'paint',
    stucco: 'stucco',
    wood: 'paint',
    metal: 'paint',
    concrete: 'stucco',
  };
  return [kinds[material] ?? 'brick', colors.wall] as const;
};

/** Every window and door of a layout that has room. */
export const openingsOf = (layout: FrontLayout, look: Look) => {
  const [, , width, height] = layout.wall;
  const openings: Opening[] = [];
  const add = ([a, b, c, d]: Box, kind: Opening['kind']) => {
    const EDGE = 0.05;
    const opening = {
      left: Math.max(EDGE, a),
      right: Math.min(width - EDGE, c),
      bottom: Math.max(EDGE, height - d),
      top: Math.min(height - EDGE, height - b),
      kind,
      arch:
        kind === 'window' && look.windowHead !== 'flat'
          ? (c - a) * ARCH_RISE
          : 0,
    };
    const clashes = openings.some(
      (other) =>
        opening.left < other.right + EDGE &&
        opening.right > other.left - EDGE &&
        opening.bottom < other.top + EDGE &&
        opening.top > other.bottom - EDGE
    );
    const isTiny =
      opening.right - opening.left < 0.3 || opening.top - opening.bottom < 0.3;
    if (!clashes && !isTiny) openings.push(opening);
  };
  for (const { kind, box: at } of layout.groundFloor) {
    if (kind !== 'wall-panel') add(at, kind);
  }
  for (const [top, bottom] of layout.rows) {
    for (const [left, right] of layout.columns) {
      add([left, top, right, bottom], 'window');
    }
  }
  return openings;
};

/** Draws an opening's edge, with its arch. */
export const outline = <T extends Path>(
  path: T,
  { left, right, bottom, top, arch }: Opening
) => {
  path
    .moveTo(left, bottom)
    .lineTo(right, bottom)
    .lineTo(right, top - arch);
  if (arch > 0) {
    path.quadraticCurveTo((left + right) / 2, top + arch, left, top - arch);
  } else {
    path.lineTo(left, top);
  }
  path.closePath();
  return path;
};

/** A window with its sill, head, sash, glass and shade. */
const addWindow = (
  pieces: Pieces,
  opening: Opening,
  look: Look,
  random: () => number
) => {
  const { left, right, bottom, top, arch, kind } = opening;
  const { colors } = look;
  const [width, middle] = [right - left, (left + right) / 2];
  const back = -REVEAL;
  const head = top - arch;

  pieces.add(
    'stone',
    colors.trim,
    box([left - 0.1, bottom - 0.13, -0.05], [right + 0.1, bottom, 0.09]),
    box(
      [left - 0.06, bottom - 0.18, -0.05],
      [right + 0.06, bottom - 0.13, 0.04]
    )
  );
  if (kind === 'window') {
    if (look.windowHead === 'hooded') {
      const hood = new Shape()
        .moveTo(left - 0.2, head)
        .quadraticCurveTo(middle, top + arch + 0.02, right + 0.2, head)
        .lineTo(right + 0.2, head + 0.17)
        .quadraticCurveTo(middle, top + arch + 0.24, left - 0.2, head + 0.17)
        .closePath();
      pieces.add('stone', colors.trim, slab(hood, 0.2));
      for (const x of [left - 0.13, right + 0.13]) {
        pieces.add(
          'stone',
          colors.trim,
          box([x - 0.06, head - 0.24, 0], [x + 0.06, head + 0.02, 0.12]),
          box([x - 0.045, head - 0.34, 0], [x + 0.045, head - 0.24, 0.07])
        );
      }
    } else if (look.windowHead === 'arched') {
      const lintel = new Shape()
        .moveTo(left - 0.08, head)
        .quadraticCurveTo(middle, top + arch, right + 0.08, head)
        .lineTo(right + 0.14, head + 0.2)
        .quadraticCurveTo(middle, top + arch + 0.24, left - 0.14, head + 0.2)
        .closePath();
      pieces.add('stone', colors.trim, slab(lintel, 0.05));
    } else {
      pieces.add(
        'stone',
        colors.trim,
        box([left - 0.12, top, -0.05], [right + 0.12, top + 0.2, 0.035])
      );
    }
  }

  const sash = colors.sash;
  const rail = bottom + (head - bottom) * 0.5;
  pieces.add(
    'paint',
    sash,
    box([left, bottom, back], [left + FRAME, top, back + 0.09]),
    box([right - FRAME, bottom, back], [right, top, back + 0.09]),
    box([left, bottom, back], [right, bottom + FRAME, back + 0.1]),
    box([left, head - FRAME, back], [right, top, back + 0.09]),
    box([left, rail - 0.03, back], [right, rail + 0.03, back + 0.07])
  );
  const uprights = look.panes >= 6 ? 3 : look.panes >= 2 ? 2 : 1;
  for (let pane = 1; pane < uprights; pane += 1) {
    const x = left + (width * pane) / uprights;
    pieces.add(
      'paint',
      sash,
      box([x - 0.013, bottom, back + 0.01], [x + 0.013, head, back + 0.05])
    );
  }
  if (look.panes >= 6) {
    for (const y of [(bottom + rail) / 2, (rail + head) / 2]) {
      pieces.add(
        'paint',
        sash,
        box([left, y - 0.013, back + 0.01], [right, y + 0.013, back + 0.05])
      );
    }
  }
  pieces.add(
    'glass',
    '#30363a',
    box([left, bottom, back - 0.01], [right, top, back + 0.015])
  );
  const drawn = random();
  if (drawn > 0.18) {
    const end = head - (head - bottom) * Math.min(0.95, drawn * 0.75);
    pieces.add(
      'cloth',
      colors.blind,
      box([left, end, back - 0.06], [right, top, back - GLASS_BACK])
    );
  }
  addRoom(pieces, '#1a1917', opening, -REVEAL - 0.02, -ROOM_DEPTH);
};

/** A closed box behind the glass, so that no wall shows from inside. */
const addRoom = (
  pieces: Pieces,
  color: string,
  { left, right, bottom, top }: Opening,
  front: number,
  back: number
) =>
  pieces.add(
    'dark',
    color,
    box([left, bottom, back], [right, top, back + 0.02]),
    box([left, bottom, back], [left + 0.02, top, front]),
    box([right - 0.02, bottom, back], [right, top, front]),
    box([left, top - 0.02, back], [right, top, front]),
    box([left, bottom, back], [right, bottom + 0.02, front])
  );

/** A flat shape given thickness, from the wall outwards. */
const slab = (shape: Shape, out: number) => {
  const face = new ShapeGeometry(shape).translate(0, 0, out);
  const points = shape.getPoints(8);
  const edges = points.map((point, index) => {
    const next = points[(index + 1) % points.length]!;
    return new ShapeGeometry(
      new Shape()
        .moveTo(0, 0)
        .lineTo(Math.hypot(next.x - point.x, next.y - point.y), 0)
        .lineTo(Math.hypot(next.x - point.x, next.y - point.y), out)
        .lineTo(0, out)
        .closePath()
    )
      .rotateX(Math.PI / 2)
      .rotateZ(Math.atan2(next.y - point.y, next.x - point.x))
      .translate(point.x, point.y, out);
  });
  return joined([face, ...edges]);
};

const joined = (parts: BufferGeometry[]) =>
  mergeGeometries(parts.map((part) => part.toNonIndexed()));

const addDoor = (pieces: Pieces, opening: Opening, look: Look) => {
  const { left, right, bottom, top, kind } = opening;
  const { colors } = look;
  if (kind === 'garage-door') {
    const back = -0.15;
    pieces.add(
      'paint',
      colors.door,
      box([left, bottom, back - 0.04], [right, top, back])
    );
    const panels = Math.max(2, Math.round((right - left) / 0.7));
    for (let index = 0; index <= panels; index += 1) {
      const x = left + ((right - left) * index) / panels;
      pieces.add(
        'paint',
        colors.door,
        box([x - 0.04, bottom, back], [x + 0.04, top, back + 0.03])
      );
    }
    for (const y of [bottom + 0.08, (bottom + top) / 2, top - 0.08]) {
      pieces.add(
        'paint',
        colors.door,
        box([left, y - 0.06, back], [right, y + 0.06, back + 0.03])
      );
    }
    return;
  }
  const back = -SHOP_REVEAL;
  const transom = top - Math.min(0.55, (top - bottom) * 0.2);
  pieces.add(
    'paint',
    colors.door,
    box([left, bottom, back - 0.05], [right, transom, back]),
    box([left, transom, back - 0.04], [right, transom + 0.07, back + 0.05]),
    box([left, bottom, back], [left + 0.09, top, back + 0.06]),
    box([right - 0.09, bottom, back], [right, top, back + 0.06])
  );
  const inner = [left + 0.2, right - 0.2] as const;
  const tall = transom - bottom;
  pieces.add(
    'paint',
    colors.door,
    box(
      [inner[0], bottom + 0.15, back],
      [inner[1], bottom + tall * 0.33, back + 0.025]
    )
  );
  pieces.add(
    'glass',
    '#30363a',
    box(
      [inner[0], bottom + tall * 0.42, back],
      [inner[1], transom - 0.15, back + 0.012]
    ),
    box([left + 0.09, transom + 0.07, back - 0.02], [right - 0.09, top, back])
  );
  if (look.shopfront) return;
  // A surround with a hood, as on the row houses.
  pieces.add(
    'stone',
    colors.trim,
    box([left - 0.26, bottom, 0], [left - 0.02, top + 0.05, 0.13]),
    box([right + 0.02, bottom, 0], [right + 0.26, top + 0.05, 0.13]),
    box([left - 0.3, top + 0.05, 0], [right + 0.3, top + 0.4, 0.16]),
    run(
      [
        [0, top + 0.4],
        [0.2, top + 0.4],
        [0.3, top + 0.5],
        [0.34, top + 0.5],
        [0.34, top + 0.58],
        [0, top + 0.64],
      ],
      left - 0.42,
      right + 0.42
    )
  );
};

const SHOP = {
  glass: '#262b2e',
  room: '#211f1d',
  curtain: '#8a8273',
  card: '#a39b86',
  goods: ['#3a342d', '#4b443a', '#544a3e', '#5f594e', '#3f4142', '#4a3a31'],
};
const pick = <T>(choices: T[], share: number) =>
  choices[Math.min(choices.length - 1, Math.floor(share * choices.length))]!;

const addShopWindow = (
  pieces: Pieces,
  opening: Opening,
  look: Look,
  random: () => number
) => {
  const { left, right, bottom, top } = opening;
  const { colors } = look;
  const back = -0.12;
  pieces.add(
    'paint',
    colors.storefront,
    box([left, bottom, back - 0.03], [left + 0.06, top, back + 0.06]),
    box([right - 0.06, bottom, back - 0.03], [right, top, back + 0.06]),
    box([left, top - 0.06, back - 0.03], [right, top, back + 0.06]),
    box([left, bottom, back - 0.03], [right, bottom + 0.07, back + 0.09]),
    box([left, top - 0.62, back - 0.02], [right, top - 0.57, back + 0.05])
  );
  // Two panes, so that little of the shop shows by day.
  pieces.add(
    'glass',
    SHOP.glass,
    box([left, bottom, back], [right, top, back + 0.012]),
    box([left, bottom, back - 0.02], [right, top, back - 0.012])
  );
  addRoom(pieces, SHOP.room, opening, back - 0.03, -1);
  const width = right - left;
  if (random() < 0.3) {
    // A curtain on a rod, as in a restaurant or an office.
    pieces.add(
      'cloth',
      SHOP.curtain,
      box(
        [left + 0.06, bottom + 0.05, -0.24],
        [right - 0.06, bottom + (top - bottom) * 0.42, -0.22]
      )
    );
    return;
  }
  // Goods stand close together on two steps, dim behind the glass.
  for (const [level, z] of [
    [0.05, -0.38],
    [0.3, -0.62],
  ] as const) {
    pieces.add(
      'cloth',
      SHOP.goods[0]!,
      box([left, bottom, z - 0.24], [right, bottom + level, z])
    );
    for (let x = left + 0.1; x < right - 0.2;) {
      const wide = 0.07 + random() * 0.13;
      pieces.add(
        'cloth',
        pick(SHOP.goods, random()),
        box(
          [x, bottom + level, z - 0.16],
          [x + wide, bottom + level + 0.08 + random() * 0.2, z - 0.05]
        )
      );
      x += wide + 0.02 + random() * 0.06;
    }
  }
  if (width > 1.4 && random() < 0.4) {
    const x = left + width * (0.2 + random() * 0.45);
    pieces.add(
      'cloth',
      SHOP.card,
      box(
        [x, bottom + 0.85, back - 0.04],
        [x + 0.42, bottom + 1.15, back - 0.03]
      )
    );
  }
};

const addCornice = (pieces: Pieces, layout: FrontLayout, look: Look) => {
  const [, , width, height] = layout.wall;
  const tall = layout.cornice ? layout.cornice[1] - layout.cornice[0] : 0.35;
  const out = CORNICE_OUT[look.cornice];
  const [top, low] = [height + 0.06, height - tall];
  const color = look.colors.trim;
  pieces.add(
    'paint',
    color,
    run(
      [
        [0, low],
        [0.07, low],
        [0.09, low + 0.08],
        [0.05, low + 0.12],
        [0.05, top - tall * 0.42],
        [out * 0.55, top - tall * 0.34],
        [out * 0.6, top - tall * 0.24],
        [out * 0.92, top - tall * 0.2],
        [out, top - tall * 0.06],
        [out, top],
        [0, top],
      ],
      0,
      width
    )
  );
  if (look.cornice !== 'bracketed') return;
  const brackets = Math.max(2, Math.round(width / 1.15));
  for (let index = 0; index <= brackets; index += 1) {
    const x = 0.12 + ((width - 0.24) * index) / brackets;
    const lower = low - tall * 0.12;
    const upper = top - tall * 0.28;
    pieces.add(
      'paint',
      color,
      run(
        [
          [0, lower],
          [0.1, lower],
          [0.14, lower + (upper - lower) * 0.3],
          [out * 0.4, lower + (upper - lower) * 0.6],
          [out * 0.62, upper],
          [0, upper],
        ],
        x - 0.08,
        x + 0.08
      )
    );
  }
  for (let x = 0.06; x < width - 0.12; x += 0.2) {
    pieces.add(
      'paint',
      color,
      box(
        [x, top - tall * 0.42, 0.04],
        [x + 0.11, top - tall * 0.33, out * 0.5]
      )
    );
  }
};

/** Iron platforms with rails, and the stairs between them. */
const addFireEscape = (
  pieces: Pieces,
  { left, right, levels, flights }: FireEscape,
  color: string
) => {
  const { depth, rail } = PLATFORM;
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const iron = (...parts: BufferGeometry[]) =>
    pieces.add('iron', color, ...parts);
  for (const level of levels) {
    for (let out = 0.06; out <= depth; out += 0.085) {
      iron(box([left, level - 0.03, out - 0.014], [right, level, out + 0.014]));
    }
    for (const up of [0.04, rail * 0.5, rail]) {
      iron(
        bar(at(left, level + up, depth), at(right, level + up, depth), 0.03),
        bar(at(left, level + up, 0), at(left, level + up, depth), 0.03),
        bar(at(right, level + up, 0), at(right, level + up, depth), 0.03)
      );
    }
    const bars = Math.max(4, Math.round((right - left) / 0.15));
    for (let step = 0; step <= bars; step += 1) {
      const x = left + ((right - left) * step) / bars;
      iron(bar(at(x, level, depth), at(x, level + rail, depth), 0.016));
    }
    for (const x of [left + 0.1, right - 0.1]) {
      iron(
        bar(at(x, level - 0.04, depth - 0.05), at(x, level - 0.8, 0.02), 0.035)
      );
    }
  }
  for (const { from, to, top, bottom } of flights) {
    for (const out of [STAIRS.near, STAIRS.far]) {
      iron(
        bar(at(from, top, out), at(to, bottom, out), 0.045),
        bar(at(from, top + 0.75, out), at(to, bottom + 0.75, out), 0.022)
      );
    }
    const steps = Math.round((top - bottom) / 0.23);
    for (let step = 1; step < steps; step += 1) {
      const share = step / steps;
      const x = from + (to - from) * share;
      const y = top + (bottom - top) * share;
      iron(
        box(
          [x - 0.09, y - 0.012, STAIRS.near],
          [x + 0.09, y + 0.012, STAIRS.far]
        )
      );
    }
  }
  // The drop ladder below the lowest platform.
  const lowest = levels.at(-1);
  if (lowest === undefined) return;
  const x = right - 0.5;
  const foot = Math.max(2.6, lowest - 3);
  for (const side of [-0.2, 0.2]) {
    iron(
      bar(at(x + side, lowest + 0.6, depth), at(x + side, foot, depth), 0.03)
    );
  }
  for (let y = foot + 0.15; y < lowest; y += 0.3) {
    iron(bar(at(x - 0.2, y, depth), at(x + 0.2, y, depth), 0.02));
  }
};

/** Builds a drawn front in 3D, from its layout and its record. */
export const facade = (
  layout: FrontLayout,
  look: Look,
  seed: number,
  /** A side wall has no cornice, door or shopfront of its own. */
  isSideWall: boolean
) => {
  const [, , width, height] = layout.wall;
  const pieces = new Pieces();
  let turn = seed;
  const random = () => MathUtils.seededRandom((turn += 1));
  const [material, color] = wallOf(look);
  const openings = openingsOf(layout, look);

  const wall = new Shape()
    .moveTo(0, 0)
    .lineTo(width, 0)
    .lineTo(width, height)
    .lineTo(0, height)
    .closePath();
  wall.holes = openings.map((opening) => outline(new Path(), opening));
  pieces.add(material, color, new ShapeGeometry(wall, 8));
  for (const opening of openings) {
    const { left, right, bottom, top, arch, kind } = opening;
    const deep =
      kind === 'door' || kind === 'show-window' ? SHOP_REVEAL : REVEAL;
    pieces.add(
      material,
      color,
      box([left - 0.02, bottom, -deep], [left, top - arch, 0]),
      box([right, bottom, -deep], [right + 0.02, top - arch, 0]),
      box([left, bottom - 0.02, -deep], [right, bottom, 0]),
      box(
        [left, top - arch * 0.4, -deep],
        [right, top - arch * 0.4 + 0.02, -0.01]
      )
    );
    if (kind === 'window' || kind === 'basement-window') {
      addWindow(pieces, opening, look, random);
    } else if (kind === 'show-window') {
      addShopWindow(pieces, opening, look, random);
    } else {
      addDoor(pieces, opening, look);
    }
  }

  const shops = openings.filter(({ kind }) => kind === 'show-window');
  if (look.shopfront && shops.length > 0) {
    const top = Math.max(...shops.map((shop) => shop.top)) + 0.05;
    const band = 0.72;
    const wood = look.colors.storefront;
    const sill = Math.min(...shops.map((shop) => shop.bottom));
    for (const { left, right } of shops) {
      pieces.add(
        'paint',
        wood,
        box([left - 0.02, 0, 0], [right + 0.02, sill, 0.07]),
        box([left + 0.12, 0.12, 0.05], [right - 0.12, sill - 0.12, 0.085])
      );
    }
    for (const x of [0.02, width - 0.22]) {
      pieces.add('paint', wood, box([x, 0, 0], [x + 0.2, top, 0.12]));
    }
    pieces.add(
      'paint',
      wood,
      box([0, top, 0], [width, top + band, 0.1]),
      run(
        [
          [0, top + band],
          [0.12, top + band],
          [0.3, top + band + 0.1],
          [0.3, top + band + 0.17],
          [0, top + band + 0.24],
        ],
        0,
        width
      )
    );
  } else if (!isSideWall && !look.shopfront) {
    const sill = Math.min(...openings.map(({ bottom }) => bottom), 1);
    if (sill > 0.25) {
      pieces.add(
        'stone',
        look.colors.trim,
        box([0, 0, 0], [width, 0.22, 0.05])
      );
    }
  }
  if (!isSideWall) addCornice(pieces, layout, look);
  const fireEscape = fireEscapeOf(layout);
  if (fireEscape) addFireEscape(pieces, fireEscape, look.colors.iron);
  const stoop = stoopOf(layout);
  if (stoop) addStoop(pieces, stoop, look);
  if (look.fence && !isSideWall) {
    addFence(pieces, width, stoop, look.colors.iron);
  }

  const group = pieces.build();
  layout.signs.forEach((sign, index) => {
    if (sign.text && !sign.hanging) {
      group.add(addSign(sign, layout, look, seed + index));
    }
  });
  return group;
};
