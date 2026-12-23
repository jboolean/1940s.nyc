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
import { patchedWall, weatherWall } from './drawnWall.ts';
import { Glazing } from './glazing.ts';
import type { KitMaterial } from './materials.ts';
import { addPierFront } from './pierFront.ts';
import { bar, box, boxSides, Pieces, run } from './pieces.ts';
import { addShopfronts } from './shopfront.ts';
import { addSign } from './signs.ts';
import { addFence, addStoop } from './stoops.ts';

const CURVE_STEPS = 6;
const REVEAL = 0.2;
const SHOP_REVEAL = 0.35;
const FRAME = 0.07;
/** Wider windows than this are of lofts, with many panes. */
const LOFT_SASH_METERS = 1.32;
/** Lintels are cut to one height for a front. */
const LINTEL = { low: 0.14, more: 0.16 };
const ARCH_RISE = 0.18;
const CORNICE_OUT = { none: 0.12, simple: 0.42, bracketed: 0.68 };

/** Paint over a photographed door, which is a middle grey. */
const DOOR_PAINTS = ['#a8b0a2', '#b59a86', '#9aa3a8', '#b3a88c', '#a08078'];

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

/** A window with its sill and head. */
const addWindow = (
  pieces: Pieces,
  glazing: Glazing,
  opening: Opening,
  look: Look,
  lintel: number
) => {
  const { left, right, bottom, top, arch, kind } = opening;
  const { colors } = look;
  const [width, middle] = [right - left, (left + right) / 2];
  const back = -REVEAL;
  const head = top - arch;

  pieces.add(
    'stone',
    colors.trim,
    boxSides(
      [left - 0.1, bottom - 0.13, -0.05],
      [right + 0.1, bottom, 0.09],
      ...(['left', 'right', 'bottom', 'top', 'front'] as const)
    ),
    boxSides(
      [left - 0.06, bottom - 0.18, 0],
      [right + 0.06, bottom - 0.13, 0.04],
      ...(['left', 'right', 'bottom', 'front'] as const)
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
          boxSides(
            [x - 0.06, head - 0.24, 0],
            [x + 0.06, head + 0.02, 0.12],
            ...(['left', 'right', 'bottom', 'front'] as const)
          ),
          boxSides(
            [x - 0.045, head - 0.34, 0],
            [x + 0.045, head - 0.24, 0.07],
            ...(['left', 'right', 'bottom', 'front'] as const)
          )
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
        boxSides(
          [left - 0.12, top, -0.05],
          [right + 0.12, top + lintel, 0.035],
          ...(['left', 'right', 'bottom', 'top', 'front'] as const)
        )
      );
    }
  }

  // The photographed window brings its own sashes, shade and curtains.
  pieces.add(
    'paint',
    colors.sash,
    boxSides(
      [left, bottom, back],
      [left + FRAME, top, back + 0.06],
      'front',
      'right'
    ),
    boxSides(
      [right - FRAME, bottom, back],
      [right, top, back + 0.06],
      'front',
      'left'
    ),
    boxSides(
      [left, bottom, back],
      [right, bottom + FRAME, back + 0.07],
      'front',
      'top'
    ),
    boxSides(
      [left, head - FRAME, back],
      [right, top, back + 0.06],
      'front',
      'bottom'
    )
  );
  glazing.add(
    width > LOFT_SASH_METERS ? 'loft-window' : 'window',
    { left, right, bottom, top },
    back + 0.01
  );
};

/** A flat shape given thickness, from the wall outwards. */
export const slab = (shape: Shape, out: number) => {
  const face = new ShapeGeometry(shape, CURVE_STEPS).translate(0, 0, out);
  const points = shape.getPoints(CURVE_STEPS);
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

const addDoor = (
  pieces: Pieces,
  glazing: Glazing,
  opening: Opening,
  look: Look,
  doorPaint: string
) => {
  const { left, right, bottom, top, kind } = opening;
  const { colors } = look;
  if (kind === 'garage-door') {
    const doors = Math.max(1, Math.round((right - left) / (top - bottom)));
    for (let door = 0; door < doors; door += 1) {
      const at = (share: number) => left + ((right - left) * share) / doors;
      glazing.add(
        'garage-door',
        { left: at(door), right: at(door + 1), bottom, top },
        -0.15,
        undefined,
        doorPaint
      );
    }
    return;
  }
  const back = -SHOP_REVEAL;
  const transom = top - Math.min(0.55, (top - bottom) * 0.2);
  if (look.shopfront) {
    glazing.add('shop-door', { left, right, bottom, top: transom }, back);
    pieces.add(
      'paint',
      colors.door,
      box([left, transom, back], [right, transom + 0.07, back + 0.05]),
      box([left, bottom, back], [left + 0.05, top, back + 0.04]),
      box([right - 0.05, bottom, back], [right, top, back + 0.04])
    );
    pieces.add(
      'transom',
      '#4f5552',
      box([left, transom + 0.07, back - 0.02], [right, top, back])
    );
    return;
  }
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
    'transom',
    '#4f5552',
    box(
      [inner[0], bottom + tall * 0.42, back],
      [inner[1], transom - 0.15, back + 0.012]
    ),
    box([left + 0.09, transom + 0.07, back - 0.02], [right - 0.09, top, back])
  );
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
export const addFireEscape = (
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
      iron(bar(at(left, level, out), at(right, level, out), 0.029));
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

  const glazing = new Glazing(random);
  const lintel = LINTEL.low + random() * LINTEL.more;
  const doorPaint = DOOR_PAINTS[Math.floor(random() * DOOR_PAINTS.length)]!;
  pieces.add(material, color, ...patchedWall(width, height, openings));
  for (const opening of openings) {
    const { left, right, bottom, top, arch, kind } = opening;
    const deep =
      kind === 'door' || kind === 'show-window' ? SHOP_REVEAL : REVEAL;
    pieces.add(
      material,
      color,
      // Only the faces that look into the opening.
      boxSides([left - 1, bottom, -deep], [left, top - arch, 0], 'right'),
      boxSides([right, bottom, -deep], [right + 1, top - arch, 0], 'left'),
      boxSides([left, bottom - 1, -deep], [right, bottom, 0], 'top'),
      boxSides(
        [left, top - arch * 0.4, -deep],
        [right, top + 1, -0.01],
        'bottom'
      )
    );
    if (kind === 'window' || kind === 'basement-window') {
      addWindow(pieces, glazing, opening, look, lintel);
    } else if (kind !== 'show-window') {
      addDoor(pieces, glazing, opening, look, doorPaint);
    }
  }

  if (look.isPier) {
    addPierFront(pieces, layout, openings, look, random);
  } else if (look.shopfront) {
    addShopfronts(pieces, glazing, layout, openings, look, random);
  } else if (!isSideWall) {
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
  weatherWall(group, material, height, openings, seed);
  glazing.addTo(group);
  layout.signs.forEach((sign, index) => {
    if (sign.text && !sign.hanging) {
      group.add(addSign(sign, layout, look, Math.floor(seed) + index * 17));
    }
  });
  return group;
};
