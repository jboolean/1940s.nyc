/**
 * The wrapped photo of every model. All faces are laid flat in one picture;
 * each pixel of it asks the photos, best first, whether they see its place
 * (a ray to the photographer decides). What no photo sees is healed: a piece
 * seen near by is laid there and its tone bent until it meets what is round it.
 */
import {
  type BufferGeometry,
  BufferGeometry as Geometry,
  DataTexture,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  type Matrix4,
  RGFormat,
  Vector3,
} from 'three';
import { fillHoles, heal, spread } from './heal.ts';
import type { Kit } from './page.ts';
import { rays } from './rays.ts';
import { grainOf, type Material } from './textures.ts';

/** Hints on a part. None is needed. */
export type Look = {
  /** Grey, 0 to 255, of a part that no photo shows, nor one like it. */
  tint?: number;
  /** What it is made of, where no photo shows it. */
  of?: Material;
  /** The part is the same on both sides of this x. */
  twin?: number;
  /** The photos show something else at its place: do not ask them. */
  hidden?: boolean;
  /** So they do right of this x: only the part left of it is asked. */
  until?: number;
  /** Looks like the part so far right, up and out from it. */
  borrow?: [number, number, number?];
  /** What is brighter than this grey is the sky, not the part. */
  sky?: number;
  /**
   * Where the front picture shows it: one piece for the whole part, or the
   * pieces that its places in x and y have there. `tint` sets its tone.
   */
  front?: Piece | Patch[];
};
/** Left, top, right and bottom in the front picture, in its pixels. */
export type Piece = [number, number, number, number];
export type Patch = {
  x: [number, number];
  y: [number, number];
  shows: Piece;
  /** The tone of this piece alone. */
  tint?: number;
};
/**
 * Ties a wall to a front picture that is a little off: pairs of a place on the
 * model and a pixel, in x and in y. Between two pairs it is stretched evenly.
 */
export const bent = (x: [number, number][], y: [number, number][]): Patch[] =>
  y.slice(1).flatMap(([top, high], j) =>
    x.slice(1).map(([right, end], i) => ({
      x: [x[i]![0], right],
      y: [y[j]![0], top],
      shows: [x[i]![1], high, end, y[j]![1]],
    }))
  );
export type Part = { geometry: BufferGeometry; look: Look };

/** Pixels a metre: as fine as the photo, within these. */
const DENSITY = { least: 40, most: 135, unseen: 64, back: 16 };
const WIDTH = 4096;
/** Graphics cards refuse a texture taller than this, and draw it black. */
const TALLEST = 8192;
const PAD = 2;
/** Faces this near square to each other are laid flat together. */
const SAME_WAY = Math.cos((25 * Math.PI) / 180);
/** Model and photo never agree better than this: pixels of a 2100 high photo. */
const MARGIN = 3;
const DEPTH = [1400, 2100] as const;
/** Square metres. An unseen area above this is made of the wall's texture. */
const LARGE = 1.5;

type Chart = {
  part: number;
  width: number;
  height: number;
  density: number;
  area: number;
  way: Vector3;
  corners: { at: Vector3[]; normal: Vector3[]; flat: [number, number][] }[];
  origin: [number, number];
  /** 0 outside, 1 inside, 2 the rim round it. */
  cover: Uint8Array;
  spots: Float32Array;
  normals: Float32Array;
  grey: Float32Array;
  known: Uint8Array;
  /** What a photo shows at this very place. */
  seen: Uint8Array;
  x: number;
  y: number;
};
type Flat = Omit<
  Chart,
  'cover' | 'spots' | 'normals' | 'grey' | 'known' | 'seen'
>;

let seed = 7;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const pixelsOf = (image: CanvasImageSource, width: number, height: number) => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0, width, height);
  const { data } = pen.getImageData(0, 0, width, height);
  const greys = new Uint8Array(width * height);
  for (let i = 0; i < greys.length; i += 1) greys[i] = data[i * 4 + 1]!;
  return greys;
};

/** Seen flatter than this, a photo yields to a front picture. */
const STEEP = 0.5;
/** Lays the front picture on a face that looks to the street. */
const fillFromFront = (
  { cover, known, grey, spots, normals, density }: Chart,
  picture: ReturnType<typeof frontOf>,
  patches: Patch[],
  tint?: number
) => {
  const { greys, wide, high } = picture;
  /** Pieces that share a tone keep their differences. */
  const tones = new Map<
    Patch | undefined,
    { all: number[]; places: number[] }
  >();
  // Where a pixel of the face is larger than one of the picture: their mean.
  const mean = (px: number, py: number, w: number, h: number) => {
    const many = [w, h].map((size) =>
      Math.max(1, Math.min(6, Math.round(size)))
    );
    let sum = 0;
    for (let j = 0; j < many[1]!; j += 1)
      for (let i = 0; i < many[0]!; i += 1) {
        const u = px + ((i + 0.5) / many[0]! - 0.5) * w - 0.5;
        const v = py + ((j + 0.5) / many[1]! - 0.5) * h - 0.5;
        const [ix, iy] = [
          Math.max(0, Math.min(wide - 2, Math.floor(u))),
          Math.max(0, Math.min(high - 2, Math.floor(v))),
        ];
        const [s, t] = [u - ix, v - iy].map((k) => Math.max(0, Math.min(1, k)));
        const at = iy * wide + ix;
        sum +=
          (greys[at]! * (1 - s!) + greys[at + 1]! * s!) * (1 - t!) +
          (greys[at + wide]! * (1 - s!) + greys[at + wide + 1]! * s!) * t!;
      }
    return sum / many[0]! / many[1]!;
  };
  const isIn = ({ x: [a, b], y: [c, d] }: Patch, x: number, y: number) =>
    x >= a - 0.012 && x <= b + 0.012 && y >= c - 0.012 && y <= d + 0.012;
  for (let i = 0; i < cover.length; i += 1) {
    if (!cover[i] || known[i] || normals[i * 3 + 2]! < 0.35) continue;
    const [x, y] = [spots[i * 3]!, spots[i * 3 + 1]!];
    // The first that has the place: a correction goes before what it covers.
    const last = patches.find((patch) => isIn(patch, x, y));
    if (!last) continue;
    const [left, top, right, bottom] = last.shows;
    const [w, h] = [last.x[1] - last.x[0], last.y[1] - last.y[0]];
    grey[i] = mean(
      left + ((x - last.x[0]) / w) * (right - left),
      bottom + ((y - last.y[0]) / h) * (top - bottom),
      Math.abs(right - left) / w / density,
      Math.abs(bottom - top) / h / density
    );
    known[i] = 1;
    const own = last.tint === undefined ? undefined : last;
    const tone = tones.get(own) ?? { all: [], places: [] };
    tones.set(own, tone);
    tone.places.push(i);
    if (tone.places.length % 7 === 1) tone.all.push(grey[i]!);
  }
  // To the tone of the photo, and its contrast hardly more than it was.
  for (const [own, { all, places }] of tones) {
    const aim = own?.tint ?? tint;
    if (aim === undefined) continue;
    const middle = all.sort((a, b) => a - b)[all.length >> 1]!;
    const more = Math.max(0.7, Math.min(1.25, aim / Math.max(1, middle)));
    for (const i of places) grey[i] = aim + (grey[i]! - middle) * more;
  }
};
const frontOf = (image: HTMLImageElement) => {
  const [wide, high] = [image.naturalWidth, image.naturalHeight];
  return { greys: pixelsOf(image, wide, high), wide, high };
};

type Triangles = Float32Array;
/** One photo: its greys, its mask and how far away the model is in it. */
const viewOf = (kit: Kit, number: number, triangles: Triangles) => {
  const { uniforms } = kit.photo(number);
  const image = uniforms.photo!.value.image as HTMLImageElement;
  const [wide, high] = [image.naturalWidth, image.naturalHeight];
  const greys = pixelsOf(image, wide, high);
  const maskImage = uniforms.mask!.value.image as HTMLCanvasElement;
  const [maskWide, maskHigh] = [maskImage.width, maskImage.height];
  const mask = pixelsOf(maskImage, maskWide, maskHigh);
  const toPhoto = uniforms.toPhoto!.value as Matrix4;
  const m = toPhoto.elements;
  const from = (uniforms.from!.value as Vector3).clone();
  const back = toPhoto.clone().invert();
  // A point that lies w metres deep at (u, v) of the photo: from + w * way.
  const wayAt = (u: number, v: number) => {
    const point = new Vector3(u * 2 - 1, 1 - v * 2, 0.5).applyMatrix4(back);
    const w = m[3]! * point.x + m[7]! * point.y + m[11]! * point.z + m[15]!;
    return point.sub(from).divideScalar(w);
  };
  const corner = wayAt(0, 0);
  const right = wayAt(1, 0).sub(corner);
  const down = wayAt(0, 1).sub(corner);
  const [W, H] = DEPTH;
  const nearness = new Float32Array(W * H);
  const put = (x: number, y: number, z: number) => {
    const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    return [
      (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w) * 0.5 + 0.5) * W,
      (0.5 - ((m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) * 0.5) * H,
      1 / w,
    ] as const;
  };
  for (let i = 0; i < triangles.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) =>
      put(triangles[i + k]!, triangles[i + k + 1]!, triangles[i + k + 2]!)
    ) as [
      readonly [number, number, number],
      readonly [number, number, number],
      readonly [number, number, number],
    ];
    if (Math.min(a[2], b[2], c[2]) <= 0) continue;
    const whole = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(whole) < 1e-6) continue;
    const x1 = Math.min(W - 1, Math.max(a[0], b[0], c[0]));
    const y1 = Math.min(H - 1, Math.max(a[1], b[1], c[1]));
    for (
      let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
      y <= y1;
      y += 1
    )
      for (
        let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
        x <= x1;
        x += 1
      ) {
        const [px, py] = [x + 0.5 - a[0], y + 0.5 - a[1]];
        const s = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / whole;
        const t = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / whole;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const near = a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]);
        if (near > nearness[y * W + x]!) nearness[y * W + x] = near;
      }
  }
  return {
    greys,
    wide,
    high,
    mask,
    maskWide,
    maskHigh,
    m,
    from,
    corner,
    right,
    down,
    nearness,
    focal: (high / 2) * Math.hypot(m[1]!, m[5]!, m[9]!),
    gain: 1,
  };
};
type View = ReturnType<typeof viewOf>;

const AROUND = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
] as const;

/** What a photo shows of a place: its grey, and how sure that is. */
const asker = (isHidden: ReturnType<typeof rays>) => {
  const answer = { grey: 0, sure: 0 };
  const ask = (
    view: View,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    sky: number,
    lift = 0.006
  ) => {
    answer.sure = 0;
    const { m, from, wide, high, greys } = view;
    const [dx, dy, dz] = [from.x - x, from.y - y, from.z - z];
    const far = Math.hypot(dx, dy, dz);
    const slant = (nx * dx + ny * dy + nz * dz) / far;
    if (slant < 0.09) return answer;
    const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    if (w < 0.1) return answer;
    const u = ((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w) * 0.5 + 0.5;
    const v = 0.5 - ((m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) * 0.5;
    if (u < 0.006 || v < 0.006 || u > 0.994 || v > 0.994) return answer;
    if (
      view.mask[
        Math.floor(v * view.maskHigh) * view.maskWide +
          Math.floor(u * view.maskWide)
      ]! > 90
    )
      return answer;
    // What the photo sees just round this place, over or under its plane.
    const [W, H] = DEPTH;
    const { nearness, corner, right, down } = view;
    // On a slanting face a pixel is many centimetres of it.
    const margin = MARGIN * Math.min(2.5, Math.max(1, 0.45 / slant));
    let [highest, lowest, before] = [-Infinity, Infinity, 0];
    for (let k = 0; k < AROUND.length; k += 1) {
      const sx = Math.floor(u * W + AROUND[k]![0] * margin);
      const sy = Math.floor(v * H + AROUND[k]![1] * margin);
      const near = nearness[sy * W + sx];
      if (!near) {
        lowest = -Infinity;
        continue;
      }
      if (1 / near < w - 0.2) before += 1;
      const [s, t] = [(sx + 0.5) / W, (sy + 0.5) / H];
      const above =
        nx * (from.x + (corner.x + right.x * s + down.x * t) / near - x) +
        ny * (from.y + (corner.y + right.y * s + down.y * t) / near - y) +
        nz * (from.z + (corner.z + right.z * s + down.z * t) / near - z);
      if (above > highest) highest = above;
      if (above < lowest) lowest = above;
    }
    // Only where these differ does a ray have to tell.
    if (before === AROUND.length) return answer;
    if (
      (highest > 0.012 || lowest < -0.012) &&
      isHidden(x + nx * lift, y + ny * lift, z + nz * lift, dx, dy, dz)
    )
      return answer;
    const [px, py] = [u * wide - 0.5, v * high - 0.5];
    const [ix, iy] = [Math.floor(px), Math.floor(py)];
    const [fx, fy] = [px - ix, py - iy];
    const at = iy * wide + ix;
    const grey =
      (greys[at]! * (1 - fx) + greys[at + 1]! * fx) * (1 - fy) +
      (greys[at + wide]! * (1 - fx) + greys[at + wide + 1]! * fx) * fy;
    if (grey > sky) return answer;
    answer.grey = grey * view.gain;
    // Close to an edge of the model the photo may already show the other side.
    answer.sure = highest > 0.03 || lowest < -0.05 ? 1 : 2;
    if (sky < 255 && answer.sure === 1) {
      // The bright rim that the sky leaves on an edge.
      for (let k = 2; k <= 6; k += 2)
        if (greys[at - k * wide]! > sky + 20) answer.sure = 0;
    }
    return answer;
  };
  return ask;
};

/** Cuts a part into faces that can be laid flat. */
const chartsOf = ({ geometry }: Part, part: number): Flat[] => {
  const { position, normal } = geometry.attributes;
  const read = (from: typeof position, i: number) =>
    new Vector3(from!.getX(i), from!.getY(i), from!.getZ(i));
  const triangles = Array.from({ length: position!.count / 3 }, (_, t) => {
    const at = [0, 1, 2].map((k) => read(position, t * 3 + k));
    const normals = [0, 1, 2].map((k) => read(normal, t * 3 + k).normalize());
    const cross = at[1]!.clone().sub(at[0]!).cross(at[2]!.clone().sub(at[0]!));
    const area = cross.length() / 2;
    cross.normalize();
    if (cross.dot(normals[0]!) < 0) cross.negate();
    return { at, normals, area, way: cross };
  }).filter(({ area }) => area > 1e-7);
  const key = ({ x, y, z }: Vector3) =>
    `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
  const beside = new Map<string, number[]>();
  const edges = triangles.map(({ at }, t) => {
    const keys = at.map(key);
    return keys.map((one, k) => {
      const edge = [one, keys[(k + 1) % 3]!].sort().join('|');
      const list = beside.get(edge);
      if (list) list.push(t);
      else beside.set(edge, [t]);
      return edge;
    });
  });
  const isTaken = triangles.map(() => false);
  return triangles
    .map((_, t) => t)
    .sort((a, b) => triangles[b]!.area - triangles[a]!.area)
    .flatMap((start): Flat[] => {
      if (isTaken[start]) return [];
      isTaken[start] = true;
      const { way } = triangles[start]!;
      const members = [start];
      for (const member of members)
        for (const edge of edges[member]!)
          for (const next of beside.get(edge)!) {
            if (isTaken[next] || triangles[next]!.way.dot(way) < SAME_WAY)
              continue;
            isTaken[next] = true;
            members.push(next);
          }
      const across =
        Math.abs(way.y) > 0.99
          ? new Vector3(1, 0, 0)
          : new Vector3(0, 1, 0).cross(way).normalize();
      const up = way.clone().cross(across);
      const corners = members.map((member) => {
        const { at, normals } = triangles[member]!;
        return {
          at,
          normal: normals,
          flat: at.map((p): [number, number] => [p.dot(across), p.dot(up)]),
        };
      });
      const all = corners.flatMap(({ flat }) => flat);
      const least = [0, 1].map((k) =>
        all.reduce((low, p) => Math.min(low, p[k]!), Infinity)
      ) as [number, number];
      const most = [0, 1].map((k) =>
        all.reduce((top, p) => Math.max(top, p[k]!), -Infinity)
      );
      return [
        {
          part,
          width: most[0]! - least[0],
          height: most[1]! - least[1],
          density: 0,
          area: members.reduce((sum, t) => sum + triangles[t]!.area, 0),
          way,
          corners,
          origin: least,
          x: 0,
          y: 0,
        },
      ];
    });
};

/** Gives every pixel of a face its place and its normal. */
const drawn = (flat: Flat): Chart => {
  const { density, origin } = flat;
  const width = Math.max(1, Math.ceil(flat.width * density)) + 2 * PAD;
  const height = Math.max(1, Math.ceil(flat.height * density)) + 2 * PAD;
  const size = width * height;
  const cover = new Uint8Array(size);
  const spots = new Float32Array(size * 3);
  const normals = new Float32Array(size * 3);
  for (const { at, normal, flat: corners } of flat.corners) {
    const [a, b, c] = corners.map(([u, v]) => [
      (u - origin[0]) * density + PAD,
      (v - origin[1]) * density + PAD,
    ]) as [number[], number[], number[]];
    const whole =
      (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
    if (Math.abs(whole) < 1e-9) continue;
    const RIM = 1.5;
    // Pixels between a corner and the side over against it.
    const highs = [
      [b, c],
      [c, a],
      [a, b],
    ].map(
      ([p, q]) =>
        Math.abs(whole) /
        Math.max(1e-6, Math.hypot(p![0]! - q![0]!, p![1]! - q![1]!))
    );
    const [x0, y0] = [0, 1].map((k) =>
      Math.max(0, Math.floor(Math.min(a[k]!, b[k]!, c[k]!) - RIM))
    ) as [number, number];
    const x1 = Math.min(width - 1, Math.max(a[0]!, b[0]!, c[0]!) + RIM);
    const y1 = Math.min(height - 1, Math.max(a[1]!, b[1]!, c[1]!) + RIM);
    for (let y = y0; y <= y1; y += 1)
      for (let x = x0; x <= x1; x += 1) {
        const pixel = y * width + x;
        if (cover[pixel] === 1) continue;
        const [px, py] = [x + 0.5 - a[0]!, y + 0.5 - a[1]!];
        let s = (px * (c[1]! - a[1]!) - (c[0]! - a[0]!) * py) / whole;
        let t = ((b[0]! - a[0]!) * py - px * (b[1]! - a[1]!)) / whole;
        let r = 1 - s - t;
        if (
          r * highs[0]! < -RIM ||
          s * highs[1]! < -RIM ||
          t * highs[2]! < -RIM
        )
          continue;
        const isIn = r >= 0 && s >= 0 && t >= 0;
        if (!isIn) {
          if (cover[pixel]) continue;
          [r, s, t] = [Math.max(0, r), Math.max(0, s), Math.max(0, t)];
          const sum = r + s + t;
          [r, s, t] = [r / sum, s / sum, t / sum];
        }
        cover[pixel] = isIn ? 1 : 2;
        const i = pixel * 3;
        spots[i] = at[0]!.x * r + at[1]!.x * s + at[2]!.x * t;
        spots[i + 1] = at[0]!.y * r + at[1]!.y * s + at[2]!.y * t;
        spots[i + 2] = at[0]!.z * r + at[1]!.z * s + at[2]!.z * t;
        normals[i] = normal[0]!.x * r + normal[1]!.x * s + normal[2]!.x * t;
        normals[i + 1] = normal[0]!.y * r + normal[1]!.y * s + normal[2]!.y * t;
        normals[i + 2] = normal[0]!.z * r + normal[1]!.z * s + normal[2]!.z * t;
      }
  }
  return {
    ...flat,
    width,
    height,
    cover,
    spots,
    normals,
    grey: new Float32Array(size),
    known: new Uint8Array(size),
    seen: new Uint8Array(size),
  };
};

/** Moves a place and its normal to the like place of another part. */
type Move = {
  scale: [number, number, number];
  shift: [number, number, number];
};
const HERE: Move = { scale: [1, 1, 1], shift: [0, 0, 0] };

const count = (list: Uint8Array) => {
  let sum = 0;
  for (const one of list) if (one) sum += 1;
  return sum;
};

/** Lets one photo, asked at `move`, fill what is not known yet. */
const fillFrom = (
  chart: Chart,
  ask: ReturnType<typeof asker>,
  view: View,
  move: Move,
  { sky = 255, until = Infinity }: Look
) => {
  const { cover, known, grey, spots, normals, width, height } = chart;
  const size = width * height;
  const [sx, sy, sz] = move.scale;
  const [mx, my, mz] = move.shift;
  const nothing = { grey: 0, sure: 0 };
  const look = (i: number) =>
    spots[i * 3]! * sx + mx > until
      ? nothing
      : ask(
          view,
          spots[i * 3]! * sx + mx,
          spots[i * 3 + 1]! * sy + my,
          spots[i * 3 + 2]! * sz + mz,
          normals[i * 3]! * Math.sign(sx),
          normals[i * 3 + 1]!,
          normals[i * 3 + 2]!,
          sky,
          // The like place may lie a little inside of the other part.
          move === HERE ? undefined : 0.045
        );
  // A few tries tell whether it is worth asking for every pixel.
  let isWorth = false;
  let tries = Math.min(90, 8 + size / 80);
  for (let k = 0; k < size * 3 && tries > 0 && !isWorth; k += 1) {
    const i = Math.floor(random() * size);
    if (!cover[i] || known[i]) continue;
    tries -= 1;
    isWorth = look(i).sure > 0;
  }
  if (!isWorth) return false;
  const hasSome = known.some(Boolean);
  // What is known beside a gap says how the tones differ.
  const marked = new Uint8Array(size);
  for (let i = 0; i < size; i += 1)
    marked[i] = Number(cover[i]! > 0 && !known[i]);
  const wanted = hasSome ? spread(marked, width, height, 6) : cover;
  const [found, sure] = [new Float32Array(size), new Uint8Array(size)];
  let [shown, certain] = [0, 0];
  for (let i = 0; i < size; i += 1) {
    if (!wanted[i] || !cover[i]) continue;
    const answer = look(i);
    if (!answer.sure) continue;
    found[i] = answer.grey;
    sure[i] = answer.sure;
    shown += 1;
    if (answer.sure === 2) certain += 1;
  }
  if (!shown) return false;
  // Of thin things all lies close to an edge.
  const least = certain < shown * 0.6 ? 1 : 2;
  const has = sure.map((s) => Number(s >= least));
  const before = known.slice();
  if (hasSome) heal({ grey, known, width, height }, found, has);
  else
    for (let i = 0; i < size; i += 1)
      if (has[i]) [grey[i], known[i]] = [found[i]!, 1];
  if (move === HERE)
    for (let i = 0; i < size; i += 1)
      if (known[i] && !before[i]) chart.seen[i] = 1;
  return true;
};

/** Parts of the same shape, nearest first, and the way to each. */
const alike = (parts: Part[]) => {
  const boxes = parts.map(({ geometry }) => {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    return { min, size: max.clone().sub(min) };
  });
  const byCount = new Map<number, number[]>();
  parts.forEach(({ geometry, look }, i) => {
    if (look.hidden) return;
    const corners = geometry.attributes.position!.count;
    byCount.set(corners, [...(byCount.get(corners) ?? []), i]);
  });
  const isNear = (a: number, b: number) =>
    Math.abs(a - b) < 0.012 + 0.1 * Math.max(a, b);
  const find = (index: number): { part: number; move: Move }[] => {
    const own = boxes[index]!;
    return (
      byCount.get(parts[index]!.geometry.attributes.position!.count) ?? []
    )
      .filter((other) => {
        const { size } = boxes[other]!;
        return (
          other !== index &&
          isNear(size.x, own.size.x) &&
          isNear(size.y, own.size.y) &&
          isNear(size.z, own.size.z)
        );
      })
      .sort(
        (a, b) =>
          boxes[a]!.min.distanceTo(own.min) - boxes[b]!.min.distanceTo(own.min)
      )
      .slice(0, 6)
      .map((part) => {
        const other = boxes[part]!;
        const axes = ['x', 'y', 'z'] as const;
        const scale = axes.map(
          (axis) => (other.size[axis] + 1e-6) / (own.size[axis] + 1e-6)
        ) as Move['scale'];
        const shift = axes.map(
          (axis, k) => other.min[axis] - own.min[axis] * scale[k]!
        ) as Move['shift'];
        return { part, move: { scale, shift } };
      });
  };
  const met = new Map<number, ReturnType<typeof find>>();
  return (index: number) => {
    const list = met.get(index) ?? find(index);
    met.set(index, list);
    return list;
  };
};

/** Light falls from above: how bright a face is, by the way that it looks. */
const lit = (y: number) => (y > 0.5 ? 1.15 : y < -0.5 ? 0.8 : 1);

type Sample = { at: Vector3; way: Vector3; grey: number };
const samplesOf = (chart: Chart, most: number, reach: number): Sample[] => {
  const places: number[] = [];
  chart.known.forEach((k, i) => {
    if (k) places.push(i);
  });
  if (!places.length) return [];
  return Array.from({ length: Math.min(most, places.length) }, () => {
    const i = places[Math.floor(random() * places.length)]!;
    const [x, y] = [i % chart.width, Math.floor(i / chart.width)];
    let [sum, n] = [0, 0];
    for (let v = y - reach; v <= y + reach; v += 1)
      for (let u = x - reach; u <= x + reach; u += 1) {
        if (u < 0 || v < 0 || u >= chart.width || v >= chart.height) continue;
        const j = v * chart.width + u;
        if (!chart.known[j]) continue;
        sum += chart.grey[j]!;
        n += 1;
      }
    const [p, q] = [chart.spots, chart.normals];
    return {
      at: new Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]),
      way: new Vector3(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]),
      grey: sum / n,
    };
  });
};
const toneAt = (
  samples: Sample[],
  spots: Float32Array,
  normals: Float32Array,
  i: number
) => {
  let [sum, weight] = [0, 0];
  const [x, y, z] = [spots[i * 3]!, spots[i * 3 + 1]!, spots[i * 3 + 2]!];
  const [nx, ny, nz] = [
    normals[i * 3]!,
    normals[i * 3 + 1]!,
    normals[i * 3 + 2]!,
  ];
  for (const { at, way, grey } of samples) {
    const near = 0.02 + (at.x - x) ** 2 + (at.y - y) ** 2 + (at.z - z) ** 2;
    const same = 0.15 + Math.max(0, way.x * nx + way.y * ny + way.z * nz) ** 2;
    const w = same / near;
    sum += (w * grey * lit(ny)) / lit(way.y);
    weight += w;
  }
  return sum / weight;
};

/** Finds each face its place in the picture: rows of falling height. */
const pack = (
  charts: { width: number; height: number; x: number; y: number }[]
) => {
  let [x, y, row] = [0, 0, 0];
  for (const chart of charts.toSorted((a, b) => b.height - a.height)) {
    if (x + chart.width > WIDTH) [x, y, row] = [0, y + row, 0];
    [chart.x, chart.y] = [x, y];
    x += chart.width;
    row = Math.max(row, chart.height);
  }
  return Math.ceil((y + row) / 4) * 4;
};

/** Brings the tones of every photo to those of the first. */
const matchTones = (
  charts: Chart[],
  views: View[],
  ask: ReturnType<typeof asker>
) => {
  const large = charts
    .filter(({ area }) => area > 1)
    .flatMap((chart) =>
      Array.from({ length: Math.min(4000, chart.cover.length) }, () => ({
        chart,
        i: Math.floor(random() * chart.cover.length),
      })).filter(({ i }) => chart.cover[i] === 1)
    );
  const isDone = views.map((_, k) => k === 0);
  for (let round = 1; round < views.length; round += 1)
    for (const [k, view] of views.entries()) {
      if (isDone[k]) continue;
      const pairs = large.flatMap(({ chart: { spots, normals }, i }) => {
        const place = [
          ...spots.subarray(i * 3, i * 3 + 3),
          ...normals.subarray(i * 3, i * 3 + 3),
        ] as [number, number, number, number, number, number];
        const own = { ...ask(view, ...place, 255) };
        if (own.sure < 2) return [];
        for (const [other, there] of views.entries()) {
          if (!isDone[other]) continue;
          const { sure, grey } = ask(there, ...place, 255);
          if (sure === 2) return [[own.grey, grey] as const];
        }
        return [];
      });
      if (pairs.length < 60) continue;
      const middle = (side: 0 | 1) =>
        pairs.map((pair) => pair[side]).sort((a, b) => a - b)[
          pairs.length >> 1
        ]!;
      view.gain = middle(1) / Math.max(1, middle(0));
      isDone[k] = true;
    }
};

/**
 * `front` is a picture taken squarely of the front, as an image model makes it
 * from the photos. It only shows the parts whose look says where.
 */
export const wrap = (
  kit: Kit,
  parts: Part[],
  photos: number,
  front?: HTMLImageElement
): Group => {
  seed = 7;
  const triangles = new Float32Array(
    parts.flatMap(({ geometry }) => [...geometry.attributes.position!.array])
  );
  const views = Array.from({ length: photos }, (_, k) =>
    viewOf(kit, k, triangles)
  );
  const ask = asker(rays(triangles));
  const lookOf = ({ part }: { part: number }) => parts[part]!.look;
  const remade = front && frontOf(front);
  const patchesOf = ({ part, way }: { part: number; way: Vector3 }) => {
    const { front: shown } = lookOf({ part });
    if (!remade || !shown || way.z < 0.35) return undefined;
    if (typeof shown[0] !== 'number') return shown as Patch[];
    const { geometry } = parts[part]!;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    return [
      { x: [min.x, max.x], y: [min.y, max.y], shows: shown as Piece },
    ] as Patch[];
  };

  // How well each photo sees each face, from a few places on it.
  const flats = parts.flatMap(chartsOf);
  const groups = new Map<string, number[]>();
  const sights = flats.map((flat) => {
    const { way } = flat;
    const group = [way.x, way.y, way.z].map((v) => Math.round(v)).join();
    const sums = groups.get(group) ?? views.map(() => 0);
    groups.set(group, sums);
    const sky = lookOf(flat).sky ?? 255;
    let finest = 0;
    let steepest = 0;
    const shares = views.map((view, k) => {
      if (lookOf(flat).hidden) return 0;
      let hits = 0;
      const tries = flat.area > 0.3 ? 60 : 8;
      for (let i = 0; i < tries; i += 1) {
        const { at, normal } =
          flat.corners[Math.floor(random() * flat.corners.length)]!;
        const [a, b] = [Math.sqrt(random()), random()];
        const mix = ([p, q, r]: Vector3[]) =>
          new Vector3()
            .addScaledVector(p!, 1 - a)
            .addScaledVector(q!, a * (1 - b))
            .addScaledVector(r!, a * b);
        const [p, n] = [mix(at), mix(normal)];
        if (!ask(view, p.x, p.y, p.z, n.x, n.y, n.z, sky).sure) continue;
        const away = view.from.clone().sub(p);
        const far = away.length();
        const fine = view.focal / far;
        finest = Math.max(finest, fine);
        steepest = Math.max(steepest, away.dot(n) / far);
        hits += (fine ** 2 * away.dot(n)) / far;
      }
      sums[k]! += (hits / tries) * flat.area;
      return hits / tries;
    });
    flat.density = finest
      ? Math.min(DENSITY.most, Math.max(DENSITY.least, finest))
      : way.z < -0.7
        ? DENSITY.back
        : flat.area > 1
          ? DENSITY.unseen
          : 90;
    if (patchesOf(flat)) flat.density = Math.max(flat.density, 95);
    return { group, shares, isWellSeen: steepest > STEEP };
  });
  // A large building gets fewer pixels a metre, so that all fits one texture.
  for (const flat of flats)
    flat.density = Math.min(flat.density, (WIDTH - 3 * PAD) / flat.width);
  const isTooTall = () =>
    pack(
      flats.map(({ width, height, density }) => ({
        width: Math.ceil(width * density) + 2 * PAD,
        height: Math.ceil(height * density) + 2 * PAD,
        x: 0,
        y: 0,
      }))
    ) > TALLEST;
  while (isTooTall()) for (const flat of flats) flat.density *= 0.92;
  const charts = flats.map(drawn);
  matchTones(charts, views, ask);

  // What the photos show: at the place itself, on its twin, on a like part.
  const likeOf = alike(parts);
  charts.forEach((chart, index) => {
    const look = lookOf(chart);
    const { hidden, borrow, twin } = look;
    const { group, shares, isWellSeen } = sights[index]!;
    const patches = patchesOf(chart);
    if (patches && !isWellSeen)
      fillFromFront(chart, remade!, patches, look.tint);
    if (hidden) {
      if (patches && isWellSeen)
        fillFromFront(chart, remade!, patches, look.tint);
      return;
    }
    const sums = groups.get(group)!;
    const best = Math.max(...shares);
    const order = views
      .map((_, k) => k)
      .sort(
        (a, b) =>
          Number(shares[b]! > best / 2) - Number(shares[a]! > best / 2) ||
          sums[b]! - sums[a]!
      );
    const moves: Move[] = borrow
      ? [{ scale: [1, 1, 1], shift: [borrow[0], borrow[1], borrow[2] ?? 0] }]
      : [HERE];
    if (twin !== undefined)
      moves.push(
        ...moves.map(({ scale, shift }): Move => ({
          scale: [-1, 1, 1],
          shift: [2 * twin * scale[0] + shift[0], shift[1], shift[2]],
        }))
      );
    const whole = count(chart.cover);
    let isDone = count(chart.known) > whole * 0.985;
    const askAll = (move: Move) => {
      for (const k of order) {
        if (isDone) return;
        if (fillFrom(chart, ask, views[k]!, move, look))
          isDone = count(chart.known) > whole * 0.985;
      }
    };
    moves.forEach(askAll);
    // A small gap is healed better from the part's own than from a like one.
    if (!borrow && !isDone && count(chart.known) < whole * 0.65)
      for (const { move } of likeOf(chart.part)) askAll(move);
    if (patches && isWellSeen)
      fillFromFront(chart, remade!, patches, look.tint);
  });

  // The rest is healed from what is known of the same face, part or wall.
  const known = charts.map(({ known }) => count(known));
  const wallIndex = charts.reduce(
    (best, { way, density }, i) =>
      Math.abs(way.y) < 0.3 &&
      known[i]! / density ** 2 >
        (known[best] ?? 0) / (charts[best]?.density ?? 1) ** 2
        ? i
        : best,
    0
  );
  const wall = charts[wallIndex]!;
  const ofWall = charts
    .filter(
      ({ area, way, density }, i) =>
        Math.abs(way.y) < 0.3 && area > 6 && known[i]! / density ** 2 > 3
    )
    .flatMap((chart) => samplesOf(chart, 150, 10));
  const byPart = new Map<number, Sample[]>();
  charts.forEach((chart, i) => {
    if (!known[i]) return;
    const list = byPart.get(chart.part) ?? [];
    byPart.set(chart.part, list);
    if (list.length < 90) list.push(...samplesOf(chart, 14, 3));
  });
  const anywhere = [...byPart.values()].flatMap((list) => list.slice(0, 6));
  const cloth = {
    grey: wall.grey.slice(),
    known: wall.known.slice(),
    width: wall.width,
    height: wall.height,
    density: wall.density,
  };
  const fill = fillHoles(cloth, LARGE, random);
  charts.forEach((chart, i) => {
    const { tint, of } = lookOf(chart);
    const near = (
      byPart.get(chart.part) ??
      likeOf(chart.part).flatMap(({ part, move }) =>
        (byPart.get(part) ?? []).map((sample) => ({
          ...sample,
          at: sample.at
            .clone()
            .sub(new Vector3(...move.shift))
            .divide(new Vector3(...move.scale)),
        }))
      )
    ).slice(0, 90);
    const isWall = Math.abs(chart.way.y) < 0.3 && chart.area > LARGE;
    // A face that looks quite another way than all that is seen has its own light.
    const isOther = !near.some(({ way }) => way.dot(chart.way) > 0.3);
    const isLikeWall =
      !isWall || ofWall.some(({ way }) => way.dot(chart.way) > 0.9);
    const tone =
      near.length && !((isOther || of) && tint !== undefined)
        ? (at: number) => toneAt(near, chart.spots, chart.normals, at)
        : tint !== undefined
          ? () => tint * lit(chart.way.y)
          : (at: number) =>
              toneAt(
                isWall && ofWall.length ? ofWall : anywhere,
                chart.spots,
                chart.normals,
                at
              ) * (isLikeWall ? 1 : 0.92);
    if (known[i]! < count(chart.cover))
      fill(chart, tone, isWall, of && grainOf(of));
  });

  const height = pack(charts);
  const picture = new Float32Array(WIDTH * height);
  const isDrawn = new Uint8Array(WIDTH * height);
  const isSeen = new Uint8Array(WIDTH * height);
  const [position, normal, uv]: number[][] = [[], [], []];
  for (const chart of charts) {
    for (let v = 0; v < chart.height; v += 1)
      for (let u = 0; u < chart.width; u += 1) {
        const from = v * chart.width + u;
        if (!chart.cover[from]) continue;
        const to = (chart.y + v) * WIDTH + chart.x + u;
        picture[to] = chart.grey[from]!;
        isDrawn[to] = 1;
        isSeen[to] = chart.seen[from] ? 255 : 0;
      }
    const { density, origin } = chart;
    for (const corner of chart.corners)
      for (let k = 0; k < 3; k += 1) {
        position!.push(...corner.at[k]!.toArray());
        normal!.push(...corner.normal[k]!.toArray());
        const [u, v] = corner.flat[k]!;
        uv!.push(
          (chart.x + PAD + (u - origin[0]) * density) / WIDTH,
          (chart.y + PAD + (v - origin[1]) * density) / height
        );
      }
  }
  // Between the faces goes what lies round them, so that no edge shows.
  heal(
    { grey: picture, known: isDrawn, width: WIDTH, height },
    new Float32Array(picture.length),
    new Uint8Array(picture.length).fill(1)
  );
  const data = new Uint8Array(picture.length * 2);
  picture.forEach((grey, i) => {
    data[i * 2] = Math.max(0, Math.min(255, Math.round(grey)));
    data[i * 2 + 1] = isSeen[i]!;
  });
  const texture = new DataTexture(data, WIDTH, height, RGFormat);
  Object.assign(texture, {
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    anisotropy: 8,
    unpackAlignment: 1,
    needsUpdate: true,
  });
  const geometry = new Geometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position!, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normal!, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  // One of the kit's own materials, so that a page can ask what is unseen.
  const material = kit.photo();
  material.uniforms.wrapped = { value: texture };
  material.vertexShader = `
    varying vec2 at;
    void main() {
      at = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  material.fragmentShader = `
    uniform sampler2D wrapped; uniform bool showsUnseen; varying vec2 at;
    void main() {
      vec2 got = texture2D(wrapped, at).rg;
      float grey = got.r <= 0.04045 ? got.r / 12.92 : pow((got.r + 0.055) / 1.055, 2.4);
      vec3 color = showsUnseen && got.g < 0.5 ? vec3(1.0, 0.2, 0.6) : vec3(grey);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`;
  const group = new Group();
  group.add(new Mesh(geometry, material));
  return group;
};
