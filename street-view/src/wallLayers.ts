import { fillCourses } from './patch.ts';
import sharp from 'sharp';
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  type Point,
} from './camera.ts';
import { worthOf, type FaceRecord, type FaceView } from './faceViews.ts';
import {
  PIXELS_PER_METER,
  readGreyPhoto,
  warp,
  type GreyImage,
} from './flattenFront.ts';
import { isLater, readWalls, type WallReading } from './wallReading.ts';

/**
 * A face as one photo shows it. `usable` is 255 where it is the wall. What is
 * set in `once`, such as words and shops, is never repeated elsewhere.
 */
export type Layer = {
  grey: Uint8Array;
  usable: Uint8Array;
  once?: Uint8Array;
  /** 1 where a sign stands before the wall, and was cut out of `usable`. */
  sign?: Uint8Array;
};

/** Whether a photo is of use at a spot, across and up in metres. */
export type Shows = (x: number, y: number) => boolean;

/** Spots are judged this far apart. */
const SPOT_METERS = 0.25;

/** Black where the photo is of no use, on a coarse grid of the picture. */
const judged = async (
  shows: Shows,
  width: number,
  top: number,
  [w, h]: [number, number]
) => {
  const [across, down] = [width, top].map((meters) =>
    Math.ceil(meters / SPOT_METERS)
  ) as [number, number];
  const spots = Uint8Array.from({ length: across * down }, (_, i) =>
    shows(
      (((i % across) + 0.5) / across) * width,
      top - ((Math.floor(i / across) + 0.5) / down) * top
    )
      ? 255
      : 0
  );
  return sharp(spots, { raw: { width: across, height: down, channels: 1 } })
    .resize(w, h, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer();
};

/** The rough black edge of the negative, as a share of the photo. */
const NEGATIVE_EDGE = 0.025;
/** Outlines of things are cut out this much wider, in grid units. */
const MARGIN = 6;
const STEP_METERS = 0.1;

/** The top of the wall above each place along it; null where none shows. */
export const topAlong = (shown: Point[], width: number) =>
  Array.from(
    { length: Math.max(1, Math.round(width / STEP_METERS)) },
    (_, i) => {
      const x = (i + 0.5) * STEP_METERS;
      const heights = shown.flatMap(([ax, ay], index) => {
        const [bx, by] = shown.at(index - 1)!;
        return ax === bx || (ax - x) * (bx - x) > 0
          ? []
          : [ay + ((by - ay) * (x - ax)) / (bx - ax)];
      });
      return heights.length > 0 ? Math.max(...heights) : null;
    }
  );

export const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** What the photo is stretched by, so that its roof meets the real one. */
const MAX_STRETCH = 1.7;
export const stretchOf = (
  { shown, cut }: FaceView,
  width: number,
  height: number
) => {
  if (cut.includes('top')) return 1;
  const tops = topAlong(shown, width).filter((top) => top !== null);
  const stretch = tops.length > 0 ? height / median(tops) : 1;
  return stretch > MAX_STRETCH || stretch < 1 / MAX_STRETCH ? 1 : stretch;
};

const polygon = (points: Point[], color: string, grow = 0) =>
  `<polygon points="${points.map((at) => at.join()).join(' ')}" fill="${color}" stroke="${color}" stroke-width="${grow * 2}" stroke-linejoin="round"/>`;

/** White where the photo shows this wall, and nothing before it. */
const maskOf = async (
  { width, height }: GreyImage,
  view: FaceView,
  reading: WallReading,
  taken: ReadonlySet<string>
): Promise<GreyImage> => {
  const wall = reading.walls.find(({ id }) => id === view.wall)!;
  // The cut-off corner of a house belongs to the front beside it.
  const own = reading.walls.filter(
    ({ id, building }) =>
      id === view.wall ||
      (building &&
        building === wall.building &&
        !taken.has(`${view.identifier} ${id}`))
  );
  const others = reading.walls.filter(
    ({ id, kind }) =>
      id !== view.wall && kind === 'front' && wall.kind === 'side'
  );
  const edge = GRID_WIDTH * NEGATIVE_EDGE;
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${GRID_WIDTH} ${GRID_HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%"/>${own.map(({ outline }) => polygon(outline, 'white', 1)).join('')}${others.map(({ outline }) => polygon(outline, 'black')).join('')}${reading.free.map(({ outline }) => polygon(outline, 'black', MARGIN)).join('')}<rect x="${edge / 2}" y="${edge / 2}" width="${GRID_WIDTH - edge}" height="${GRID_HEIGHT - edge}" fill="none" stroke="black" stroke-width="${edge}"/></svg>`
    )
  )
    .flatten()
    .greyscale()
    .raw()
    .toBuffer();
  return { data: new Uint8Array(mask), width, height };
};

/** How a view is moved to lie on another: stretched up and along, and shifted. */
export type Fit = { up: number; along: number; shift: number };
export const SAME: Fit = { up: 1, along: 1, shift: 0 };

/** At the rim of a mask the photo already mixes with what lies beyond. */
const RIM = 5;
const narrowed = async (seen: Uint8Array, width: number, height: number) => {
  const soft = await sharp(seen, { raw: { width, height, channels: 1 } })
    .blur(RIM)
    .greyscale()
    .raw()
    .toBuffer();
  return Uint8Array.from(soft, (value) => (value > 215 ? 255 : 0));
};

/** What a later photo shows under this is another time's shops. */
const LATER_GROUND_METERS = 4.5;
const HUNG = /sign|letter|marquee|awning|canopy|banner|poster|flag/i;

/** Outlines of the signs, marquees and awnings in a photo. */
export const hungOn = ({ attached }: WallReading) =>
  attached.filter(({ type }) => HUNG.test(type)).map(({ outline }) => outline);

/** Leaves out the ground floor of a face's picture, `top` metres high. */
export const dropGround = (usable: Uint8Array, width: number, top: number) => {
  const above = Math.round((top - LATER_GROUND_METERS) * PIXELS_PER_METER);
  usable.fill(0, Math.max(0, above) * width);
};

/** Flattens one view into a picture of the face, this high in metres. */
export const layerOf = async (
  view: FaceView,
  face: Pick<FaceRecord, 'width'>,
  /** Where the roof is, and the top of the picture, which may be higher. */
  roof: number,
  top: number,
  /** `photo wall` of every wall that some face has. */
  taken: ReadonlySet<string> = new Set(),
  fit: Fit = SAME,
  shows?: Shows,
  /** Outlines in the photo of the signs that stand before the wall. */
  standing: Point[][] = [],
  /** A later photo gives all it shows, to lie it on the others by. */
  isForFit = false
): Promise<Layer | null> => {
  const reading = await readWalls(view.identifier);
  if (!reading?.walls.some(({ id }) => id === view.wall)) return null;
  const photo = await readGreyPhoto(view.identifier);
  const stretch = stretchOf(view, face.width, roof) * fit.up;
  const corners = (
    [
      [0, top],
      [face.width, top],
      [face.width, 0],
      [0, 0],
    ] as Point[]
  ).map(([x, y]) =>
    projectToPhoto(view.pose, [(x - fit.shift) / fit.along, y / stretch])
  );
  const width = Math.round(face.width * PIXELS_PER_METER);
  const height = Math.round(top * PIXELS_PER_METER);
  const grey = warp(photo, corners, width, height).data;
  const seen = warp(
    await maskOf(photo, view, reading, taken),
    corners,
    width,
    height
  ).data;
  if (shows) {
    const good = await judged(shows, face.width, top, [width, height]);
    seen.forEach((_, i) => (seen[i] = good[i]! > 127 ? seen[i]! : 0));
  }
  const words = warp(
    await wordsOf(photo, reading),
    corners,
    width,
    height
  ).data;
  const usable = await narrowed(seen, width, height);
  // What a later photo shows below, or hung on the wall, was not there in 1940.
  const isTrimmed = !isForFit && isLater(view.identifier, reading);
  if (isTrimmed) dropGround(usable, width, top);
  const gone = isTrimmed ? [...standing, ...hungOn(reading)] : standing;
  const cut = await signMask(photo, gone);
  const sign =
    gone.length > 0
      ? warp(cut, corners, width, height).data.map((value, i) =>
          value > SIGN_GROW && usable[i] === 255 ? 1 : 0
        )
      : undefined;
  sign?.forEach((value, i) => value && (usable[i] = 0));
  return {
    grey,
    usable,
    sign,
    once: words.map((value) => (value > 127 ? 1 : 0)),
  };
};

/** White where a sign stands before the wall, in the photo. */
export const signMask = async (
  { width, height }: GreyImage,
  outlines: Point[][]
): Promise<GreyImage> => {
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${GRID_WIDTH} ${GRID_HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%"/>${outlines.map((outline) => polygon(outline, 'white')).join('')}</svg>`
    )
  )
    .flatten()
    .blur(SIGN_BLUR)
    .greyscale()
    .raw()
    .toBuffer();
  return { data: new Uint8Array(mask), width, height };
};

/** The cut reaches about 10 cm beyond the sign's own outline. */
const SIGN_BLUR = 6;
export const SIGN_GROW = 20;

/** White where the photo shows a sign that lies on a wall. */
const wordsOf = async (
  { width, height }: GreyImage,
  { attached }: WallReading
): Promise<GreyImage> => {
  const signs = attached.filter(({ type }) => /sign|letter/i.test(type));
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${GRID_WIDTH} ${GRID_HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%"/>${signs.map(({ outline }) => polygon(outline, 'white', MARGIN)).join('')}</svg>`
    )
  )
    .flatten()
    .greyscale()
    .raw()
    .toBuffer();
  return { data: new Uint8Array(mask), width, height };
};

const GAIN = { min: 0.6, max: 1.7 };
const SAMPLE = 23;
const FEATHER = 9;

/** The grey values of a layer, where this holds. */
const samples = (layer: Layer, holds: (index: number) => boolean) => {
  const values: number[] = [];
  for (let index = 0; index < layer.grey.length; index += SAMPLE)
    if (holds(index)) values.push(layer.grey[index]!);
  return values;
};

/** Light is evened out over about this much of the wall. */
const LIGHT = { perMeter: 3, reachMeters: 1.6, trust: 0.02 };

/** How much lighter one photo is than another, around each place. */
const localGain = async (
  own: Layer,
  other: Layer,
  both: (index: number) => boolean,
  gain: number,
  width: number,
  height: number
) => {
  const scale = PIXELS_PER_METER / LIGHT.perMeter;
  const [w, h] = [width, height].map((size) =>
    Math.max(2, Math.ceil(size / scale))
  ) as [number, number];
  const sums = [own, other].map(() => new Float32Array(w * h));
  for (let y = 0; y < height; y += 3)
    for (let x = 0; x < width; x += 3) {
      const index = y * width + x;
      if (!both(index)) continue;
      const cell = Math.floor(y / scale) * w + Math.floor(x / scale);
      sums[0]![cell]! += own.grey[index]!;
      sums[1]![cell]! += other.grey[index]!;
    }
  const reach = Math.ceil(LIGHT.reachMeters * LIGHT.perMeter * 2);
  const [a, b] = sums.map((sum) => spread(sum, w, h, reach));
  const most = Math.max(...b!, 1);
  const gains = a!.map((value, cell) => {
    // Far from anything both photos show, the gain of the whole wall holds.
    const trust = b![cell]! / most;
    const here = b![cell]! > 0 ? value / b![cell]! : gain;
    const share = Math.min(1, trust / LIGHT.trust);
    return Math.min(
      GAIN.max * 1.3,
      Math.max(GAIN.min / 1.3, here * share + gain * (1 - share))
    );
  });
  return (index: number) => {
    const [x, y] = [
      Math.min(w - 1.001, Math.max(0, (index % width) / scale - 0.5)),
      Math.min(h - 1.001, Math.max(0, Math.floor(index / width) / scale - 0.5)),
    ];
    const [u, v] = [Math.floor(x), Math.floor(y)];
    const at = (dx: number, dy: number) => gains[(v + dy) * w + u + dx]!;
    const upper = at(0, 0) * (1 - x + u) + at(1, 0) * (x - u);
    const lower = at(0, 1) * (1 - x + u) + at(1, 1) * (x - u);
    return upper * (1 - y + v) + lower * (y - v);
  };
};

/** A sum over the surroundings of each cell, the nearest counting most. */
const spread = (values: Float32Array, w: number, h: number, reach: number) => {
  const weights = Array.from({ length: reach * 2 + 1 }, (_, index) =>
    Math.exp(-(((index - reach) / (reach / 2)) ** 2) / 2)
  );
  const pass = (from: Float32Array, step: number, size: number, isX: boolean) =>
    from.map((_, cell) => {
      const at = isX ? cell % w : Math.floor(cell / w);
      let sum = 0;
      weights.forEach((weight, index) => {
        const off = index - reach;
        if (at + off >= 0 && at + off < size)
          sum += from[cell + off * step]! * weight;
      });
      return sum;
    });
  return pass(pass(values, 1, w, true), w, h, false);
};

/** Fills what one photo hides with what another shows. Works in place. */
export const fillFrom = async (
  own: Layer,
  other: Layer,
  width: number,
  height: number,
  /** Nothing below this row is taken from the other photo. */
  until = height
) => {
  const both = (index: number) =>
    own.usable[index] === 255 && other.usable[index] === 255;
  const [a, b] = [samples(own, both), samples(other, both)];
  const enough = a.length > 200;
  const [from, to] = enough
    ? [median(b), median(a)]
    : [
        median(samples(other, (index) => other.usable[index] === 255)),
        median(samples(own, (index) => own.usable[index] === 255)),
      ];
  const gain = Math.min(GAIN.max, Math.max(GAIN.min, to / Math.max(1, from)));
  const hole = own.usable.map((value, index) =>
    value !== 255 && other.usable[index] === 255 && index < until * width
      ? 255
      : 0
  );
  if (!hole.some((value) => value === 255)) return;
  const soft = await sharp(hole, { raw: { width, height, channels: 1 } })
    .blur(FEATHER / 2)
    .greyscale()
    .raw()
    .toBuffer();
  const local = await localGain(own, other, both, gain, width, height);
  hole.forEach((value, index) => {
    const taken = value === 255 ? 1 : soft[index]! / 255;
    if (taken === 0 || other.usable[index] !== 255) return;
    const filled = Math.min(255, other.grey[index]! * local(index));
    own.grey[index] = own.grey[index]! * (1 - taken) + filled * taken;
    if (value === 255) {
      own.usable[index] = 255;
      if (own.once) own.once[index] = other.once?.[index] ?? 0;
    }
  });
};

/**
 * A street front is not this much lower at one place than at another. Such an
 * outline comes from a wall seen at a slant, or from the next house. Bare walls
 * may follow a pitched roof.
 */
const LOWEST_ON_STREET = 0.8;
const DEVIATION = { meters: 0.4, over: 0.8, most: 5, least: 0.55 };
const SIMPLE = 0.12;
const SLANTED_END = 2;
/** Steps of the outline left out at each end, and evened out all along. */
const CORNER = 6;
const SMOOTH = 5;

/** The height at which one view shows the roof; null where the photo ends. */
export const roofIn = ({ shown, cut }: FaceView, width: number) => {
  if (cut.includes('top')) return null;
  const tops = topAlong(shown, width).filter((top) => top !== null);
  return tops.length > 0 ? median(tops) : null;
};

/** Leaves out points of a line that hardly bend it. */
const simplified = (line: Point[]): Point[] => {
  if (line.length < 3) return line;
  const [[ax, ay], [bx, by]] = [line[0]!, line.at(-1)!];
  const size = Math.hypot(bx - ax, by - ay) || 1;
  const off = line.map(
    ([x, y]) => Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / size
  );
  const most = Math.max(...off);
  if (most < SIMPLE) return [line[0]!, line.at(-1)!];
  const at = off.indexOf(most);
  return [
    ...simplified(line.slice(0, at + 1)),
    ...simplified(line.slice(at)).slice(1),
  ];
};

/** Brightness varies more than this over any masonry, and less over the sky. */
const MIN_TEXTURE = 9;

/** Whether what was marked above the roof line is only sky. */
const isSky = async (
  { identifier, pose }: FaceView,
  tops: number[],
  height: number,
  stretch: number
) => {
  const { data, width: across, height: down } = await readGreyPhoto(identifier);
  const values: number[] = [];
  tops.forEach((top, index) => {
    for (let y = height + 0.3; y < top - 0.3; y += STEP_METERS) {
      const [u, v] = projectToPhoto(pose, [
        (index + 0.5) * STEP_METERS,
        y / stretch,
      ]);
      const [x, row] = [
        Math.floor((u * across) / GRID_WIDTH),
        Math.floor((v * down) / GRID_HEIGHT),
      ];
      if (x >= 0 && x < across && row >= 0 && row < down)
        values.push(data[row * across + x]!);
    }
  });
  if (values.length < 20) return false;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const spreadOf = Math.sqrt(
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
  );
  return spreadOf < MIN_TEXTURE;
};

/**
 * The true top of a wall that is no plain rectangle: steps, gables, crowns.
 * From left to right in metres, or null if the roof is as good as level.
 */
export const crownOf = async (
  views: FaceView[],
  width: number,
  height: number,
  isStreet: boolean
): Promise<Point[] | null> => {
  const [best] = views
    .filter(
      ({ cut, share, pixels }) =>
        !cut.includes('top') && share > 0.75 && pixels > 25
    )
    .toSorted((a, b) => worthOf(b) - worthOf(a));
  if (!best) return null;
  const stretch = stretchOf(best, width, height);
  // A photo that puts the whole roof elsewhere cannot tell its outline.
  const middle = roofIn(best, width);
  if (!middle || Math.abs((middle * stretch) / height - 1) > 0.05) return null;
  const seen = topAlong(best.shown, width).map((top) =>
    top === null
      ? height
      : Math.min(
          height + DEVIATION.most,
          Math.max(height * DEVIATION.least, top * stretch)
        )
  );
  // The outermost points follow the corner and not the roof.
  const inner = seen.slice(CORNER, -CORNER);
  if (inner.length < SMOOTH * 2) return null;
  const tops = seen.map((_, index) => {
    const at = Math.min(inner.length - 1, Math.max(0, index - CORNER));
    return median(inner.slice(Math.max(0, at - SMOOTH), at + SMOOTH + 1));
  });
  // The end of an outline often slants over the corner of the house.
  for (const ends of [tops, null]) {
    const line = ends ?? tops.toReversed();
    const until = line.findIndex((top) => top > height - DEVIATION.meters);
    if (until > 0 && until * STEP_METERS < SLANTED_END)
      for (let index = 0; index < until; index += 1)
        tops[ends ? index : tops.length - 1 - index] = height;
  }
  if (await isSky(best, tops, height, stretch))
    tops.forEach((top, index) => (tops[index] = Math.min(top, height)));
  const off = tops.filter((top) => Math.abs(top - height) > DEVIATION.meters);
  if (off.length * STEP_METERS < DEVIATION.over) return null;
  if (isStreet && Math.min(...tops) < Math.max(...tops) * LOWEST_ON_STREET)
    return null;
  const line = tops.map((top, index): Point => [
    Math.min(width, (index + 0.5) * STEP_METERS),
    Math.abs(top - height) < 0.15 ? height : top,
  ]);
  line[0]![0] = 0;
  line.at(-1)![0] = width;
  return simplified(line);
};

/** Black where something stands before the houses, in the photo's pixels. */
export const freeMask = async (
  identifier: string
): Promise<GreyImage | null> => {
  const reading = await readWalls(identifier);
  if (!reading) return null;
  const { width, height } = await readGreyPhoto(identifier);
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${GRID_WIDTH} ${GRID_HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%" fill="white"/>${reading.free.map(({ outline }) => polygon(outline, 'black', MARGIN)).join('')}</svg>`
    )
  )
    .greyscale()
    .raw()
    .toBuffer();
  return { data: new Uint8Array(mask), width, height };
};

/**
 * Takes the cut-out signs out of the first photo of a wall: the hole shows
 * what another photo sees there, else the courses beside it. Where neither is
 * any good, the photo stays as it was. Works in place.
 */
export const patchSigns = async (
  own: Layer,
  others: Layer[],
  width: number,
  height: number
) => {
  const { sign } = own;
  if (!sign) return;
  const copy: Layer = { grey: own.grey.slice(), usable: own.usable.slice() };
  for (const other of others) await fillFrom(copy, other, width, height);
  const covered = copy.usable.map((value) => (value === 255 ? 1 : 0));
  const hole = sign.map((value, i) => (value && !covered[i] ? 1 : 0));
  fillCourses(copy.grey, covered, hole, width, height);
  sign.forEach((value, i) => {
    if (!value) return;
    if (covered[i]) own.grey[i] = copy.grey[i]!;
    own.usable[i] = 255;
  });
};
