/**
 * 367 Bleecker Street at Charles Street (block 621 lot 33) in 1940: four brick
 * floors under a slate mansard, with the Daniel Reeves grocery on the corner.
 * Measured from three photos solved together; see `front` for the two frames.
 */
import {
  BoxGeometry,
  type BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  Path,
  type ShaderMaterial,
  Shape,
  ShapeGeometry,
  ExtrudeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from '../page.ts';
import type { Pair, Photo } from '../projector.ts';

const WIDTH = 7.9;
const DEPTH = 13.2;
/** Underside of the cornice. */
const BRICK_TOP = 14.25;
const ROOF = 17.44;

/** Windows, per floor from the first: sill top, spring of the arch. */
const FLOORS = [
  [4.776, 6.794],
  [8.18, 10.01],
  [11.36, 13.12],
] as const;
/** Left and right edge along each front (Charles Street from the corner). */
const BLEECKER_BAYS = [
  [0.91, 2.03],
  [3.4, 4.52],
  [5.91, 7.04],
] as const;
const CHARLES_BAYS = [
  [0.5, 1.655],
  [6.79, 7.97],
  [9.24, 10.39],
  [11.67, 12.82],
] as const;

type Seen = [number, number];
const pair = (x: number, y: number, z: number, seen: Seen): Pair => ({
  at: [x, y, z],
  seen,
});
export const photos: Photo[] = [
  {
    id: 'nynyma_rec0040_1_00621_0033',
    start: [21.5, 1, 25.4],
    pairs: [
      pair(0.909, 13.117, 0, [291.8, 320.5]),
      pair(2.029, 13.117, 0, [331.6, 312.9]),
      pair(7.038, 13.117, 0, [523.7, 277.1]),
      pair(5.906, 11.388, 0, [474.7, 363.4]),
      pair(0.909, 4.776, 0, [275.3, 677.4]),
      pair(3.397, 8.192, 0, [371, 521.6]),
      pair(7.038, 4.776, 0, [509.5, 669]),
      pair(WIDTH, 0, 0, [536.7, 902.7]),
      pair(WIDTH, 13.112, -0.502, [570.8, 279.2]),
      pair(WIDTH, 4.776, -1.655, [581, 677.4]),
      pair(WIDTH, 13.133, -6.792, [685, 370.3]),
      pair(WIDTH, 4.777, -7.969, [692.2, 709]),
      pair(WIDTH, 10.018, -11.67, [748.4, 535.6]),
      pair(WIDTH, 4.777, -12.825, [756.9, 727.8]),
      pair(WIDTH, 13.133, -12.825, [764.4, 436.4]),
    ],
    masks: [
      // The hydrant and the box beside it.
      [
        [387, 850],
        [414, 850],
        [412, 875],
        [416, 922],
        [382, 922],
        [386, 880],
      ],
      // The woman in the shop door.
      [
        [407, 814],
        [436, 814],
        [436, 888],
        [410, 888],
      ],
      // Lumber above the sign.
      [
        [554, 680],
        [596, 684],
        [596, 693],
        [554, 688],
      ],
      // Lamp post, two men, handcart and the railing of the areaway.
      [
        [617, 864],
        [619, 845],
        [619, 834],
        [657, 837],
        [658, 826],
        [677, 818],
        [679, 752],
        [711, 752],
        [711, 815],
        [711, 826],
        [745, 828],
        [748, 822],
        [768, 822],
        [768, 910],
        [606, 910],
        [606, 884],
      ],
    ],
  },
  {
    id: 'nynyma_rec0040_1_00621_0034',
    start: [20.4, 1.2, 24.2],
    pairs: [
      pair(0.909, 13.117, 0, [616.5, 263.2]),
      pair(2.029, 11.388, 0, [657, 325]),
      pair(4.52, 13.117, 0, [748.4, 215.1]),
      pair(7.038, 13.117, 0, [854.1, 177.6]),
      pair(0.909, 4.776, 0, [623.5, 620]),
      pair(3.397, 8.192, 0, [709.7, 453]),
      pair(7.038, 4.776, 0, [862.4, 593]),
      pair(WIDTH, 0, 0, [908.6, 833]),
      pair(WIDTH, 13.112, -0.502, [906.5, 171.9]),
      pair(WIDTH, 11.342, -1.655, [935.4, 272.7]),
      pair(WIDTH, 8.191, -0.502, [911.9, 417.8]),
      pair(WIDTH, 4.776, -1.655, [942.2, 595.1]),
    ],
    masks: [
      // The hydrant and the box behind it.
      [
        [750, 788],
        [775, 788],
        [775, 850],
        [748, 850],
      ],
      // The man with the hat.
      [
        [655, 768],
        [662, 750],
        [678, 750],
        [688, 800],
        [690, 845],
        [655, 845],
      ],
      // The black border of the negative.
      [
        [972, 0],
        [1000, 0],
        [1000, 1500],
        [972, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 26],
        [0, 26],
      ],
    ],
  },
  {
    id: 'nynyma_rec0040_1_00621_0078',
    start: [23, 3.2, -40.7],
    pairs: [
      pair(WIDTH, 13.112, -0.502, [123.2, 572.4]),
      pair(WIDTH, 11.342, -1.655, [138.5, 628.2]),
      pair(WIDTH, 13.133, -6.792, [208.8, 522.9]),
      pair(WIDTH, 11.344, -7.969, [229.4, 583.2]),
      pair(WIDTH, 13.133, -12.825, [317.9, 464.1]),
      pair(WIDTH, 11.344, -11.67, [296.5, 550]),
      pair(WIDTH, 8.171, -9.237, [254.7, 697.4]),
      pair(WIDTH, 6.79, -12.825, [327.6, 738.2]),
      pair(WIDTH, 4.777, -12.825, [330, 826.3]),
      pair(WIDTH, 4.777, -6.792, [218.9, 840.8]),
      pair(WIDTH, 4.775, -0.502, [130, 853.2]),
      pair(WIDTH, 6.801, -1.655, [143.2, 782.1]),
    ],
    masks: [
      // People, the parked car and the railings.
      [
        [95, 948],
        [164, 948],
        [176, 967],
        [208, 964],
        [260, 964],
        [262, 955],
        [285, 938],
        [287, 906],
        [352, 906],
        [352, 1070],
        [95, 1070],
      ],
    ],
  },
];

/** Where the photos show nothing: a well seen piece of the same stuff. */
type Fill = {
  color: string;
  /** A bare piece in photo 0, repeated like tiles: corner, along, up. */
  patch?: [Vector3, Vector3, Vector3];
  /** The place mirrored about this x, for the unseen half of the shop door. */
  mirrorX?: number;
  /** Brighter than this is sky, not the building. */
  sky?: number;
  /** Makes the repeated piece darker or lighter. */
  tone?: number;
  /** Below this height the repeated piece takes over from the photo. */
  fadeBelow?: number;
  /** The half beyond `mirrorX` is always the other half, turned over. */
  isTwin?: boolean;
  /** Below this height only the colour: the hydrant stood in both photos. */
  plainBelow?: number;
};
/**
 * The wrapped photo of the kit, widened: it asks several photos in turn, is
 * stricter about what hides what, and ends with a piece of the same wall.
 */
const wrapOf =
  (kit: Kit) =>
  (
    order: number[],
    {
      color,
      patch,
      mirrorX,
      sky = 2,
      tone = 1,
      fadeBelow,
      isTwin,
      plainBelow = -9,
    }: Fill
  ) => {
    const material: ShaderMaterial = kit.photo(0, { color });
    const all = [0, 1, 2].map((number) => kit.photo(number).uniforms);
    for (const [i, uniforms] of all.entries())
      for (const key of ['photo', 'mask', 'depth', 'toPhoto', 'from'])
        material.uniforms[`${key}${i}`] = uniforms[key]!;
    const [corner, along, up] = patch ?? [0, 0, 0].map(() => new Vector3());
    Object.assign(material.uniforms, {
      corner: { value: corner },
      along: { value: along },
      up: { value: up },
    });
    const ask = (number: number) => `
      vec4 look${number}(vec3 at3, vec3 facing, bool strict) {
        vec4 seen = toPhoto${number} * vec4(at3, 1.0);
        vec3 at = seen.xyz / seen.w * 0.5 + 0.5;
        if (seen.w < 0.0 || any(lessThan(at.xy, vec2(0.006))) || any(greaterThan(at.xy, vec2(0.994)))) return vec4(0.0);
        if (texture2D(mask${number}, at.xy).r > 0.5) return vec4(0.0);
        float slant = dot(facing, normalize(from${number} - at3));
        if (strict && slant < 0.12) return vec4(0.0);
        if (strict && seen.w > away(texture2D(depth${number}, at.xy).r) + 0.05 + 0.02 / max(slant, 0.1)) return vec4(0.0);
        vec3 c = texture2D(photo${number}, at.xy).rgb * ${[1, 1, 0.69][number]!.toFixed(2)};
        if (c.r > ${sky.toFixed(2)}) return vec4(0.0);
        ${
          sky < 0.6
            ? `for (int i = 1; i < 4; i++) if (texture2D(photo${number}, at.xy + vec2(0.0, 0.0008 * float(i))).r > 0.74) return vec4(0.0);`
            : ''
        }
        return vec4(c, 1.0);
      }`;
    material.fragmentShader = `
      ${[0, 1, 2].map((n) => `uniform sampler2D photo${n}, mask${n}, depth${n}; uniform mat4 toPhoto${n}; uniform vec3 from${n};`).join('\n')}
      uniform vec3 fill, corner, along, up; uniform bool showsUnseen;
      varying vec3 place; varying vec2 vUv; varying vec3 side;
      float away(float d) { float z = d * 2.0 - 1.0; return 300.0 / (500.3 - z * 499.7); }
      float fold(float v) { return 1.0 - abs(mod(v, 2.0) - 1.0); }
      ${[0, 1, 2].map(ask).join('\n')}
      void main() {
        vec3 facing = normalize(side);
        vec4 c = vec4(0.0);
        ${isTwin ? `vec3 here = vec3(${mirrorX!.toFixed(3)} - abs(place.x - ${mirrorX!.toFixed(3)}), place.yz);` : ''}
        ${order.map((n) => `if (c.a < 0.5) c = look${n}(${isTwin ? 'here' : 'place'}, facing, true);`).join('\n')}
        if (place.y < ${plainBelow.toFixed(2)}) c = vec4(0.0);
        bool open = c.a > 0.5;
        ${mirrorX === undefined || isTwin ? '' : `vec3 other = vec3(${(2 * mirrorX).toFixed(3)} - place.x, place.yz); vec3 turned = facing * vec3(-1.0, 1.0, 1.0);${order.map((n) => `if (c.a < 0.5) c = look${n}(other, turned, true);`).join('\n')}`}
        ${
          patch
            ? `vec4 piece = look0(corner + along * fold((place.x + place.z) / length(along)) + up * fold(place.y / length(up)), facing, false) * vec4(vec3(${tone.toFixed(2)}), 1.0);
        if (c.a < 0.5) c = piece;
        ${fadeBelow ? `else c = mix(piece, c, smoothstep(${(fadeBelow - 0.7).toFixed(2)}, ${fadeBelow.toFixed(2)}, place.y));` : ''}`
            : ''
        }
        // Grain, so that a plain colour does not stand out beside the film.
        if (c.a < 0.5) c.rgb = fill * (0.8 + 0.4 * fract(sin(dot(floor(place * 60.0), vec3(12.99, 78.23, 37.72))) * 43758.5));
        if (!open && showsUnseen) c.rgb = vec3(1.0, 0.2, 0.6);
        gl_FragColor = vec4(c.rgb, 1.0);
        #include <colorspace_fragment>
      }`;
    return material;
  };

type Point = [number, number];
const outline = (points: Point[]) =>
  new Shape(points.map(([x, y]) => new Vector2(x, y)));
/** An opening with a segmental arch: left, right, bottom, spring, rise. */
const arched = <T extends Path>(
  path: T,
  [l, r, b, s]: [number, number, number, number],
  rise = 0.13
) => {
  path.moveTo(l, b);
  path.lineTo(r, b);
  path.lineTo(r, s);
  for (let i = 1; i <= 8; i += 1) {
    const t = i / 8;
    path.lineTo(r + (l - r) * t, s + rise * 4 * t * (1 - t));
  }
  path.lineTo(l, b);
  return path;
};
const slab = (shape: Shape, from: number, to: number) =>
  new ExtrudeGeometry(shape, {
    depth: to - from,
    bevelEnabled: false,
  }).translate(0, 0, from);
const box = (
  l: number,
  r: number,
  b: number,
  t: number,
  n: number,
  f: number
) =>
  new BoxGeometry(r - l, t - b, f - n).translate(
    (l + r) / 2,
    (b + t) / 2,
    (n + f) / 2
  );
const flat = (shape: Shape, out: number) =>
  new ShapeGeometry(shape).translate(0, 0, out);
/** A profile (out, up) drawn along the edge of the building. */
const sweep = (profile: Point[], ways: { at: Point; out: Point }[]) => {
  const parts: BufferGeometry[] = [];
  const corner = ({ at, out }: (typeof ways)[number], [o, y]: Point) =>
    new Vector3(at[0] + out[0] * o, y, at[1] + out[1] * o);
  const face = (points: Vector3[]) => {
    const geometry = new ShapeGeometry(
      outline([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ])
    );
    points.forEach((p, i) =>
      geometry.attributes.position!.setXYZ(i, p.x, p.y, p.z)
    );
    // The shape is turned over, so that its normals look outward.
    geometry.computeVertexNormals();
    return geometry;
  };
  for (let i = 1; i < ways.length; i += 1)
    profile.forEach((point, k) => {
      const next = profile[(k + 1) % profile.length]!;
      parts.push(
        face([
          corner(ways[i - 1]!, next),
          corner(ways[i]!, next),
          corner(ways[i]!, point),
          corner(ways[i - 1]!, point),
        ])
      );
    });
  for (const way of [ways[0]!, ways.at(-1)!]) {
    const cap = new ShapeGeometry(outline(profile));
    const { position, normal } = cap.attributes;
    const other = way === ways[0] ? ways[1]! : ways.at(-2)!;
    const away = new Vector2(
      way.at[0] - other.at[0],
      way.at[1] - other.at[1]
    ).normalize();
    for (let i = 0; i < position!.count; i += 1) {
      const p = corner(way, [position!.getX(i), position!.getY(i)]);
      position!.setXYZ(i, p.x, p.y, p.z);
      normal!.setXYZ(i, away.x, 0, away.y);
    }
    parts.push(cap);
  }
  return parts;
};
const around = (left: number, end: number) => [
  { at: [left, 0] as Point, out: [0, 1] as Point },
  { at: [WIDTH, 0] as Point, out: [1, 1] as Point },
  { at: [WIDTH, -end] as Point, out: [1, 0] as Point },
];

export const build = (kit: Kit) => {
  const wrap = wrapOf(kit);
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const bleeckerBrick: Fill['patch'] = [
    v(2.25, 7, 0),
    v(0.95, 0, 0),
    v(0, 5.5, 0),
  ];
  const charlesBrick: Fill['patch'] = [
    v(WIDTH, 5.2, -2.1),
    v(0, 0, -4.2),
    v(0, 8, 0),
  ];
  const slate: Fill['patch'] = [
    v(3.25, 15.75, -0.12),
    v(1.05, 0, 0),
    v(0, 1.4, -0.33),
  ];
  const materials = {
    bleeckerWall: wrap([0, 1], { color: '#636363', patch: bleeckerBrick }),
    charlesWall: wrap([0, 2], {
      color: '#9f9f9f',
      patch: charlesBrick,
      tone: 0.8,
      fadeBelow: 2.6,
    }),
    bleeckerTrim: wrap([0, 1], { color: '#4c4c4c' }),
    charlesTrim: wrap([0, 2], { color: '#747474' }),
    bleeckerFrame: wrap([0, 1], { color: '#333' }),
    charlesFrame: wrap([0, 2], { color: '#3d3d3d' }),
    roof: wrap([0, 2, 1], { color: '#666', patch: slate, sky: 0.48 }),
    glass: wrap([0, 2, 1], { color: '#777' }),
    shop: wrap([0, 1], { color: '#232323', mirrorX: 4.83 }),
    door: wrap([1, 0], {
      color: '#1b1b1b',
      mirrorX: 4.83,
      isTwin: true,
      plainBelow: 1.02,
    }),
    dormer: wrap([0, 2, 1], { color: '#5c5c5c', sky: 0.48 }),
    old: wrap([0, 1], { color: '#303030', sky: 0.3 }),
    step: wrap([], { color: '#2e2e2e' }),
    unseen: wrap([], { color: '#8b8b8b', patch: charlesBrick, tone: 0.76 }),
    lining: wrap([], { color: '#565656' }),
    paper: wrap([0], { color: '#bdbdbd' }),
    dark: kit.plain('#2b2b2b'),
  };
  type Name = keyof typeof materials;
  const heaps = new Map<Name, BufferGeometry[]>();
  const add = (name: Name, parts: BufferGeometry[], frame?: Matrix4) => {
    const heap = heaps.get(name) ?? [];
    heaps.set(name, heap);
    for (const part of parts) {
      const loose = part.index ? part.toNonIndexed() : part;
      if (frame) loose.applyMatrix4(frame);
      heap.push(loose);
    }
  };
  /** Along the front, up, out of the wall. */
  const bleecker = new Matrix4();
  const charles = new Matrix4()
    .makeRotationY(Math.PI / 2)
    .setPosition(WIDTH, 0, 0);

  const windowIn = (
    frame: Matrix4,
    [l, r]: readonly [number, number],
    [b, s]: readonly [number, number],
    trim: Name,
    wood: Name
  ) => {
    // Lintel of brownstone with an arched underside, and the sill.
    const lintel = new Shape();
    lintel.moveTo(l - 0.14, s);
    lintel.lineTo(l, s);
    for (let i = 1; i <= 8; i += 1)
      lintel.lineTo(l + ((r - l) * i) / 8, s + 0.52 * (i / 8) * (1 - i / 8));
    lintel.lineTo(r + 0.14, s);
    lintel.lineTo(r + 0.14, s + 0.36);
    for (let i = 7; i >= 1; i -= 1)
      lintel.lineTo(
        l - 0.14 + ((r - l + 0.28) * i) / 8,
        s + 0.36 + 0.48 * (i / 8) * (1 - i / 8)
      );
    lintel.lineTo(l - 0.14, s + 0.36);
    add(
      trim,
      [slab(lintel, 0, 0.025), box(l - 0.08, r + 0.08, b - 0.15, b, -0.2, 0.1)],
      frame
    );
    // The reveal, the box frame, the two sashes one behind the other.
    const ring = arched(new Shape(), [l, r, b, s]);
    ring.holes.push(
      arched(new Path(), [l + 0.075, r - 0.075, b + 0.07, s - 0.06])
    );
    const middle = b + (s + 0.1 - b) * 0.51;
    const sash = (from: number, to: number, out: number) => {
      const shape = arched(
        new Shape(),
        [l + 0.075, r - 0.075, from, to],
        to > s - 0.2 ? 0.13 : 0
      );
      const light = arched(
        new Path(),
        [l + 0.125, r - 0.125, from + 0.06, to - 0.05],
        to > s - 0.2 ? 0.12 : 0
      );
      shape.holes.push(light);
      return slab(shape, out - 0.03, out);
    };
    add(
      wood,
      [
        slab(ring, -0.24, -0.12),
        sash(middle - 0.03, s - 0.06, -0.18),
        sash(b + 0.07, middle + 0.03, -0.215),
        box(
          (l + r) / 2 - 0.02,
          (l + r) / 2 + 0.02,
          middle,
          s + 0.05,
          -0.21,
          -0.182
        ),
        box(
          (l + r) / 2 - 0.02,
          (l + r) / 2 + 0.02,
          b + 0.1,
          middle,
          -0.245,
          -0.217
        ),
      ],
      frame
    );
    add(
      'glass',
      [
        flat(arched(new Shape(), [l + 0.07, r - 0.07, middle, s - 0.06]), -0.2),
        flat(
          arched(new Shape(), [l + 0.07, r - 0.07, b + 0.07, middle], 0),
          -0.235
        ),
      ],
      frame
    );
  };

  /** Brick with its openings; each opening is lined by its reveal. */
  const wall = (
    frame: Matrix4,
    name: Name,
    shape: Shape,
    openings: [number, number, number, number][],
    lining: Name
  ) => {
    for (const opening of openings) {
      shape.holes.push(arched(new Path(), opening));
      const edge = arched(new Path(), opening).getPoints();
      const sides: BufferGeometry[] = [];
      for (let i = 1; i < edge.length; i += 1) {
        const [a, b] = [edge[i - 1]!, edge[i]!];
        const length = a.distanceTo(b);
        if (length < 1e-4) continue;
        const side = new ShapeGeometry(
          outline([
            [0, 0],
            [length, 0],
            [length, 0.14],
            [0, 0.14],
          ])
        );
        const u = v((b.x - a.x) / length, (b.y - a.y) / length, 0);
        // Its normal looks into the opening.
        side.applyMatrix4(
          new Matrix4()
            .makeBasis(u, v(0, 0, -1), v(-u.y, u.x, 0))
            .setPosition(a.x, a.y, 0)
        );
        sides.push(side);
      }
      add(lining, sides, frame);
    }
    add(name, [flat(shape, 0)], frame);
  };
  const openingsOf = (bays: readonly (readonly [number, number])[]) =>
    bays.flatMap(([l, r]) =>
      FLOORS.map(([b, s]): [number, number, number, number] => [l, r, b, s])
    );
  wall(
    bleecker,
    'bleeckerWall',
    outline([
      [0, 4.3],
      [WIDTH, 4.3],
      [WIDTH, BRICK_TOP],
      [0, BRICK_TOP],
    ]),
    openingsOf(BLEECKER_BAYS),
    'bleeckerFrame'
  );
  const blind = CHARLES_BAYS.slice(1).map(
    ([l, r]): [number, number, number, number] => [l, r, 0.78, 3.27]
  );
  wall(
    charles,
    'charlesWall',
    outline([
      [0, -0.15],
      [DEPTH, -0.15],
      [DEPTH, 4.3],
      [0, 4.3],
    ]),
    blind,
    'lining'
  );
  wall(
    charles,
    'charlesWall',
    outline([
      [0, 4.3],
      [DEPTH, 4.3],
      [DEPTH, BRICK_TOP],
      [0, BRICK_TOP],
    ]),
    openingsOf(CHARLES_BAYS),
    'charlesFrame'
  );
  add(
    'unseen',
    blind.map((o) => flat(arched(new Shape(), o), -0.13)),
    charles
  );
  for (const [frame, bays, trim, wood] of [
    [bleecker, BLEECKER_BAYS, 'bleeckerTrim', 'bleeckerFrame'],
    [charles, CHARLES_BAYS, 'charlesTrim', 'charlesFrame'],
  ] as const)
    for (const bay of bays)
      for (const floor of FLOORS) windowIn(frame, bay, floor, trim, wood);

  // The main cornice, its brackets and the small blocks between them.
  const cornice: Point[] = [
    [0, 14.16],
    [0.09, 14.18],
    [0.12, 14.24],
    [0.12, 14.3],
    [0.05, 14.34],
    [0.05, 14.8],
    [0.1, 14.86],
    [0.1, 15.06],
    [0.4, 15.08],
    [0.41, 15.18],
    [0.45, 15.22],
    [0.5, 15.37],
    [0.5, 15.41],
    [0, 15.47],
  ];
  const [toBleecker, corniceEnd, toCharles] = around(0.2, DEPTH);
  add('bleeckerTrim', sweep(cornice, [toBleecker!, corniceEnd!]));
  add('charlesTrim', sweep(cornice, [corniceEnd!, toCharles!]));
  const bracket = outline([
    [0.04, 14.12],
    [0.13, 14.12],
    [0.17, 14.2],
    [0.17, 14.45],
    [0.22, 14.66],
    [0.34, 14.8],
    [0.38, 14.92],
    [0.38, 15.09],
    [0.04, 15.09],
  ]);
  const turned = (shape: Shape, at: number, wide: number) =>
    slab(shape, -wide / 2, wide / 2).applyMatrix4(
      new Matrix4()
        .makeBasis(v(0, 0, 1), v(0, 1, 0), v(-1, 0, 0))
        .setPosition(at, 0, 0)
    );
  const block = outline([
    [0.08, 14.88],
    [0.27, 14.92],
    [0.32, 15],
    [0.32, 15.08],
    [0.08, 15.08],
  ]);
  for (const [frame, name, places] of [
    [bleecker, 'bleeckerTrim', [0.45, 2.39, 4.18, 6.06, 7.72]],
    [charles, 'charlesTrim', [0.2, 2.22, 4.05, 5.85, 7.67, 9.5, 11.28, 13.1]],
  ] as const) {
    add(
      name,
      places.map((at) => turned(bracket, at, 0.17)),
      frame
    );
    add(
      name,
      places
        .slice(1)
        .flatMap((at, i) =>
          [1, 2, 3].map((k) =>
            turned(block, places[i]! + ((at - places[i]!) * k) / 4, 0.17)
          )
        ),
      frame
    );
  }

  // The slate mansard: two slopes that meet in a hip, and a flat roof.
  const slope: Point[] = [
    [-0.6, 15.4],
    [-0.04, 15.42],
    [-0.5, ROOF - 0.08],
    [-0.46, ROOF - 0.06],
    [-0.47, ROOF],
    [-0.6, ROOF],
  ];
  add('roof', sweep(slope, around(0.3, DEPTH - 0.2)));
  add('roof', [
    box(0, WIDTH - 0.55, ROOF - 0.1, ROOF - 0.01, 0.1 - DEPTH, -0.55),
    // Fire walls that rise a little above the slate.
    slab(
      outline([
        [0, 15.3],
        [0.33, 15.3],
        [0.3, 17.5],
        [0, 17.5],
      ]),
      -1.4,
      -0.02
    ),
  ]);
  const fireWall = outline([
    [0.02, 15.3],
    [-0.3, 17.66],
    [-1.6, 17.66],
    [-1.6, 15.3],
  ]);
  add(
    'roof',
    [turned(fireWall, 0, 0.26).translate(DEPTH - 0.13, 0, 0)],
    charles
  );

  add(
    'unseen',
    [turned(fireWall, 0, 0.01).translate(DEPTH + 0.006, 0, 0)],
    charles
  );

  /** A dormer: wide with a pediment, or narrow with a plain gable. */
  const dormer = (
    frame: Matrix4,
    middle: number,
    kind: 'pediment' | 'gable',
    trim: Name,
    wood: Name
  ) => {
    const isWide = kind === 'pediment';
    const half = isWide ? 0.7 : 0.62;
    const eave = isWide ? 16.97 : 16.88;
    const top = isWide ? 17.5 : 17.26;
    const light: [number, number, number, number] = [
      middle - 0.46,
      middle + 0.46,
      15.56,
      isWide ? 16.76 : 16.78,
    ];
    const rise = isWide ? 0.15 : 0;
    const face = outline(
      isWide
        ? [
            [middle - half, 15.38],
            [middle + half, 15.38],
            [middle + half, eave],
            [middle - half, eave],
          ]
        : [
            [middle - half, 15.38],
            [middle + half, 15.38],
            [middle + half, eave],
            [middle, top - 0.05],
            [middle - half, eave],
          ]
    );
    face.holes.push(arched(new Path(), light, rise));
    const rail = 16.12;
    const sash = arched(new Shape(), light, rise);
    sash.holes.push(
      arched(
        new Path(),
        [light[0] + 0.05, light[1] - 0.05, rail + 0.03, light[3] - 0.05],
        rise
      ),
      arched(
        new Path(),
        [light[0] + 0.05, light[1] - 0.05, light[2] + 0.05, rail - 0.03],
        0
      )
    );
    add(trim, [slab(face, -0.16, -0.1)], frame);
    add(wood, [slab(sash, -0.22, -0.17)], frame);
    add('glass', [flat(arched(new Shape(), light, rise), -0.21)], frame);
    // Cheeks, clad in slate.
    add(
      'roof',
      [
        box(middle - half, middle - half + 0.04, 15.4, eave, -0.6, -0.12),
        box(middle + half - 0.04, middle + half, 15.4, eave, -0.6, -0.12),
      ],
      frame
    );
    const gable = (wide: number, low: number, high: number, thick: number) =>
      outline([
        [middle - wide, low],
        [middle, high - thick],
        [middle + wide, low],
        [middle + wide, low + thick],
        [middle, high],
        [middle - wide, low + thick],
      ]);
    if (!isWide) {
      add('roof', [slab(gable(0.69, 16.8, top, 0.07), -0.95, -0.04)], frame);
      return;
    }
    add(
      trim,
      [
        // Consoles, bed mould, tympanum, raking mould.
        box(middle - half - 0.09, middle - half, 16.5, eave, -0.4, -0.13),
        box(middle + half, middle + half + 0.09, 16.5, eave, -0.4, -0.13),
        box(middle - 0.86, middle + 0.86, eave - 0.06, eave + 0.02, -0.6, 0),
        box(middle - 1, middle + 1, eave + 0.02, eave + 0.11, -0.6, 0.09),
        slab(
          outline([
            [middle - 0.9, eave + 0.1],
            [middle + 0.9, eave + 0.1],
            [middle, top - 0.05],
          ]),
          -0.6,
          -0.02
        ),
        slab(gable(1.03, eave + 0.11, top, 0.13), -0.3, 0.1),
      ],
      frame
    );
    add(
      'roof',
      [slab(gable(1.02, eave + 0.1, top - 0.01, 0.1), -1.25, -0.3)],
      frame
    );
  };
  for (const middle of [2.37, 5.24])
    dormer(bleecker, middle, 'pediment', 'dormer', 'bleeckerFrame');
  for (const [middle, kind] of [
    [4.88, 'gable'],
    [6.95, 'pediment'],
    [9.22, 'gable'],
    [11.12, 'pediment'],
  ] as const)
    dormer(charles, middle, kind, 'dormer', 'charlesFrame');

  // The chimney in the Charles Street slope, with two sunk strips.
  add(
    'charlesTrim',
    [
      box(2.0, 3.34, 15.4, 17.52, -1.15, -0.03),
      box(2.0, 2.16, 16.02, 17.52, -0.03, 0.05),
      box(2.24, 2.66, 16.02, 17.52, -0.03, 0.05),
      box(2.75, 3.34, 16.02, 17.52, -0.03, 0.05),
      box(2.1, 2.8, 17.4, 17.52, -0.03, 0.05),
      box(2.1, 2.8, 16.02, 16.3, -0.03, 0.05),
      box(1.94, 3.4, 15.4, 16.02, -0.6, 0.0),
    ],
    charles
  );
  // Pipes and an aerial on the roof.
  add('dark', [
    box(3.6, 6.9, 17.72, 17.77, -0.85, -0.8),
    box(3.57, 3.67, 17.4, 17.85, -0.87, -0.77),
    box(6.84, 6.94, 17.4, 17.95, -0.87, -0.77),
    box(1.5, 1.54, 17.4, 19, -1.02, -0.98),
  ]);

  // The old ground floor left of the shop: pillar, house door, entablature.
  add('old', [
    box(0, 0.49, 0.45, 3.4, -0.35, 0.13),
    box(0, 0.54, 0.1, 0.45, -0.35, 0.18),
    box(0, 0.54, 3.38, 3.55, -0.35, 0.19),
    box(0.49, 0.6, 0.1, 3.5, -0.35, 0.05),
    box(1.26, 2.12, 0.1, 3.5, -0.35, 0.02),
    box(0.6, 1.26, 2.72, 2.84, -0.42, -0.2),
    box(0.6, 1.26, 0.1, 3.5, -0.5, -0.36),
    box(0, 2.1, -0.15, 0.15, -0.5, 0.33),
    ...sweep(
      [
        [-0.2, 3.5],
        [0.08, 3.5],
        [0.12, 3.56],
        [0.12, 3.96],
        [0.17, 4.0],
        [0.17, 4.1],
        [0.32, 4.13],
        [0.38, 4.3],
        [0, 4.37],
        [-0.2, 4.37],
      ],
      [
        { at: [0, 0], out: [0, 1] },
        { at: [2.6, 0], out: [0, 1] },
      ]
    ),
    ...Array.from({ length: 12 }, (_, i) =>
      box(0.06 + i * 0.21, 0.16 + i * 0.21, 4.02, 4.13, 0.1, 0.25)
    ),
  ]);

  // The shop: two show windows, the right one round the corner, and between
  // them a door set back.
  const GLASS = 0.27;
  const BAY_END = 2.74;
  const BACK = -0.8;
  const [LEFT, DOOR_LEFT, DOOR_RIGHT] = [2.1, 3.95, 5.7];
  const plinth = -0.02;
  add('shop', [
    // Plinth and floor.
    box(LEFT, DOOR_LEFT, -0.15, 0.44, BACK, plinth),
    box(DOOR_RIGHT, WIDTH, -0.15, 0.44, BACK, plinth),
    box(WIDTH - 0.5, WIDTH + 0.02, -0.15, 0.44, -BAY_END, plinth),
    // Sills.
    box(LEFT - 0.04, DOOR_LEFT + 0.04, 0.44, 0.6, BACK, GLASS + 0.06),
    box(DOOR_RIGHT - 0.04, WIDTH + GLASS + 0.06, 0.44, 0.6, BACK, GLASS + 0.06),
    box(WIDTH - 0.5, WIDTH + GLASS + 0.06, 0.44, 0.6, -BAY_END, GLASS + 0.06),
    // Show windows as closed boxes.
    box(LEFT, DOOR_LEFT, 0.6, 3.5, BACK, GLASS),
    box(DOOR_RIGHT, WIDTH + GLASS, 0.6, 3.5, BACK, GLASS),
    box(WIDTH - 0.5, WIDTH + GLASS, 0.6, 3.5, -BAY_END, GLASS),
    // Bright metal bars that hold the glass.
    ...[LEFT, DOOR_LEFT - 0.03, DOOR_RIGHT].map((x) =>
      box(x, x + 0.035, 0.6, 3.5, GLASS, GLASS + 0.025)
    ),
    box(
      WIDTH + GLASS - 0.09,
      WIDTH + GLASS + 0.02,
      0.6,
      3.5,
      GLASS - 0.09,
      GLASS + 0.02
    ),
    ...[1.27, BAY_END].map((z) =>
      box(WIDTH + GLASS, WIDTH + GLASS + 0.025, 0.6, 3.5, -z, 0.04 - z)
    ),
    box(DOOR_LEFT, DOOR_RIGHT, 3.45, 3.5, BACK, GLASS),
  ]);
  add('step', [
    box(DOOR_LEFT, DOOR_RIGHT, -0.15, 0.17, BACK, 0.02),
    // Panels at the foot of the two leaves.
    ...[4.18, 4.98].map((x) => box(x, x + 0.5, 0.3, 0.68, BACK, BACK + 0.065)),
  ]);
  const doors = outline([
    [DOOR_LEFT, 0.17],
    [DOOR_RIGHT, 0.17],
    [DOOR_RIGHT, 3.5],
    [DOOR_LEFT, 3.5],
  ]);
  const panes: Point[] = [
    [4.18, 4.68],
    [4.98, 5.48],
  ];
  for (const [l, r] of panes)
    doors.holes.push(arched(new Path(), [l, r, 0.78, 2.65], 0));
  add('door', [
    slab(doors, BACK, BACK + 0.05),
    box(DOOR_LEFT, DOOR_RIGHT, 2.76, 2.84, BACK, BACK + 0.09),
    flat(
      outline([
        [DOOR_LEFT, 0.17],
        [DOOR_RIGHT, 0.17],
        [DOOR_RIGHT, 3.5],
        [DOOR_LEFT, 3.5],
      ]),
      BACK + 0.01
    ),
  ]);
  const [mouldLeft, mouldCorner, mouldEnd] = around(2.0, BAY_END + 0.12);
  const mould: Point[] = [
    [0, 3.46],
    [0.3, 3.46],
    [0.38, 3.5],
    [0.42, 3.56],
    [0.38, 3.6],
    [0.42, 3.66],
    [0.33, 3.72],
    [0, 3.72],
  ];
  const sign: Point[] = [
    [0, 3.71],
    [0.33, 3.71],
    [0.33, 4.35],
    [0, 4.35],
  ];
  const [signLeft, signCorner, signEnd] = around(2.53, 4.15);
  add('bleeckerTrim', [
    ...sweep(mould, [mouldLeft!, mouldCorner!]),
    ...sweep(sign, [signLeft!, signCorner!]),
  ]);
  add('charlesTrim', [
    ...sweep(mould, [mouldCorner!, mouldEnd!]),
    ...sweep(sign, [signCorner!, signEnd!]),
  ]);
  // The rolled awnings, with a corner of the cloth hanging down.
  add(
    'charlesTrim',
    [
      box(0.6, 2.8, 3.33, 3.45, 0.27, 0.38),
      slab(
        outline([
          [0.0, 3.46],
          [0.66, 3.46],
          [0.66, 2.94],
          [0.37, 3.08],
          [0.12, 3.2],
          [0.0, 3.13],
        ]),
        0.4,
        0.42
      ),
    ],
    charles
  );
  add('bleeckerTrim', [
    slab(
      outline([
        [2.0, 3.46],
        [2.24, 3.46],
        [2.26, 2.75],
        [2.12, 2.35],
        [2.03, 2.6],
      ]),
      0.3,
      0.38
    ),
  ]);

  // The carpenter's board on the wall behind the railing.
  add(
    'charlesTrim',
    [
      slab(
        outline([
          [3.8, 1.62],
          [5.86, 1.62],
          [5.86, 2.12],
          [5.1, 2.13],
          [5.0, 2.3],
          [4.62, 2.3],
          [4.52, 2.12],
          [3.8, 2.11],
        ]),
        0,
        0.05
      ),
    ],
    charles
  );
  // A bill pasted beside the shop.
  add('paper', [box(3.06, 3.42, 1.36, 2.24, 0, 0.02)], charles);
  // The iron railing of the areaway.
  const RAIL = 0.72;
  const railing: BufferGeometry[] = [
    box(2.95, 12.4, 0.22, 0.26, RAIL - 0.02, RAIL + 0.02),
    box(2.95, 12.4, 1.22, 1.26, RAIL - 0.02, RAIL + 0.02),
    box(12.36, 12.4, 1.22, 1.26, 0, RAIL),
    box(12.36, 12.4, 0.22, 0.26, 0, RAIL),
  ];
  for (let at = 3; at < 12.4; at += 0.135)
    railing.push(box(at, at + 0.02, 0.08, 1.42, RAIL - 0.01, RAIL + 0.01));
  for (let out = 0.1; out < RAIL; out += 0.135)
    railing.push(box(12.37, 12.39, 0.08, 1.42, out, out + 0.02));
  for (const at of [2.95, 5.5, 7.6, 10, 12.35])
    railing.push(
      box(at, at + 0.06, 0, 1.6, RAIL - 0.03, RAIL + 0.03),
      box(at + 0.01, at + 0.05, 1.6, 1.8, RAIL - 0.02, RAIL + 0.02)
    );
  add('dark', railing, charles);
  add(
    'charlesTrim',
    [box(2.8, 12.45, -0.15, 0.1, RAIL - 0.1, RAIL + 0.1)],
    charles
  );

  // The two sides no street sees.
  add('unseen', [
    box(0, 0.05, 0, ROOF - 0.05, -DEPTH, -0.4),
    box(0.002, 0.05, 0, BRICK_TOP, -0.4, -0.004),
    box(0, WIDTH - 0.6, 0, ROOF - 0.05, -DEPTH, 0.05 - DEPTH),
    box(WIDTH - 0.7, WIDTH - 0.01, 0, BRICK_TOP, -DEPTH, 0.05 - DEPTH),
  ]);

  const house = new Group();
  for (const [name, parts] of heaps)
    house.add(new Mesh(mergeGeometries(parts), materials[name]));
  return house;
};
