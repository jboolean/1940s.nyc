/**
 * Parts for houses modelled straight from a photo: helpers for openings,
 * mouldings and stoop pieces, and a projector that fills what the photo does
 * not show with mirrored and shifted pieces of it.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import type { Kit } from './page.ts';

const NOTHING = 1e6;

export type Look = {
  /** Grey, 0 to 255, where the photo shows neither the face nor its twin. */
  tint?: number;
  /** The part is the same on both sides of this x. */
  twin?: number;
  hidden?: boolean;
  /** Looks like the step so many places further down. */
  steps?: number;
};

/** Collects all parts in one mesh. */
const collector = () => {
  const lists = {
    position: [] as number[],
    normal: [] as number[],
    tint: [] as number[],
    twin: [] as number[],
    steps: [] as number[],
  };
  const add = (geometry: BufferGeometry, look: Look = {}) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const { position, normal } = flat.attributes;
    const grey = new Color().setStyle(`rgb(${Array(3).fill(look.tint ?? 92)})`);
    for (let i = 0; i < position!.count; i += 1) {
      lists.position.push(
        position!.getX(i),
        position!.getY(i),
        position!.getZ(i)
      );
      lists.normal.push(normal!.getX(i), normal!.getY(i), normal!.getZ(i));
      lists.tint.push(grey.r);
      lists.steps.push(look.steps ?? 0);
      lists.twin.push(look.hidden ? -NOTHING : (look.twin ?? NOTHING));
    }
  };
  const finish = () => {
    const all = new BufferGeometry();
    for (const [name, list] of Object.entries(lists))
      all.setAttribute(
        name,
        new Float32BufferAttribute(
          list,
          name === 'position' || name === 'normal' ? 3 : 1
        )
      );
    return all;
  };
  return { add, finish };
};

export type Spot = [number, number];
/** Points of a segment of a circle over x0 to x1, from left to right. */
export const arc = (
  x0: number,
  x1: number,
  spring: number,
  top: number,
  n = 14
) => {
  const half = (x1 - x0) / 2;
  const rise = Math.max(1e-3, top - spring);
  const radius = (half ** 2 + rise ** 2) / (2 * rise);
  const turn = Math.atan2(half, radius - rise);
  return Array.from({ length: n + 1 }, (_, i): Spot => {
    const angle = -turn + (2 * turn * i) / n;
    return [
      (x0 + x1) / 2 + radius * Math.sin(angle),
      top - radius + radius * Math.cos(angle),
    ];
  });
};
/** Outline of an opening: foot, sides, arched head. */
export const arched = (
  x0: number,
  x1: number,
  foot: number,
  spring: number,
  top: number
) => [[x1, foot], [x0, foot], ...arc(x0, x1, spring, top)] as Spot[];
export const points = (list: Spot[]) => list.map(([x, y]) => new Vector2(x, y));
export const block = ([x0, x1]: Spot, [y0, y1]: Spot): Spot[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** One house: its parts are gathered in one mesh. */
export const maker = () => {
  const { add, finish } = collector();
  /** The openings of the windows, to cut out of the wall. */
  const openings: Spot[][] = [];
  const box = ([x0, x1]: Spot, [y0, y1]: Spot, [z0, z1]: Spot, look?: Look) => {
    const part = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    part.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    add(part, look);
  };
  /** An outline in x and y, pulled from z0 to z1. */
  const slab = (
    outline: Spot[],
    [z0, z1]: Spot,
    look?: Look,
    holes: Spot[][] = []
  ) => {
    const shape = new Shape(points(outline));
    shape.holes = holes.map((hole) => new Path(points(hole)));
    const part = new ExtrudeGeometry(shape, {
      depth: z1 - z0,
      bevelEnabled: false,
    });
    part.translate(0, 0, z0);
    add(part, look);
  };
  /** An outline in z and y, pulled from x0 to x1: mouldings, rails, consoles. */
  const run = (outline: Spot[], [x0, x1]: Spot, look?: Look) => {
    const shape = new Shape(points(outline.map(([z, y]) => [-z, y])));
    const part = new ExtrudeGeometry(shape, {
      depth: x1 - x0,
      bevelEnabled: false,
    });
    part.rotateY(Math.PI / 2);
    part.translate(x0, 0, 0);
    add(part, look);
  };
  /** The band between an arch and the same arch lower by `thick`. */
  const band = (
    [x0, x1]: Spot,
    spring: number,
    top: number,
    thick: number,
    z: Spot,
    look?: Look
  ) => {
    const inner = arc(
      x0 + thick * 1.1,
      x1 - thick * 1.1,
      spring,
      top - thick,
      18
    );
    slab([...arc(x0, x1, spring, top, 18), ...inner.reverse()], z, look);
  };
  /** The four sides of an opening, facing inward. */
  const reveal = (outline: Spot[], [z0, z1]: Spot, look?: Look) => {
    const position: number[] = [];
    const normal: number[] = [];
    outline.forEach(([x, y], i) => {
      const [u, v] = outline[(i + 1) % outline.length]!;
      const long = Math.hypot(u - x, v - y) || 1;
      position.push(x, y, z1, u, v, z1, u, v, z0, x, y, z1, u, v, z0, x, y, z0);
      for (let k = 0; k < 6; k += 1)
        normal.push((v - y) / long, -(u - x) / long, 0);
    });
    const part = new BufferGeometry();
    part.setAttribute('position', new Float32BufferAttribute(position, 3));
    part.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    add(part, look);
  };
  const face = (
    outline: Spot[],
    z: number,
    look?: Look,
    holes: Spot[][] = []
  ) => {
    const shape = new Shape(points(outline));
    shape.holes = holes.map((hole) => new Path(points(hole)));
    const part = new ShapeGeometry(shape);
    part.translate(0, 0, z);
    add(part, look);
  };
  /** An upright window in the wall with a moulded frame round it. */
  const window = (
    centre: number,
    half: number,
    frame: number,
    [foot, spring, top]: [number, number, number],
    glass: number,
    tint: number
  ) => {
    const hole = arched(centre - half, centre + half, foot, spring, top);
    const look = { twin: centre, tint: 60 };
    openings.push(hole);
    reveal(hole, [glass, 0.09], look);
    face(hole, glass, { twin: centre, tint });
    for (const [wide, out] of [
      [frame, 0.05],
      [frame * 0.55, 0.09],
    ] as Spot[])
      slab(
        arched(
          centre - half - wide,
          centre + half + wide,
          foot,
          spring + wide * 0.8,
          top + wide
        ),
        [0, out],
        { twin: centre, tint: 70 },
        [hole]
      );
  };
  const sill = (x0: number, x1: number, y: number) => {
    const look = { twin: (x0 + x1) / 2, tint: 78 };
    run(
      [
        [0, y - 0.12],
        [0.11, y - 0.12],
        [0.13, y - 0.05],
        [0.15, y - 0.04],
        [0.15, y],
        [0, y + 0.02],
      ],
      [x0, x1],
      look
    );
    for (const x of [x0 + 0.1, x1 - 0.24])
      run(
        [
          [0, y - 0.26],
          [0.05, y - 0.25],
          [0.1, y - 0.17],
          [0.1, y - 0.12],
          [0, y - 0.12],
        ],
        [x, x + 0.14],
        look
      );
  };
  /** A turned baluster of stone. */
  const baluster = (
    x: number,
    foot: number,
    z: number,
    height: number,
    twin: number
  ) => {
    const look = { twin, tint: 44 };
    const turned = [
      [0.05, 0.1],
      [0.075, 0.13],
      [0.05, 0.17],
      [0.095, 0.24],
      [0.1, 0.3],
      [0.06, 0.44],
      [0.04, 0.6],
      [0.055, 0.64],
      [0.055, 0.7],
    ].map(([r, y]) => new Vector2(r, (y! * height) / 0.7));
    const part = new LatheGeometry(turned, 10);
    part.translate(x, foot, z);
    add(part, look);
    box(
      [x - 0.085, x + 0.085],
      [foot, foot + 0.11],
      [z - 0.085, z + 0.085],
      look
    );
  };
  return {
    add,
    finish,
    openings,
    box,
    slab,
    run,
    band,
    reveal,
    face,
    window,
    sill,
    baluster,
  };
};

const fromSwatch = ([x, y, w, h]: [number, number, number, number]) => `
      if (got.a < 0.5) {
        vec2 size = vec2(${w.toFixed(3)}, ${h.toFixed(3)});
        vec2 to = 1.0 - abs(mod(flatAt / size, 2.0) - 1.0);
        vec4 cloth = toPhoto * vec4(vec2(${x.toFixed(3)}, ${y.toFixed(3)}) + to * size, 0.0, 1.0);
        vec3 piece = texture2D(photo, cloth.xy / cloth.w * 0.5 + 0.5).rgb;
        float bright = 255.0 * pow(grey, 1.0 / 2.2);
        color = piece * clamp(bright / 84.0, 0.3, 1.35) * light;
      }`;

/**
 * The mesh of a house in the wrapped photo. `steps` of a part counts in
 * `rise` and `run`. `swatch` is a clean piece of the front (x0, y0, width,
 * height): where nothing else is seen it is repeated, mirrored, in place of
 * grey, lighter or darker after the tint of the part.
 */
export const house = (
  kit: Kit,
  geometry: BufferGeometry,
  {
    rise,
    run,
    swatch,
  }: { rise: number; run: number; swatch?: [number, number, number, number] }
) => {
  const material = kit.photo();
  // Changes to the shared projector: a face the photo
  // does not show takes the colour of its twin on the other side of the part;
  // the depth test is finer; and the rest gets a grey of its own with a grain.
  material.vertexShader = `
    attribute float tint, twin, steps;
    varying vec3 place, side; varying float grey, middle, lower;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      place = world.xyz; grey = tint; middle = twin; lower = steps;
      side = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * world;
    }`;
  material.fragmentShader = `
    uniform sampler2D photo, mask, depth; uniform mat4 toPhoto;
    uniform vec3 from; uniform bool showsUnseen;
    varying vec3 place, side; varying float grey, middle, lower;
    float away(float d) { float z = d * 2.0 - 1.0; return 300.0 / (500.3 - z * 499.7); }
    float front(vec2 at) {
      vec2 s = vec2(1.6 / 1400.0, 1.6 / 2100.0);
      float d = texture2D(depth, at).r;
      d = min(d, texture2D(depth, at + vec2(s.x, 0.0)).r);
      d = min(d, texture2D(depth, at - vec2(s.x, 0.0)).r);
      d = min(d, texture2D(depth, at + vec2(0.0, s.y)).r);
      d = min(d, texture2D(depth, at - vec2(0.0, s.y)).r);
      return away(d);
    }
    vec4 look(vec3 spot, vec3 normal) {
      vec4 seen = toPhoto * vec4(spot, 1.0);
      vec2 at = seen.xy / seen.w * 0.5 + 0.5;
      bool open = dot(normal, normalize(from - spot)) > 0.05
        && seen.w < front(at) + 0.15 && texture2D(mask, at).r < 0.3;
      return vec4(texture2D(photo, at).rgb, open ? 1.0 : 0.0);
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec3 n = normalize(side);
      vec3 spot = place + lower * vec3(0.0, -${rise.toFixed(4)}, ${run.toFixed(4)});
      vec4 got = middle < -1e5 ? vec4(0.0) : look(spot, n);
      if (got.a < 0.5 && abs(middle) < 1e5)
        got = look(vec3(2.0 * middle - spot.x, spot.yz), n * vec3(-1.0, 1.0, 1.0));
      vec2 flatAt = abs(n.x) > 0.7 ? place.zy : abs(n.y) > 0.7 ? place.xz : place.xy;
      float grain = 0.72 + 0.3 * noise(flatAt * 3.0) + 0.26 * noise(flatAt * 45.0);
      float light = n.y > 0.5 ? 1.5 : n.y < -0.5 ? 0.45 : 1.0;
      vec3 color = got.a > 0.5 ? got.rgb : vec3(grey * grain * light);
      ${swatch ? fromSwatch(swatch) : ''}
      if (got.a < 0.5 && showsUnseen) color = vec3(1.0, 0.2, 0.6);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`;
  const group = new Group();
  group.add(new Mesh(geometry, material));
  return group;
};
