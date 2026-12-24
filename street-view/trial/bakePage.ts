/**
 * Bakes the model that trial/page.ts shows into one joined shape and one grey
 * picture. Every material is drawn as it is, but laid flat: only the place on
 * the screen changes, so any shader and any light of the model works. Driven
 * by trial/bake.ts.
 */
import {
  BufferGeometry,
  DataUtils,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  HalfFloatType,
  Light,
  type Material,
  Mesh,
  NearestFilter,
  NoBlending,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { layOut, type Place } from './layOut.ts';
import type { Photo } from './projector.ts';

/** Pixels a metre, by what a walker sees of a face. */
const DENSITY = { front: 72, side: 40, level: 34, hidden: 8 };
/** Faces this near square to each other lie in one piece of the picture. */
const SAME_WAY = Math.cos((28 * Math.PI) / 180);
/** Each pixel is the average of this many, each way. */
const FINE = 2;
const WIDTH = 1536;
/** In the first, larger picture every piece has room for its corners. */
const FIRST = { least: 5, most: 220, width: 3072 };
/** A smaller piece, in pixels, takes its tone at its corners alone. */
const SMALL = { area: 90, across: 3 };
/** So does one that its corners' tones give this well, of 255. */
const PLAIN = 4.5;
/** A white corner of the picture, for what takes its tone at its corners. */
const WHITE = 32;
const PAD = 2;
const MARGIN = 0.15;
/** Thin parts and jambs; what reaches further in is a side wall or a roof. */
const LONG = 4;
const PLAN = { cell: 0.25, low: 1.2, out: 0.3 };

type Stage = {
  renderer: WebGLRenderer;
  scene: Scene;
  model: Group;
  photos: Photo[];
};
const { renderer, scene, model, photos } = (
  window as unknown as { stage: Stage }
).stage;

/** A corner: every attribute of its geometry in one list. */
type Corner = number[];
type Triangle = [Corner, Corner, Corner];
type Layer = {
  material: Material;
  /** Where each attribute starts in a corner. Position comes first. */
  names: { name: string; size: number }[];
  triangles: Triangle[];
};

const layers: Layer[] = [];
model.updateMatrixWorld(true);
model.traverse((part) => {
  if (!(part instanceof Mesh)) return;
  const own = (part.geometry as BufferGeometry)
    .clone()
    .applyMatrix4(part.matrixWorld);
  const flat = own.index ? own.toNonIndexed() : own;
  if (!flat.getAttribute('normal')) flat.computeVertexNormals();
  const names = ['position', 'normal']
    .concat(
      Object.keys(flat.attributes).filter(
        (name) => name !== 'position' && name !== 'normal'
      )
    )
    .map((name) => ({ name, size: flat.getAttribute(name).itemSize }));
  const isMirrored = part.matrixWorld.determinant() < 0;
  const triangles: Triangle[] = [];
  const corner = (at: number) =>
    names.flatMap(({ name, size }) =>
      Array.from({ length: size }, (_, axis) =>
        flat.getAttribute(name).getComponent(at, axis)
      )
    );
  for (let at = 0; at < flat.getAttribute('position').count; at += 3) {
    const [a, b, c] = [corner(at), corner(at + 1), corner(at + 2)];
    triangles.push(isMirrored ? [a, c, b] : [a, b, c]);
  }
  layers.push({ material: part.material as Material, names, triangles });
});

const reach = (triangle: Triangle, axis: number) => {
  const [a, b, c] = triangle.map((corner) => corner[axis]!);
  return [Math.min(a!, b!, c!), Math.max(a!, b!, c!)] as const;
};
const crossOf = ([a, b, c]: Triangle) => {
  const at = (corner: Corner) => new Vector3(corner[0], corner[1], corner[2]);
  const first = at(a);
  return at(b).sub(first).cross(at(c).sub(first));
};

// Nobody sees more than the front and what lies in its openings. Behind that
// the building of the map goes on, whatever the shape of its lot.
const all = layers.flatMap(({ triangles }) => triangles);
const back = Math.min(...all.map((triangle) => reach(triangle, 2)[0]));
const inner = Math.min(
  0,
  ...all
    .filter((triangle) => {
      const [near, far] = reach(triangle, 2);
      return near > back + 0.05 && far - near < LONG;
    })
    .map((triangle) => reach(triangle, 2)[0])
);
// A corner building shows its other front to the photos, so it stays whole.
const isWhole = photos.some(({ pairs }) =>
  pairs.some(({ at }) => at[2] < -LONG)
);
const deep = isWhole ? -back : Math.min(-back, -inner + MARGIN);

const between = (a: Corner, b: Corner, share: number) =>
  a.map((value, at) => value + (b[at]! - value) * share);
/** The part of a triangle before the plane where the model ends. */
const cut = (triangle: Triangle): Triangle[] => {
  const kept: Corner[] = [];
  for (const [at, corner] of triangle.entries()) {
    const next = triangle[(at + 1) % 3]!;
    const [here, there] = [corner[2]! + deep, next[2]! + deep];
    if (here >= 0) kept.push(corner);
    if (here * there < 0)
      kept.push(between(corner, next, here / (here - there)));
  }
  return kept
    .slice(2)
    .map((corner, at) => [kept[0]!, kept[at + 1]!, corner] as Triangle);
};
/** Faces that lie against the wall or on the ground. */
const isShut = (triangle: Triangle) => {
  const way = crossOf(triangle).normalize();
  return (
    (way.z < -0.7 && reach(triangle, 2)[1] < 0.05) ||
    (way.y < -0.9 && reach(triangle, 1)[1] < 0.02)
  );
};
for (const layer of layers)
  layer.triangles = layer.triangles
    .flatMap(cut)
    .filter(
      (triangle) => crossOf(triangle).length() > 1e-7 && !isShut(triangle)
    );

/** Faces that hang together and look about the same way. */
type Piece = {
  layer: Layer;
  triangles: Triangle[];
  /** The corners laid flat, in metres. */
  flat: [number, number][][];
  size: [number, number];
  density: number;
};

const keyOf = (corner: Corner) =>
  `${Math.round(corner[0]! * 2000)},${Math.round(corner[1]! * 2000)},${Math.round(corner[2]! * 2000)}`;

const piecesOf = (layer: Layer): Piece[] => {
  const { triangles } = layer;
  const crosses = triangles.map(crossOf);
  const sizes = crosses.map((cross) => cross.length());
  crosses.forEach((cross) => cross.normalize());
  const beside = new Map<string, number[]>();
  const edges = triangles.map((triangle, index) => {
    const keys = triangle.map(keyOf);
    return keys.map((key, at) => {
      const edge = [key, keys[(at + 1) % 3]!].sort().join('|');
      const list = beside.get(edge);
      if (list) list.push(index);
      else beside.set(edge, [index]);
      return edge;
    });
  });
  const isTaken = triangles.map(() => false);
  return triangles
    .map((_, index) => index)
    .sort((a, b) => sizes[b]! - sizes[a]!)
    .flatMap((seed) => {
      if (isTaken[seed]) return [];
      isTaken[seed] = true;
      const way = crosses[seed]!;
      const members = [seed];
      for (const member of members)
        for (const edge of edges[member]!)
          for (const next of beside.get(edge)!) {
            if (isTaken[next] || crosses[next]!.dot(way) < SAME_WAY) continue;
            isTaken[next] = true;
            members.push(next);
          }
      const across =
        Math.abs(way.y) > 0.99
          ? new Vector3(1, 0, 0)
          : new Vector3(0, 1, 0).cross(way).normalize();
      const up = way.clone().cross(across);
      const chosen = members.map((member) => triangles[member]!);
      const flat = chosen.map((triangle) =>
        triangle.map((corner): [number, number] => {
          const at = new Vector3(corner[0], corner[1], corner[2]);
          return [at.dot(across), at.dot(up)];
        })
      );
      const [left, low, right, high] = [0, 1]
        .flatMap((axis) => [
          Math.min(...flat.flat().map((point) => point[axis]!)),
          Math.max(...flat.flat().map((point) => point[axis]!)),
        ])
        .reduce<number[]>(
          (box, value, at) =>
            Object.assign(box, { [[0, 2, 1, 3][at]!]: value }),
          []
        ) as [number, number, number, number];
      const density =
        way.z > 0.5
          ? DENSITY.front
          : Math.abs(way.y) > 0.7
            ? DENSITY.level
            : DENSITY.side;
      return [
        {
          layer,
          triangles: chosen,
          flat: flat.map((triangle) =>
            triangle.map(([x, y]) => [x - left, y - low])
          ),
          size: [right - left, high - low],
          density,
        },
      ];
    });
};
const pieces = layers.flatMap(piecesOf);

/** Draws pieces at their places, and reads the greys and what was drawn. */
const lights = new Scene();
scene.traverse((part) => {
  if (part instanceof Light) lights.add(part.clone());
});
const eye = new PerspectiveCamera(60, 1, 0.1, 500);
eye.position.set(4, 1.6, 12);
eye.lookAt(4, 5, 0);
eye.updateMatrixWorld(true);
/** Sends each corner to its place in the picture instead of the view. */
const laidFlat = (shader: string) =>
  shader.replace(/void\s+main\s*\(\s*\)/, 'attribute vec2 laid;\nvoid seen()') +
  `
  void main() { seen(); gl_Position = vec4(laid * 2.0 - 1.0, 0.0, 1.0); }`;
for (const { material } of new Map(
  layers.map((layer) => [layer.material, layer])
).values()) {
  Object.assign(material, {
    side: DoubleSide,
    depthTest: false,
    blending: NoBlending,
    needsUpdate: true,
  });
  if (material instanceof ShaderMaterial) {
    material.vertexShader = laidFlat(material.vertexShader);
  } else {
    const before = material.onBeforeCompile.bind(material);
    material.onBeforeCompile = (shader, using) => {
      before(shader, using);
      shader.vertexShader = laidFlat(shader.vertexShader);
    };
    material.customProgramCacheKey = () => 'laid flat';
  }
}

type Picture = { width: number; height: number; grey: Float32Array };
/** Linear light, or -1 where nothing was drawn. Row 0 is the lowest. */
const draw = (
  some: Piece[],
  places: Place[],
  [width, height]: [number, number],
  isUnseen = false
): Picture => {
  const byLayer = new Map<Layer, number[]>();
  some.forEach(({ layer }, index) =>
    byLayer.set(layer, [...(byLayer.get(layer) ?? []), index])
  );
  const drawn: Mesh[] = [];
  for (const [layer, members] of byLayer) {
    const geometry = new BufferGeometry();
    const corners = members.flatMap((member) => some[member]!.triangles.flat());
    let from = 0;
    for (const { name, size } of layer.names) {
      const start = from;
      geometry.setAttribute(
        name,
        new Float32BufferAttribute(
          corners.flatMap((corner) => corner.slice(start, start + size)),
          size
        )
      );
      from += size;
    }
    geometry.setAttribute(
      'laid',
      new Float32BufferAttribute(
        members.flatMap((member) => {
          const { x, y, scale } = places[member]!;
          return some[member]!.flat.flat().flatMap(([u, v]) => [
            (x + u * scale) / width,
            (y + v * scale) / height,
          ]);
        }),
        2
      )
    );
    const mesh = new Mesh(geometry, layer.material);
    mesh.frustumCulled = false;
    const { uniforms } = layer.material as ShaderMaterial;
    if (uniforms?.showsUnseen) uniforms.showsUnseen.value = isUnseen;
    drawn.push(mesh);
  }
  lights.add(...drawn);
  const target = new WebGLRenderTarget(width * FINE, height * FINE, {
    type: HalfFloatType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthBuffer: false,
  });
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(target);
  renderer.render(lights, eye);
  const sum = new Float32Array(width * height);
  const count = new Uint8Array(width * height);
  const STRIP = 256;
  const pixels = new Uint16Array(width * FINE * STRIP * FINE * 4);
  for (let row = 0; row < height; row += STRIP) {
    const rows = Math.min(STRIP, height - row) * FINE;
    renderer.readRenderTargetPixels(
      target,
      0,
      row * FINE,
      width * FINE,
      rows,
      pixels
    );
    for (let y = 0; y < rows; y += 1)
      for (let x = 0; x < width * FINE; x += 1) {
        const at = (y * width * FINE + x) * 4;
        if (pixels[at + 3] === 0) continue;
        const [r, g, b] = [0, 1, 2].map((channel) =>
          DataUtils.fromHalfFloat(pixels[at + channel]!)
        ) as [number, number, number];
        const into =
          (row + Math.floor(y / FINE)) * width + Math.floor(x / FINE);
        // Pink says that no photo shows it.
        const isDrawn = r > 0.95 && g < 0.3 && b > 0.5;
        sum[into]! += isUnseen
          ? Number(isDrawn)
          : 0.2126 * r + 0.7152 * g + 0.0722 * b;
        count[into]! += 1;
      }
  }
  renderer.setRenderTarget(null);
  target.dispose();
  lights.remove(...drawn);
  drawn.forEach(({ geometry }) => geometry.dispose());
  return {
    width,
    height,
    grey: sum.map((value, at) => (count[at] ? value / count[at]! : -1)),
  };
};

const toScreen = (light: number) =>
  255 *
  (light <= 0.0031308
    ? 12.92 * light
    : 1.055 * Math.min(1, light) ** (1 / 2.4) - 0.055);

/** The pixels of a triangle, with the shares of its three corners. */
const eachPixel = (
  corners: [number, number][],
  use: (x: number, y: number, shares: [number, number, number]) => void
) => {
  const [[ax, ay], [bx, by], [cx, cy]] = corners as [
    [number, number],
    [number, number],
    [number, number],
  ];
  const whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(whole) < 1e-9) return;
  for (
    let y = Math.floor(Math.min(ay, by, cy));
    y <= Math.max(ay, by, cy);
    y += 1
  )
    for (
      let x = Math.floor(Math.min(ax, bx, cx));
      x <= Math.max(ax, bx, cx);
      x += 1
    ) {
      const [px, py] = [x + 0.5, y + 0.5];
      const b = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / whole;
      const c = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / whole;
      if (b >= 0 && c >= 0 && b + c <= 1) use(x, y, [1 - b - c, b, c]);
    }
};
const placedOf = (piece: Piece, { x, y, scale }: Place) =>
  piece.flat.map((triangle) =>
    triangle.map(([u, v]): [number, number] => [x + u * scale, y + v * scale])
  );

// First every piece with room to spare: which of them need a picture at all?
const roomy = pieces.map(({ size, density }) =>
  Math.min(
    FIRST.most,
    Math.max(density, FIRST.least / Math.max(1e-3, Math.min(...size)))
  )
);
const first = layOut(
  pieces.map(({ size: [width, height] }, index) => ({
    width: width * roomy[index]!,
    height: height * roomy[index]!,
    scale: roomy[index]!,
  })),
  { width: FIRST.width, pad: PAD }
);
const seen = draw(pieces, first.places, first.size);
const unseen = draw(pieces, first.places, first.size, true);

/** The tone at each corner of each triangle, a little inside of it. */
const tonesOf = (piece: Piece, place: Place) => {
  const { width, height, grey } = seen;
  const near = (x: number, y: number, reachTo: number) => {
    let [sum, count] = [0, 0];
    for (let dy = -reachTo; dy <= reachTo; dy += 1)
      for (let dx = -reachTo; dx <= reachTo; dx += 1) {
        const [px, py] = [Math.floor(x) + dx, Math.floor(y) + dy];
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const value = grey[py * width + px]!;
        if (value < 0) continue;
        sum += value;
        count += 1;
      }
    return count > 0 ? toScreen(sum / count) : null;
  };
  const found = placedOf(piece, place).map((triangle) => {
    const middle = [0, 1].map(
      (axis) => triangle.reduce((sum, point) => sum + point[axis]!, 0) / 3
    ) as [number, number];
    return triangle.map(([x, y]) => {
      const at = [x + (middle[0] - x) * 0.2, y + (middle[1] - y) * 0.2];
      return near(at[0]!, at[1]!, 1) ?? near(at[0]!, at[1]!, 3) ?? 128;
    });
  });
  // Corners that meet have one tone.
  const met = new Map<string, number[]>();
  piece.triangles.forEach((triangle, index) =>
    triangle.forEach((corner, at) => {
      const key = keyOf(corner);
      met.set(key, [...(met.get(key) ?? []), found[index]![at]!]);
    })
  );
  return piece.triangles.map((triangle) =>
    triangle.map((corner) => {
      const list = met.get(keyOf(corner))!;
      return list.reduce((sum, value) => sum + value, 0) / list.length;
    })
  );
};

const tones = pieces.map((piece, index) =>
  tonesOf(piece, first.places[index]!)
);
const front = { drawn: 0, whole: 0 };
/** Square metres. A side as large as this is a front if photos show it. */
const BROAD = 1;
const way = ({ triangles }: Piece) => crossOf(triangles[0]!).normalize();
const needsPicture = pieces.map((piece, index) => {
  const place = first.places[index]!;
  let [sum, count, drawn] = [0, 0, 0];
  const hasPhoto = Boolean(
    (piece.layer.material as ShaderMaterial).uniforms?.showsUnseen
  );
  placedOf(piece, place).forEach((triangle, member) =>
    eachPixel(triangle, (x, y, shares) => {
      const at = y * seen.width + x;
      if (!(seen.grey[at]! >= 0)) return;
      const guess = shares.reduce(
        (all, share, corner) => all + share * tones[index]![member]![corner]!,
        0
      );
      sum += (toScreen(seen.grey[at]!) - guess) ** 2;
      count += 1;
      drawn += hasPhoto ? unseen.grey[at]! : 1;
    })
  );
  const shown = 1 - drawn / Math.max(1, count);
  const isWall = way(piece).y ** 2 < 0.1;
  const area = piece.size[0] * piece.size[1];
  if (shown > 0.3 && isWall && area > BROAD) piece.density = DENSITY.front;
  if (shown < 0.01 && way(piece).z < 0.5 && area > BROAD * 4)
    piece.density = DENSITY.hidden;
  const usual = (piece.density / place.scale) ** 2;
  if (piece.density === DENSITY.front) {
    front.drawn += drawn / place.scale ** 2;
    front.whole += count / place.scale ** 2;
  }
  return (
    count * usual > SMALL.area &&
    Math.min(...piece.size) * piece.density > SMALL.across &&
    Math.sqrt(sum / count) > PLAIN
  );
});

const pictured = pieces.filter((_, index) => needsPicture[index]);
const last = layOut(
  pictured.map((piece) => {
    const scale = piece.density;
    return {
      width: piece.size[0] * scale,
      height: piece.size[1] * scale,
      scale,
      // Small pieces lie in the holes of large ones.
      covers: (use: (x: number, y: number) => void) =>
        placedOf(piece, { x: 0, y: 0, scale: scale * 2 }).forEach((triangle) =>
          eachPixel(triangle, (x, y) => use(x / 2, y / 2))
        ),
    };
  }),
  {
    width: pictured.some(({ size, density }) => size[0] * density > WIDTH * 0.9)
      ? WIDTH * 2
      : WIDTH,
    pad: PAD,
    taken: WHITE,
  }
);
const flat = draw(pictured, last.places, last.size);

/** Fills what lies between the pieces from around it, so that none bleeds. */
const filled = ({ width, height, grey }: Picture) => {
  type Level = {
    width: number;
    height: number;
    sum: Float32Array;
    weight: Float32Array;
  };
  const levels: Level[] = [
    {
      width,
      height,
      sum: grey.map((value) => (value < 0 ? 0 : toScreen(value))),
      weight: grey.map((value) => Number(value >= 0)),
    },
  ];
  while (Math.max(levels.at(-1)!.width, levels.at(-1)!.height) > 1) {
    const under = levels.at(-1)!;
    const [w, h] = [Math.ceil(under.width / 2), Math.ceil(under.height / 2)];
    const [sum, weight] = [new Float32Array(w * h), new Float32Array(w * h)];
    under.sum.forEach((value, at) => {
      const into =
        Math.floor(at / under.width / 2) * w +
        Math.floor((at % under.width) / 2);
      sum[into]! += value;
      weight[into]! += under.weight[at]!;
    });
    levels.push({ width: w, height: h, sum, weight });
  }
  for (const [at, level] of [...levels.entries()].reverse()) {
    const over = levels[at + 1];
    level.sum.forEach((value, index) => {
      level.sum[index] =
        level.weight[index]! > 0
          ? value / level.weight[index]!
          : over
            ? over.sum[
                Math.floor(index / level.width / 2) * over.width +
                  Math.floor((index % level.width) / 2)
              ]!
            : 128;
    });
  }
  return levels[0]!.sum;
};
const greys = filled(flat);
/** A tone that only a twentieth of the picture is lighter than. */
const light = () => {
  const shown = flat.grey.filter((value) => value >= 0).sort();
  return toScreen(shown[Math.floor(shown.length * 0.95)] ?? 0);
};
const [width, height] = last.size;
const canvas = document.createElement('canvas');
Object.assign(canvas, { width, height });
const pen = canvas.getContext('2d')!;
const image = pen.createImageData(width, height);
greys.forEach((value, at) => {
  const [x, y] = [at % width, Math.floor(at / width)];
  const into = ((height - 1 - y) * width + x) * 4;
  image.data.fill(x < WHITE && y < WHITE ? 255 : value, into, into + 3);
  image.data[into + 3] = 255;
});
pen.putImageData(image, 0, 0);

// The joined shape. Corners that are the same are kept once.
const shape = {
  position: [] as number[],
  normal: [] as number[],
  uv: [] as number[],
  tone: [] as number[],
  index: [] as number[],
};
let nextPlace = 0;
const known = new Map<string, number>();
pieces.forEach((piece, index) => {
  const place = needsPicture[index] ? last.places[nextPlace++]! : null;
  piece.triangles.forEach((triangle, member) =>
    triangle.forEach((corner, at) => {
      const [u, v] = piece.flat[member]![at]!;
      const values = {
        position: corner
          .slice(0, 3)
          .map((value) => Math.round(value * 1e4) / 1e4),
        normal: corner.slice(3, 6).map((value) => Math.round(value * 127)),
        uv: place
          ? [
              Math.round(((place.x + u * place.scale) / width) * 65535),
              Math.round(((place.y + v * place.scale) / height) * 65535),
            ]
          : [0, 0],
        tone: [place ? 255 : Math.round(tones[index]![member]![at]!)],
      };
      const key = JSON.stringify(Object.values(values));
      if (!known.has(key)) {
        known.set(key, known.size);
        shape.position.push(...values.position);
        shape.normal.push(...values.normal);
        shape.uv.push(...values.uv);
        shape.tone.push(...values.tone);
      }
      shape.index.push(known.get(key)!);
    })
  );
});

const kept = pieces.flatMap(({ triangles }) => triangles);
// The wall itself is the largest piece that lies in the front's plane.
const wall = pieces
  .filter(
    ({ triangles }) =>
      crossOf(triangles[0]!).normalize().z > 0.99 &&
      triangles.every((triangle) =>
        reach(triangle, 2).every((z) => Math.abs(z) < 0.03)
      )
  )
  .toSorted((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
const ends = (wall?.triangles ?? kept).flatMap((triangle) =>
  reach(triangle, 0)
);
const atEnd = kept.filter((triangle) => reach(triangle, 2)[0] < -deep + 0.02);
const top = Math.max(...kept.map((triangle) => reach(triangle, 1)[1]));

/** Boxes round what stands on the ground before the front. */
const stepsOf = (): [number, number, number][] => {
  const cells = new Map<string, [number, number]>();
  for (const triangle of kept) {
    const [near, far] = reach(triangle, 2);
    if (reach(triangle, 1)[0] > PLAN.low || far < PLAN.out) continue;
    const [left, right] = reach(triangle, 0);
    const cell = (value: number) => Math.floor(value / PLAN.cell);
    for (let x = cell(left); x <= cell(right); x += 1)
      for (let z = cell(Math.max(0, near)); z <= cell(far); z += 1)
        cells.set(`${x},${z}`, [x, z]);
  }
  const boxes: [number, number, number][] = [];
  for (const [key, start] of cells) {
    if (!cells.delete(key)) continue;
    const group = [start];
    for (const [x, z] of group)
      for (const dx of [-1, 0, 1])
        for (const dz of [-1, 0, 1]) {
          const beside = `${x + dx},${z + dz}`;
          const next = cells.get(beside);
          if (next && cells.delete(beside)) group.push(next);
        }
    const [xs, zs] = [0, 1].map((axis) => group.map((cell) => cell[axis]!));
    boxes.push([
      Math.min(...xs!) * PLAN.cell,
      (Math.max(...xs!) + 1) * PLAN.cell,
      (Math.max(...zs!) + 1) * PLAN.cell,
    ]);
  }
  return boxes;
};

const lowest = [0, 1, 2].map((axis) =>
  shape.position.reduce(
    (least, value, at) => (at % 3 === axis ? Math.min(least, value) : least),
    Infinity
  )
);
const farthest = shape.position.reduce(
  (most, value, at) => Math.max(most, value - lowest[at % 3]!),
  0
);
Object.assign(window, {
  baked: {
    facts: {
      width: Math.max(...ends) - Math.min(...ends),
      top,
      roof: atEnd.length
        ? Math.max(...atEnd.map((triangle) => reach(triangle, 1)[1]))
        : top,
      deep,
      isWhole,
      steps: stepsOf(),
      drawn: front.drawn / Math.max(1e-6, front.whole),
      light: light(),
      from: lowest,
      unit: farthest / 65535,
      corners: known.size,
      triangles: shape.index.length / 3,
      picture: [width, height],
    },
    shape,
    image: canvas.toDataURL('image/png'),
    said: {
      pieces: pieces.length,
      pictured: pictured.length,
      layers: layers.length,
    },
  },
});
document.body.dataset.baked = 'yes';
