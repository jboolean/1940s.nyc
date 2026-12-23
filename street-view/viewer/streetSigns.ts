import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import type { PlanPoint } from '../src/planMath.ts';
import type { StreetSign } from '../src/scene.ts';
import { seeded } from '../src/seed.ts';
import { fitLine } from '../src/signLetters.ts';
import type { Pieces } from './pieces.ts';

/**
 * Street name signs as the tax photos show them. What they are copied from is
 * in process/street-signs.md.
 *
 * Every sign is made along +x, from the pole outwards, and then turned.
 */
const IRON = '#2a2e2d';
const ENAMEL = { ground: '#1d1a62', ink: '#f2f0e8' };
const RIVET = '#aaa89f';
const ARROW = { ground: '#e9e6da', ink: '#23211f' };
/** Texture pixels for each metre. */
const SHARP = 1100;

/** The iron frame with its rectangular and its oval window, in metres. */
const HUMP = {
  width: 0.65,
  /** The rectangle, and the whole height with the hump. */
  height: 0.225,
  top: 0.385,
  /** Half the hump, where it leaves the rectangle and at its crown. */
  foot: 0.225,
  crown: 0.13,
  window: { width: 0.565, height: 0.15 },
  oval: { width: 0.285, height: 0.115, y: 0.295 },
  thick: 0.026,
};
const FLAT = { width: 0.6, height: 0.205, rim: 0.024, thick: 0.034 };
/** Shares of the length are measured on a photo by Weegee of two of them. */
const ARROW_SIZE = {
  width: 0.8,
  height: 0.212,
  body: 0.122,
  head: 0.215,
  flare: 0.272,
  notch: 0.1,
  thick: 0.012,
};
/** The straight part between tail and head, where straps can hold it. */
const HOLD = {
  middle: (ARROW_SIZE.flare + 0.045 + ARROW_SIZE.width - ARROW_SIZE.head) / 2,
  apart: 0.18,
  /** From the middle of the height to the rivets. */
  up: ARROW_SIZE.body / 2 - 0.0095,
};

type Paint = (context: CanvasRenderingContext2D) => void;

/** Painted once for each wording. The canvas is in metres, y up. */
const painted = new Map<string, MeshStandardMaterial>();
const paint = (
  key: string,
  [width, height]: [number, number],
  roughness: number,
  draw: Paint
) => {
  let material = painted.get(key);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * SHARP);
    canvas.height = Math.round(height * SHARP);
    const context = canvas.getContext('2d')!;
    context.setTransform(SHARP, 0, 0, -SHARP, 0, canvas.height);
    draw(context);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    material = new MeshStandardMaterial({ map, roughness });
    painted.set(key, material);
  }
  return material;
};

/** Letters a line, centred on x, standing on y. */
const letter = (
  context: CanvasRenderingContext2D,
  text: string,
  [x, y]: [number, number],
  [room, height]: [number, number]
) => {
  const line = fitLine(text, room, height);
  context.fillStyle = ENAMEL.ink;
  context.beginPath();
  for (const { letter: glyph, x: start } of line.letters) {
    for (const outline of glyph.outlines) {
      outline.forEach(([dx, dy], index) => {
        const dot = [
          x - line.width / 2 + (start + dx) * line.condensed * line.size,
          y + dy * line.size,
        ] as const;
        if (index === 0) context.moveTo(...dot);
        else context.lineTo(...dot);
      });
      context.closePath();
    }
  }
  context.fill('evenodd');
};

const KINDS: [RegExp, string][] = [
  [/ Street$/, ' ST.'],
  [/ Avenue$/, ' AVE.'],
  [/ Place$/, ' PL.'],
  [/ Road$/, ' RD.'],
];
/** The name as the signs write it: WASHINGTON ST., W. 4 ST. */
export const signName = (name: string) => {
  const kind = KINDS.find(([ending]) => ending.test(name));
  return (kind ? name.replace(...kind) : name)
    .replace(/^(West|East) (?=\d)/, (side) => `${side[0]}. `)
    .toUpperCase();
};
/** In the hump a numbered street goes without "ST.", as on the real signs. */
const crossingName = (name: string) =>
  signName(name).replace(/(?<=\d) ST\.$/, '');

/** A flat outline, lettered on both faces, at x and y of its own picture. */
const twoFaces = (
  shape: Shape,
  [width, height]: [number, number],
  thick: number,
  /** Where the picture of the back begins, when it has one of its own. */
  hasOwnBack = false
) => {
  const face = (isBack: boolean): BufferGeometry => {
    const geometry = new ShapeGeometry(shape, 10);
    const position = geometry.getAttribute('position');
    const uv: number[] = [];
    for (let index = 0; index < position.count; index += 1) {
      const u = position.getX(index) / width;
      const v = position.getY(index) / height;
      uv.push(isBack ? 1 - u : u, hasOwnBack ? (v + (isBack ? 0 : 1)) / 2 : v);
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    if (!isBack) return geometry.translate(0, 0, thick / 2);
    // Turned over, the outline must run the other way round to be seen.
    const order = geometry.getIndex()!;
    for (let index = 0; index < order.count; index += 3) {
      const first = order.getX(index);
      order.setX(index, order.getX(index + 1));
      order.setX(index + 1, first);
    }
    geometry.computeVertexNormals();
    return geometry.translate(0, 0, -thick / 2);
  };
  return mergeGeometries([face(false), face(true)]);
};

/** The rim of a plate, without its faces. */
const rimOf = (shape: Shape, thick: number) => {
  const whole = new ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
  }).translate(0, 0, -thick / 2);
  const { start, count } = whole.groups[1]!;
  const rim = new BufferGeometry();
  for (const [name, attribute] of Object.entries(whole.attributes)) {
    const size = attribute.itemSize;
    rim.setAttribute(
      name,
      new Float32BufferAttribute(
        attribute.array.slice(start * size, (start + count) * size),
        size
      )
    );
  }
  return rim;
};

/** The outline of the frame, from the pole (x = 0), with its foot at y = 0. */
const humpOutline = (inset: number) => {
  const { width, height, top, foot, crown } = HUMP;
  const middle = width / 2;
  const [right, up, high] = [width - inset, height - inset, top - inset];
  const round = 0.035;
  const shape = new Shape();
  shape.moveTo(inset, inset);
  shape.lineTo(right - round, inset);
  shape.quadraticCurveTo(right, inset, right, inset + round);
  shape.lineTo(right, up - round);
  shape.quadraticCurveTo(right, up, right - round, up);
  shape.lineTo(middle + foot + 0.02, up);
  shape.bezierCurveTo(
    middle + crown + 0.03,
    up,
    middle + crown + 0.05,
    high,
    middle + 0.05,
    high
  );
  shape.lineTo(middle - 0.05, high);
  shape.bezierCurveTo(
    middle - crown - 0.05,
    high,
    middle - crown - 0.03,
    up,
    middle - foot - 0.02,
    up
  );
  shape.lineTo(inset, up);
  shape.closePath();
  return shape;
};

const rectangle = <T extends Path>(
  path: T,
  [x1, y1]: [number, number],
  [x2, y2]: [number, number]
) => {
  path.moveTo(x1, y1);
  path.lineTo(x2, y1);
  path.lineTo(x2, y2);
  path.lineTo(x1, y2);
  path.closePath();
  return path;
};

const flat = (shape: Shape, thick: number) =>
  new ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
    curveSegments: 10,
  }).translate(0, 0, -thick / 2);

/** The way from the pole, as an angle for `rotateY` in the item's own frame. */
const angleOf = ([x, z]: PlanPoint, turn: number) => Math.atan2(-z, x) - turn;

type Place = { angle: number; x: number; y: number; z?: number };
const put = <T extends BufferGeometry>(
  geometry: T,
  { angle, x, y, z = 0 }: Place
) => geometry.translate(x, y, z).rotateY(angle);

const lettered = (geometry: BufferGeometry, material: MeshStandardMaterial) => {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
};

/** The humpback sign: the street in the plate, the crossing one in the hump. */
const humpback = (pieces: Pieces, sign: StreetSign, place: Place) => {
  const { width, height, top, window, oval, thick } = HUMP;
  const frame = humpOutline(0);
  const middle = width / 2;
  const low = (height - window.height) / 2;
  frame.holes.push(
    rectangle(
      new Path(),
      [middle - window.width / 2, low],
      [middle + window.width / 2, low + window.height]
    ),
    new Path().absellipse(
      middle,
      oval.y,
      oval.width / 2,
      oval.height / 2,
      0,
      2 * Math.PI,
      false,
      0
    ) as Path
  );
  pieces.add('iron', IRON, put(flat(frame, thick), place));
  const material = paint(
    `hump|${sign.name}|${sign.crossing}`,
    [width, top],
    0.3,
    (context) => {
      context.fillStyle = ENAMEL.ground;
      context.fillRect(0, 0, width, top);
      letter(
        context,
        signName(sign.name),
        [middle, height / 2 - 0.041],
        [window.width - 0.05, 0.082]
      );
      const words = crossingName(sign.crossing);
      letter(context, words, [middle, oval.y - 0.0215], [0.222, 0.043]);
    }
  );
  return lettered(
    put(twoFaces(humpOutline(0.008), [width, top], 0.006), place),
    material
  );
};

/**
 * The heavy block capitals of the arrow, as strokes of one width in a letter 1
 * high. Round letters have cut corners. Points beyond 0 and 1 are cut flat.
 */
const STROKE = 0.21;
const S = STROKE / 2;
const CUT = 0.15;
type Strokes = { width: number; lines: [number, number][][] };
const BLOCK: Record<string, Strokes> = {
  O: {
    width: 0.72,
    lines: [
      [
        [0.36, 1 - S],
        [0.615 - CUT, 1 - S],
        [0.615, 1 - S - CUT],
        [0.615, S + CUT],
        [0.615 - CUT, S],
        [S + CUT, S],
        [S, S + CUT],
        [S, 1 - S - CUT],
        [S + CUT, 1 - S],
        [0.36, 1 - S],
      ],
    ],
  },
  N: {
    width: 0.78,
    lines: [
      [
        [S, 0],
        [S, 1],
      ],
      [
        [S, 1.04],
        [0.78 - S, -0.04],
      ],
      [
        [0.78 - S, 0],
        [0.78 - S, 1],
      ],
    ],
  },
  E: {
    width: 0.62,
    lines: [
      [
        [0.62, 1 - S],
        [S, 1 - S],
        [S, S],
        [0.62, S],
      ],
      [
        [S, 0.5],
        [0.54, 0.5],
      ],
    ],
  },
  '-': {
    width: 0.48,
    lines: [
      [
        [0, 0.47],
        [0.48, 0.47],
      ],
    ],
  },
  W: {
    width: 1.1,
    lines: [
      [
        [0.09, 1.1],
        [0.32, 0.03],
        [0.55, 0.92],
        [0.78, 0.03],
        [1.01, 1.1],
      ],
    ],
  },
  A: {
    width: 0.86,
    lines: [
      [
        [0.07, -0.1],
        [0.43, 0.93],
        [0.79, -0.1],
      ],
      [
        [0.22, 0.27],
        [0.64, 0.27],
      ],
    ],
  },
  Y: {
    width: 0.84,
    lines: [
      [
        [0.06, 1.1],
        [0.42, 0.44],
        [0.78, 1.1],
      ],
      [
        [0.42, 0.5],
        [0.42, 0],
      ],
    ],
  },
  P: {
    width: 0.68,
    lines: [
      [
        [S, 0],
        [S, 1 - S],
        [0.575 - CUT, 1 - S],
        [0.575, 1 - S - CUT],
        [0.575, 0.42 + CUT],
        [0.575 - CUT, 0.42],
        [S, 0.42],
      ],
    ],
  },
  L: {
    width: 0.58,
    lines: [
      [
        [S, 1],
        [S, S],
        [0.58, S],
      ],
    ],
  },
  I: {
    width: STROKE,
    lines: [
      [
        [S, 0],
        [S, 1],
      ],
    ],
  },
  C: {
    width: 0.7,
    lines: [
      [
        [0.595, 0.64],
        [0.595, 1 - S - CUT],
        [0.595 - CUT, 1 - S],
        [S + CUT, 1 - S],
        [S, 1 - S - CUT],
        [S, S + CUT],
        [S + CUT, S],
        [0.595 - CUT, S],
        [0.595, S + CUT],
        [0.595, 0.36],
      ],
    ],
  },
  D: {
    width: 0.72,
    lines: [
      [
        [0.3, 1 - S],
        [0.615 - CUT, 1 - S],
        [0.615, 1 - S - CUT],
        [0.615, S + CUT],
        [0.615 - CUT, S],
        [S, S],
        [S, 1 - S],
        [0.32, 1 - S],
      ],
    ],
  },
  T: {
    width: 0.66,
    lines: [
      [
        [0, 1 - S],
        [0.66, 1 - S],
      ],
      [
        [0.33, 1],
        [0.33, 0],
      ],
    ],
  },
  '.': {
    width: STROKE,
    lines: [
      [
        [S, 0],
        [S, 0.2],
      ],
    ],
  },
};
const GAP = 0.15;

/** Writes in those capitals, as wide as asked, with its middle at x. */
const block = (
  context: CanvasRenderingContext2D,
  text: string,
  [x, y]: [number, number],
  [width, height]: [number, number]
) => {
  const glyphs = [...text].map((character) => BLOCK[character]!);
  const own =
    glyphs.reduce((sum, glyph) => sum + glyph.width, 0) +
    GAP * (glyphs.length - 1);
  context.save();
  context.translate(x - width / 2, y);
  context.scale(width / own, height);
  context.beginPath();
  context.rect(-1, 0, own + 2, 1);
  context.clip();
  context.lineWidth = STROKE;
  context.lineJoin = 'miter';
  for (const { width: wide, lines } of glyphs) {
    for (const line of lines) {
      context.beginPath();
      for (const dot of line) context.lineTo(...dot);
      context.stroke();
    }
    context.translate(wide + GAP, 0);
  }
  context.restore();
};

/**
 * No two hang alike: the owner's pictures show them turned on their poles,
 * crooked and curved along their length. One arrow in three is bent, and none so far that it
 * points another way.
 */
const wear = (seed: string) => {
  const between = (what: string, most: number) =>
    (seeded(seed, what) * 2 - 1) * most;
  const isBent = seeded(seed, 'is bent') < 0.35;
  return {
    /** Turned round its pole, and out of level, in radians. */
    turned: between('turned', 0.13),
    roll: between('roll', 0.075),
    bend: {
      head: between('head', isBent ? 1.3 : 0.12),
      tail: between('tail', isBent ? 1 : 0.12),
    },
  };
};

/** The Police Department's arrow, pointing along +x. */
/** Cuts a sheet small enough to curve. */
const FINE = new TessellateModifier(0.07, 6);

const arrow = (pieces: Pieces, place: Place, seed: string) => {
  const { roll, bend } = wear(seed);
  /** Hangs a part of the arrow as crooked and bent as the arrow is. */
  const hang = <T extends BufferGeometry>(part: T) => {
    const middle = ARROW_SIZE.height / 2;
    part.translate(-HOLD.middle, -middle, 0);
    const position = part.getAttribute('position');
    for (let index = 0; index < position.count; index += 1) {
      // Held in the middle, each end curves away along its length.
      const x = position.getX(index);
      const past = Math.max(0, Math.abs(x) - HOLD.apart / 2);
      const by = past ** 2 * (x > 0 ? bend.head : bend.tail);
      position.setZ(index, position.getZ(index) + by);
    }
    part.rotateZ(roll).translate(HOLD.middle, middle, 0);
    part.computeVertexNormals();
    return put(part, place);
  };
  const { width, height, body, head, flare, notch, thick } = ARROW_SIZE;
  const [low, high] = [(height - body) / 2, (height + body) / 2];
  const shape = new Shape();
  shape.moveTo(width, height / 2);
  shape.lineTo(width - head - 0.022, height);
  shape.lineTo(width - head, high);
  shape.lineTo(flare + 0.045, high);
  shape.lineTo(flare, height);
  shape.lineTo(0, height);
  shape.lineTo(notch, height / 2);
  shape.lineTo(0, 0);
  shape.lineTo(flare, 0);
  shape.lineTo(flare + 0.045, low);
  shape.lineTo(width - head, low);
  shape.lineTo(width - head - 0.022, 0);
  shape.closePath();
  const material = paint('one-way', [width, height * 2], 0.5, (context) => {
    context.fillStyle = ARROW.ground;
    context.fillRect(0, 0, width, height * 2);
    context.strokeStyle = ARROW.ink;
    // The front, where it points right, is the upper half of the picture.
    for (const [y, isLeft] of [
      [height, false],
      [0, true],
    ] as const) {
      const at = (x: number) => (isLeft ? width - x : x);
      block(context, 'ONE-WAY', [at(0.408), y + 0.065], [0.55, 0.082]);
      block(context, 'POLICE', [at(0.142), y + 0.172], [0.18, 0.028]);
      block(context, 'DEPT.', [at(0.142), y + 0.012], [0.135, 0.028]);
    }
  });
  pieces.add('paint', ARROW.ground, hang(FINE.modify(rimOf(shape, thick))));
  for (const side of [-1, 1]) {
    for (const up of [-1, 1]) {
      const rivet = new SphereGeometry(0.0065, 8, 6)
        .scale(1, 1, 1.7)
        .translate(
          HOLD.middle + (side * HOLD.apart) / 2,
          height / 2 + up * HOLD.up,
          0
        );
      pieces.add('iron', RIVET, hang(rivet));
    }
  }
  return lettered(
    hang(FINE.modify(twoFaces(shape, [width, height], thick, true))),
    material
  );
};

/** Whether traffic goes the way the sign reaches from its corner. */
const goesOut = ({ out, toward }: StreetSign) =>
  toward![0] * out[0] + toward![1] * out[1] > 0;

/** On a lamp: a pair at right angles, each held by an iron band. */
export const addLampSigns = (
  pieces: Pieces,
  signs: StreetSign[],
  turn: number,
  seed: string
): Mesh[] => {
  const LOW = 4.25;
  const SHAFT = 0.075;
  pieces.add(
    'iron',
    IRON,
    ...[0.02, 0.17].map((up) =>
      new CylinderGeometry(SHAFT + 0.014, SHAFT + 0.014, 0.05, 14).translate(
        0,
        LOW + up + 0.02,
        0
      )
    ),
    new CylinderGeometry(SHAFT + 0.004, SHAFT + 0.004, 0.24, 14).translate(
      0,
      LOW + 0.115,
      0
    )
  );
  return signs.flatMap((sign) => {
    const own = `${seed}|${sign.name}`;
    const { turned } = wear(own);
    const angle = angleOf(sign.out, turn) + turned;
    const board = humpback(pieces, sign, { angle, x: SHAFT, y: LOW });
    if (!sign.toward) return [board];
    // It hangs from the sign alone, on two straps, and clears the pole.
    const isOut = goesOut(sign);
    const start = SHAFT + 0.03;
    const end = start + ARROW_SIZE.width;
    const y = LOW - 0.03 - ARROW_SIZE.height;
    const held = isOut ? start + HOLD.middle : end - HOLD.middle;
    const foot = y + ARROW_SIZE.height / 2 + HOLD.up - 0.012;
    for (const side of [-1, 1]) {
      const x = held + (side * HOLD.apart) / 2;
      for (const face of [-1, 1]) {
        const strap = new BoxGeometry(0.02, LOW + 0.03 - foot, 0.004).translate(
          x,
          (LOW + 0.03 + foot) / 2,
          face * (ARROW_SIZE.thick / 2 + 0.002)
        );
        pieces.add('iron', IRON, strap.rotateY(angle));
      }
    }
    return [
      board,
      arrow(
        pieces,
        {
          angle: angleOf(sign.toward, turn) + turned,
          x: isOut ? start : -end,
          y,
        },
        own
      ),
    ];
  });
};

/** Where the plates and arrows of the West Village post are, in metres. */
export const POST_SIGNS = { plates: [3.0, 2.785], arrows: [2.4, 2.15] };

/** On the short iron post: two framed plates across its top. */
export const addPostSigns = (
  pieces: Pieces,
  signs: StreetSign[],
  turn: number,
  seed: string
): Mesh[] => {
  const { width, height, rim, thick } = FLAT;
  // The crossing street is the upper plate, as at Bleecker and Charles.
  const order = signs.toReversed();
  const plates = order.map((sign, index) => {
    const place = {
      angle: angleOf(sign.out, turn) + wear(`${seed}|${sign.name}`).turned,
      x: -width / 2,
      y: POST_SIGNS.plates[index]!,
    };
    const frame = rectangle(new Shape(), [0, 0], [width, height]);
    frame.holes.push(
      rectangle(new Path(), [rim, rim], [width - rim, height - rim])
    );
    pieces.add('iron', IRON, put(flat(frame, thick), place));
    const material = paint(
      `flat|${sign.name}`,
      [width, height],
      0.3,
      (context) => {
        context.fillStyle = ENAMEL.ground;
        context.fillRect(0, 0, width, height);
        letter(
          context,
          signName(sign.name),
          [width / 2, height / 2 - 0.044],
          [width - 2 * rim - 0.05, 0.088]
        );
      }
    );
    const shape = rectangle(
      new Shape(),
      [0.01, 0.01],
      [width - 0.01, height - 0.01]
    );
    return lettered(
      put(twoFaces(shape, [width, height], 0.026), place),
      material
    );
  });
  const arrows = order
    .filter(({ toward }) => toward)
    .map((sign, index) => {
      // Bolted flat against the pole, on two bars that iron bands hold.
      const POLE = 0.053;
      const own = `${seed}|${sign.name}|arrow`;
      const side = goesOut(sign) ? 1 : -1;
      const place = {
        angle: angleOf(sign.toward!, turn) + wear(own).turned,
        x: -HOLD.middle,
        y: POST_SIGNS.arrows[index]!,
        z: side * (POLE + 0.006 + ARROW_SIZE.thick / 2),
      };
      for (const up of [-1, 1]) {
        const y = place.y + ARROW_SIZE.height / 2 + up * HOLD.up;
        pieces.add(
          'iron',
          IRON,
          new CylinderGeometry(POLE + 0.004, POLE + 0.004, 0.018, 14).translate(
            0,
            y,
            0
          ),
          new BoxGeometry(HOLD.apart + 0.03, 0.018, 0.012)
            .translate(0, y, side * POLE)
            .rotateY(place.angle)
        );
      }
      return arrow(pieces, place, own);
    });
  return [...plates, ...arrows];
};
