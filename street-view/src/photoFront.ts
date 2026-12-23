import sharp from 'sharp';
import { closeHoles } from './closeHoles.ts';
import { clearIron } from './clearIron.ts';
import { wallGrey, type DrawnFront } from './drawFront.ts';
import {
  flattenFront,
  PIXELS_PER_METER,
  readGreyPhoto,
  warp,
  type GreyImage,
} from './flattenFront.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  type FrontPose,
} from './camera.ts';
import { settledPose, type MeasuredFront } from './measuredFront.ts';
import { mendFromSelf, mendOpenings } from './mendFront.ts';
import { cv } from './openCv.ts';
import type { FrontColors } from './palette.ts';
import { findRoofLine, raiseRoof, skyBeyond } from './roofLine.ts';
import type { Reading } from './schema.ts';
import type { Quad } from './frontPose.ts';
import { isCutOff, type MeasuredSecondFace } from './secondFace.ts';
import {
  hiddenByFence,
  hiddenByStoop,
  RAIL_METERS,
  type Stoop,
} from './stoop.ts';
import { fillFrom, patchSigns, type Layer } from './wallLayers.ts';
import { readStockWindows } from './stockWindows.ts';
import { addUnseenStoreys } from './unseenStoreys.ts';

/** The rough black edge of the negative, as a share of the photo. */
const NEGATIVE_EDGE = 0.025;
/** Widens the boxes around cars and people, which are a little loose. */
const OBSTACLE_MARGIN_METERS = 0.12;
const FEATHER_PIXELS = 7;
/** How far a front's brightness moves from its photo to its record. */
const TONE_MATCH = 0.8;
/** Keeps shadows from closing up when a sunlit wall is toned down. */
const MAX_BEND = 1.8;
/**
 * The darkest and the brightest that a front may be. A print of a negative
 * goes to pure black and white, which nothing in the scene does.
 */
const RANGE = { black: 18, white: 226 };
/** Sky above a front that is not level: this bright, at most this far down. */
const SKY = { brightness: 190, depthMeters: 2 };
/** Takes this much of the front above its top windows for its roof. */
const ROOF = { clearOfWindow: 0.1, unmeasured: 1.8 };
/** How much of the way deep shade is lifted to the wall's brightness. */
const SHADE = { share: 0.55, max: 1.9 };
/** Brings out what the photo has of letters and goods in a shop window. */
const SHARPEN = { reach: 1.4, strength: 0.7 };
/** How far around a drawn part the photo sets its brightness. */
const TONE_REACH_METERS = 1.2;
const TONE_SCALE = 8;
const FAR_WEIGHT = 0.05;
const GAIN = { min: 0.45, max: 1.8 };

/**
 * How many pixels the photo has for each metre along a wall, where it has the
 * fewest: at the far end, if the photo looks along the street.
 */
export const pixelsPerMeter = async (
  identifier: string,
  /** The camera, in metres true to the wall's size. */
  pose: FrontPose,
  width: number
) => {
  const photo = await readGreyPhoto(identifier);
  const middle = pose.height / 2;
  const at = (from: number) => {
    const [a, b] = [from, from + 1].map((x) =>
      projectToPhoto(pose, [x, middle])
    );
    return (
      (Math.hypot(b![0] - a![0], b![1] - a![1]) * photo.width) / GRID_WIDTH
    );
  };
  return Math.min(at(0), at(Math.max(0, width - 1)));
};

/**
 * The same for a face known only by its four corners. A side edge that looks
 * half as long stands twice as far away.
 */
const pixelsPerMeterInQuad = (
  photo: GreyImage,
  [topLeft, topRight, bottomRight, bottomLeft]: Quad,
  width: number
) => {
  const scale = photo.width / GRID_WIDTH;
  const length = (a: number[], b: number[]) =>
    Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
  const far = [
    1 / Math.max(1, length(topLeft, bottomLeft)),
    1 / Math.max(1, length(topRight, bottomRight)),
  ] as const;
  const ends = [
    [topLeft, bottomLeft],
    [topRight, bottomRight],
  ].map(([top, bottom]) =>
    [0, 1].map((axis) => (top![axis]! + bottom![axis]!) / 2)
  );
  const at = (share: number) => {
    const [a, b] = [(1 - share) * far[0], share * far[1]];
    return [0, 1].map(
      (axis) => (a * ends[0]![axis]! + b * ends[1]![axis]!) / (a + b)
    );
  };
  const step = Math.min(1, 1 / width);
  return Math.min(length(at(0), at(step)), length(at(1 - step), at(1))) * scale;
};

/**
 * Where the photo shows a whole street front, its four marked corners are
 * surer than a camera worked out from the other front.
 */
const markedCorners = (face: MeasuredSecondFace) =>
  face.street && !isCutOff(face) ? face.corners : null;

/** How many pixels a second face has for a metre, where it has the fewest. */
export const facePixelsPerMeter = async (
  identifier: string,
  face: MeasuredSecondFace,
  width: number
) => {
  const marked = markedCorners(face);
  return marked
    ? pixelsPerMeterInQuad(await readGreyPhoto(identifier), marked, width)
    : pixelsPerMeter(identifier, face.pose, width);
};

const inPixels = ([a, b, c, d]: Box, width: number, height: number) => [
  Math.max(0, Math.floor(a * PIXELS_PER_METER)),
  Math.max(0, Math.floor(b * PIXELS_PER_METER)),
  Math.min(width, Math.ceil(c * PIXELS_PER_METER)),
  Math.min(height, Math.ceil(d * PIXELS_PER_METER)),
];

const fillBox = (
  target: Uint8Array,
  width: number,
  height: number,
  box: Box,
  value: number
) => {
  const [left, top, right, bottom] = inPixels(box, width, height);
  for (let y = top!; y < bottom!; y += 1) {
    if (right! > left!)
      target.fill(value, y * width + left!, y * width + right!);
  }
};

/** White where the photo shows the face itself, in the photo's own pixels. */
const faceMask = async (
  photo: GreyImage,
  { corners, obstacles, street }: MeasuredSecondFace
): Promise<GreyImage> => {
  const { width, height } = photo;
  const x = (value: number) => (value / GRID_WIDTH) * width;
  const y = (value: number) => (value / GRID_HEIGHT) * height;
  // Another street front shows up to its map width; a side wall only as far
  // as the reader could follow it.
  const face = street
    ? `<rect width="${width}" height="${height}" fill="white"/>`
    : `<polygon points="${corners.map(([a, b]) => `${x(a)},${y(b)}`).join(' ')}" fill="white"/>`;
  const hidden = obstacles.map(
    ([a, b, c, d]) =>
      `<rect x="${x(a)}" y="${y(b)}" width="${x(c - a)}" height="${y(d - b)}"/>`
  );
  const edge = withoutEdge(photo);
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${face}${hidden.join('')}</svg>`
    )
  )
    .flatten()
    .greyscale()
    .raw()
    .toBuffer();
  return {
    data: edge.data.map((value, index) => Math.min(value, mask[index]!)),
    width,
    height,
  };
};

const withoutEdge = ({ width, height }: GreyImage): GreyImage => {
  const data = new Uint8Array(width * height);
  const edge = Math.round(width * NEGATIVE_EDGE);
  for (let y = edge; y < height - edge; y += 1) {
    data.fill(255, y * width + edge, (y + 1) * width - edge);
  }
  return { data, width, height };
};

/** The front as its photo shows it, without what stands before it. */
export const readLayer = async (
  { identifier, pose, wall, layout, roof }: MeasuredFront,
  width: number,
  height: number
): Promise<Layer> => {
  const photo = await readGreyPhoto(identifier);
  const { data: grey } = flattenFront(photo, pose, wall, width, height);
  const { data: usable } = flattenFront(
    withoutEdge(photo),
    pose,
    wall,
    width,
    height
  );
  if (roof) {
    raiseRoof({ data: grey, width, height }, roof);
    raiseRoof({ data: usable, width, height }, roof);
  }
  for (const { box } of layout.obstacles) {
    const [a, b, c, d] = box;
    const margin = OBSTACLE_MARGIN_METERS;
    fillBox(
      usable,
      width,
      height,
      [a - margin, b - margin, c + margin, d + margin],
      0
    );
  }
  return { grey, usable };
};

/**
 * Moves the front's top down to the roof line that its photo shows, where
 * sky, a sign frame or a stair on the roof stands above it.
 */
export const withRoofLine = async (
  measured: MeasuredFront,
  /** How far down the roof line lies, if it was corrected by hand. */
  known?: number
): Promise<MeasuredFront> => {
  const { identifier, pose, wall, layout, width, height } = measured;
  const top = Math.min(
    ...layout.rows.map(([from]) => from),
    ...layout.groundFloor.map(({ box }) => box[1]),
    height / 2
  );
  const until = top - ROOF.clearOfWindow;
  const roof = known
    ? { left: known, right: known, until }
    : findRoofLine(
        flattenFront(
          await readGreyPhoto(identifier),
          pose,
          wall,
          Math.round(width * PIXELS_PER_METER),
          Math.round(height * PIXELS_PER_METER)
        ),
        until
      );
  if (!roof) return measured;
  const drop = (roof.left + roof.right) / 2;
  const raised = (y: number) =>
    y < roof.until
      ? Math.max(0, ((y - drop) * roof.until) / (roof.until - drop))
      : y;
  const { cornice } = layout;
  const lowest = cornice ? raised(cornice[1]) : 0;
  return {
    ...measured,
    roof,
    layout: {
      ...layout,
      // A cornice that was only marked around the sky is none.
      cornice: cornice && lowest > MIN_CORNICE_METERS ? [0, lowest] : null,
    },
  };
};
const MIN_CORNICE_METERS = 0.25;

/** What stands before a wall and is built in 3D instead. */
export type Projections = {
  /** The front's own stoop and its neighbours', in the front's metres. */
  stoops: Stoop[];
  /** Whether an iron fence runs along the front. */
  hasArea: boolean;
  /** Railings that the photo shows near a house, in grid units. */
  railings: Box[];
};

/** Steps and fences stand before this much of a house. */
const STREET_LEVEL_METERS = 4;
/** Railings are only sought this low on the wall, or beside a stoop. */
const RAILING_BAND_METERS = 1.6;

/** Marks the wall behind stoops, fences and fire escapes as unseen. */
const hideProjections = async (
  { usable }: Layer,
  measured: MeasuredFront,
  { stoops, hasArea, railings }: Projections,
  width: number,
  height: number
) => {
  const pose = settledPose(measured);
  const polygons = [
    ...stoops.flatMap((stoop) => hiddenByStoop(stoop, pose)),
    ...(hasArea ? [hiddenByFence(measured.width, pose)] : []),
  ].map(
    (points) =>
      `<polygon points="${points.map(([x, y]) => `${x * PIXELS_PER_METER},${height - y * PIXELS_PER_METER}`).join(' ')}" fill="white"/>`
  );
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${polygons.join('')}</svg>`
    )
  )
    .flatten()
    .greyscale()
    .raw()
    .toBuffer();
  mask.forEach((value, index) => {
    if (value > 0) usable[index] = 0;
  });
  // A photo's own railings would stand behind the ones built in 3D.
  const band = Math.max(
    RAILING_BAND_METERS,
    ...stoops
      .filter(({ left, right }) => right > 0 && left < measured.width)
      .map(({ rise }) => rise + RAIL_METERS)
  );
  const top = Math.max(0, height - Math.round(band * PIXELS_PER_METER));
  for (let y = top; railings.length > 0 && y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [across, down] = projectToPhoto(pose, [
        x / PIXELS_PER_METER,
        (height - y) / PIXELS_PER_METER,
      ]);
      if (
        railings.some(
          ([a, b, c, d]) => across > a && across < c && down > b && down < d
        )
      )
        usable[y * width + x] = 0;
    }
  }
};

const hideSky = ({ grey, usable }: Layer, width: number) => {
  const depth = SKY.depthMeters * PIXELS_PER_METER;
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < depth; y += 1) {
      const index = y * width + x;
      if (usable[index] === 255 && grey[index]! < SKY.brightness) break;
      usable[index] = 0;
    }
  }
};

const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? null;

/**
 * A photo through haze, or a thin print, has neither black nor white. Its
 * brightness is spread until it covers this much, by at most this factor.
 */
const SPREAD = { range: 170, max: 1.8, black: 0.03, white: 0.97, floor: 20 };

/** Gives a flat photo the depth of the others. */
const clearHaze = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const at = (share: number) =>
    sorted[Math.floor((sorted.length - 1) * share)] ?? 0;
  const [black, white] = [at(SPREAD.black), at(SPREAD.white)];
  const factor = Math.min(
    SPREAD.max,
    Math.max(1, SPREAD.range / Math.max(1, white - black))
  );
  // Haze adds light and takes none away, so the black end moves down.
  const start = Math.min(black, SPREAD.floor);
  return Uint8ClampedArray.from({ length: 256 }, (_, value) =>
    factor === 1 ? value : start + (value - black) * factor
  );
};

/**
 * Bends brightness so that the wall gets nearer to its likely one; black and
 * white stay.
 */
const toneCurve = (
  /** Samples of the whole front. */
  seen: number[],
  /** The usual brightness of its wall. */
  wall: number,
  wanted: number
) => {
  const clear = clearHaze(seen);
  const from = Math.min(250, Math.max(5, clear[wall]!));
  const to = from + (wanted - from) * TONE_MATCH;
  const power = Math.min(
    MAX_BEND,
    Math.max(1 / MAX_BEND, Math.log(to / 255) / Math.log(from / 255))
  );
  const { black, white } = RANGE;
  return Uint8Array.from({ length: 256 }, (_, value) =>
    Math.round(black + (white - black) * (clear[value]! / 255) ** power)
  );
};

/** How much darker or lighter a building's second wall may be. */
const BESIDE = { min: 0.85, max: 1.2 };

const SAMPLE_STEP = 37;

const sampleWhere = (
  size: number,
  keep: (index: number) => boolean,
  value: (index: number) => number
) => {
  const values: number[] = [];
  for (let index = 0; index < size; index += SAMPLE_STEP) {
    if (keep(index)) values.push(value(index));
  }
  return values;
};

const wallMask = (layout: FrontLayout, width: number, height: number) => {
  const mask = new Uint8Array(width * height).fill(1);
  const boxes = [
    ...layout.rows.flatMap(([top, bottom]) =>
      layout.columns.map(([left, right]): Box => [left, top, right, bottom])
    ),
    ...layout.groundFloor.map(({ box }) => box),
    ...layout.signs.map(({ box }) => box),
    ...(layout.fireEscape ? [layout.fireEscape.box] : []),
    ...(layout.stoop ? [layout.stoop.box] : []),
    ...(layout.cornice
      ? [[0, 0, layout.wall[2], layout.cornice[1]] satisfies Box]
      : []),
  ];
  boxes.forEach((box) => fillBox(mask, width, height, box, 0));
  return mask;
};

/** Glare in a shop window belongs to the hour of the photo, not to the shop. */
const GLARE = { from: 115, keep: 0.4 };

const dimShopWindows = (
  grey: Uint8Array,
  { groundFloor }: FrontLayout,
  width: number,
  height: number
) => {
  for (const { kind, box } of groundFloor) {
    if (kind !== 'show-window') continue;
    const [left, top, right, bottom] = inPixels(box, width, height);
    for (let y = top!; y < bottom!; y += 1) {
      for (let at = y * width + left!; at < y * width + right!; at += 1) {
        const over = grey[at]! - GLARE.from;
        if (over > 0) grey[at] = GLARE.from + over * GLARE.keep;
      }
    }
  }
};

/**
 * Lifts what lies in deep shade in the photo, as shops under an awning do.
 * Someone who stands before them sees into the shade; a print does not.
 */
const liftShade = (
  grey: Uint8Array,
  covered: Uint8Array,
  /** The brightness of the front's wall. */
  wall: number,
  width: number,
  height: number
) => {
  const shown = Float32Array.from(grey, (value, index) =>
    covered[index] === 1 ? value : wall
  );
  blurred(shown, width, height).forEach((near, index) => {
    const lift = Math.min(
      SHADE.max,
      Math.max(1, (wall / Math.max(1, near)) ** SHADE.share)
    );
    // The brightest parts, such as lettering, stay as they are.
    const value = grey[index]!;
    grey[index] = value + value * (lift - 1) * (1 - value / 255);
  });
};

/** Sharpens the shop, the doors and the signs, but not the grain of walls. */
const sharpenShop = async (
  grey: Uint8Array,
  { groundFloor, signs }: FrontLayout,
  width: number,
  height: number
) => {
  const soft = await sharp(grey, { raw: { width, height, channels: 1 } })
    .blur(SHARPEN.reach)
    .greyscale()
    .raw()
    .toBuffer();
  const boxes = [...groundFloor, ...signs].map(({ box }) => box);
  const wanted = new Uint8Array(width * height);
  boxes.forEach((box) => fillBox(wanted, width, height, box, 1));
  wanted.forEach((value, index) => {
    if (value === 0) return;
    const from = grey[index]!;
    grey[index] = Math.max(
      0,
      Math.min(255, from + (from - soft[index]!) * SHARPEN.strength)
    );
  });
};

export type PhotoFront = {
  grey: Uint8Array;
  regions: Uint8Array;
  /** The usual brightness of its wall in the photo. */
  wall: number;
  /** What was done to the photo's brightness. */
  curve: Uint8Array;
  /** What was done to take a flat fire escape off the wall. */
  cleared?: ReturnType<typeof clearIron>;
  /** Shares of the front, from 0 to 1. */
  own: number;
  drawn: number;
};

/**
 * Lays the usable parts of the photo over the drawn front. What is hidden is
 * mended from other parts of the front, or stays drawn.
 */
export const photoFront = async (
  measured: MeasuredFront,
  drawn: DrawnFront,
  photoRegions: Uint8Array,
  building: Reading['building'],
  projections: Projections,
  key: string,
  /** Things before the wall, from the reading of the photo. */
  free: Uint8Array | null,
  /** The same front in other photos, for what this one hides. */
  others: Layer[],
  /** 1 where a hanging sign stands before the wall in this photo. */
  sign?: Uint8Array
): Promise<PhotoFront> => {
  const { width, height } = drawn;
  const size = width * height;
  const own = await readLayer(measured, width, height);
  free?.forEach((value, index) => {
    if (value === 0) own.usable[index] = 0;
  });
  hideSky(own, width);
  await hideProjections(own, measured, projections, width, height);
  // Below, another photo shows the same steps and fences at another place.
  const until =
    projections.hasArea || projections.stoops.length > 0
      ? Math.max(0, height - Math.round(STREET_LEVEL_METERS * PIXELS_PER_METER))
      : height;
  if (sign) {
    own.sign = sign.map((value, i) => (value && own.usable[i] === 255 ? 1 : 0));
    own.sign.forEach((value, i) => value && (own.usable[i] = 0));
    await patchSigns(own, others, width, height);
  }
  for (const other of others) await fillFrom(own, other, width, height, until);
  const wall = wallMask(measured.layout, width, height);
  const wallMedian =
    median(
      sampleWhere(
        size,
        (index) => wall[index] === 1 && own.usable[index] === 255,
        (index) => own.grey[index]!
      )
    ) ?? wallGrey(building);
  const curve = toneCurve(
    sampleWhere(
      size,
      (index) => own.usable[index] === 255,
      (index) => own.grey[index]!
    ),
    wallMedian,
    wallGrey(building)
  );
  const grey = own.grey.map((value) => curve[value]!);
  await sharpenShop(grey, measured.layout, width, height);
  const covered = own.usable.map((value) => (value === 255 ? 1 : 0));
  dimShopWindows(grey, measured.layout, width, height);
  liftShade(grey, covered, curve[wallMedian]!, width, height);
  const ownPixels = covered.reduce((sum, value) => sum + value, 0);

  const cleared = clearIron(
    grey,
    covered,
    measured.layout,
    await readStockWindows(),
    key,
    width,
    height
  );
  mendOpenings(grey, covered, measured.layout, width, height);
  mendFromSelf(grey, covered, measured.layout, width, height);
  const shown = covered.reduce((sum, value) => sum + value, 0) / size;
  closeHoles(grey, covered, width, height, { onlyStreet: true });
  return {
    ...(await overlay(grey, covered, photoRegions, drawn)),
    wall: wallMedian,
    curve,
    cleared,
    own: ownPixels / size,
    drawn: 1 - shown,
  };
};

/** Cuts a share off one end and stretches the rest over the whole width. */
const withoutEnd = async (
  { data, width, height }: GreyImage,
  share: number,
  end: 'left' | 'right'
): Promise<GreyImage> => {
  const cut = Math.round(width * share);
  if (cut === 0) return { data, width, height };
  const kept = await sharp(data, { raw: { width, height, channels: 1 } })
    .extract({
      left: end === 'left' ? cut : 0,
      top: 0,
      width: width - cut,
      height,
    })
    .resize({ width, height, fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer();
  return { data: new Uint8Array(kept), width, height };
};

/** The same for a face beside the front, seen in the front's own photo. */
export const photoFace = async (
  identifier: string,
  face: MeasuredSecondFace,
  drawn: DrawnFront,
  photoRegions: Uint8Array,
  building: Reading['building'],
  /** Four grid points to use as they are, where the camera is not known. */
  quad?: Quad,
  /** The usual brightness of the building's other wall in this photo. */
  otherWall?: number
): Promise<PhotoFront> => {
  const { width, height } = drawn;
  const photo = await readGreyPhoto(identifier);
  const box: Box = [0, 0, width / PIXELS_PER_METER, height / PIXELS_PER_METER];
  const marked = quad ?? markedCorners(face);
  const flattenWhole = (image: GreyImage) =>
    marked
      ? warp(image, marked, width, height)
      : flattenFront(image, face.pose, box, width, height);
  // The street's far corner is often marked on the next house.
  const whole = flattenWhole(photo);
  const beyond = face.street && !quad ? skyBeyond(whole, face.end) : 0;
  const cropped = await withoutEnd(whole, beyond, face.end);
  const roof = quad ? null : findRoofLine(cropped, ROOF.unmeasured);
  const flatten = async (image: GreyImage) => {
    const flat = await withoutEnd(flattenWhole(image), beyond, face.end);
    if (roof) raiseRoof(flat, roof);
    return flat.data;
  };
  const own: Layer = {
    grey: await flatten(photo),
    usable: (await flatten(await faceMask(photo, face))).map((value) =>
      value === 255 ? 255 : 0
    ),
  };
  hideSky(own, width);
  return finishFace(own, drawn, photoRegions, building, otherWall);
};

/** Tones a flattened face and fills what no photo of it shows. */
export const finishFace = async (
  own: Layer,
  drawn: DrawnFront,
  photoRegions: Uint8Array,
  building: Reading['building'],
  otherWall?: number,
  /** Where the windows of storeys go that no photo shows. */
  rows?: Pick<FrontLayout, 'rows' | 'columns'>
): Promise<PhotoFront> => {
  const { width, height } = drawn;
  const seen = sampleWhere(
    width * height,
    (index) => own.usable[index] === 255,
    (index) => own.grey[index]!
  );
  const typical = median(seen) ?? wallGrey(building);
  // One paint on both walls: the one in shade stays the darker one.
  const beside = otherWall
    ? Math.min(
        BESIDE.max,
        Math.max(BESIDE.min, Math.sqrt(typical / Math.max(1, otherWall)))
      )
    : 1;
  const curve = toneCurve(seen, typical, wallGrey(building) * beside);
  const covered = own.usable.map((value) => (value === 255 ? 1 : 0));
  const share =
    covered.reduce((sum, value) => sum + value, 0) / (width * height);
  const grey = own.grey.map((value) => curve[value]!);
  if (rows) {
    addUnseenStoreys(
      grey,
      covered,
      rows,
      curve[typical]!,
      await readStockWindows(),
      width,
      height
    );
  }
  closeHoles(grey, covered, width, height);
  return {
    ...(await overlay(
      grey,
      covered,
      photoRegions,
      drawn,
      // All of its filling is plain wall.
      curve[typical]!
    )),
    wall: typical,
    curve,
    own: share,
    drawn: 1 - share,
  };
};

const blurred = (values: Float32Array, width: number, height: number) => {
  const from = cv.matFromArray(height, width, cv.CV_32FC1, values);
  const small = new cv.Mat();
  try {
    cv.resize(
      from,
      small,
      new cv.Size(
        Math.ceil(width / TONE_SCALE),
        Math.ceil(height / TONE_SCALE)
      ),
      0,
      0,
      cv.INTER_AREA
    );
    cv.GaussianBlur(
      small,
      small,
      new cv.Size(0, 0),
      (TONE_REACH_METERS * PIXELS_PER_METER) / TONE_SCALE
    );
    cv.resize(small, from, new cv.Size(width, height), 0, 0, cv.INTER_LINEAR);
    return new Float32Array(from.data32F);
  } finally {
    from.delete();
    small.delete();
  }
};

/** Signs and windows are further than this from the wall's brightness. */
const LIKE_WALL = 45;

/** Gives the drawn parts the brightness that the photo has around them. */
const matchDrawing = (
  grey: Uint8Array,
  covered: Uint8Array,
  { grey: drawn, width, height }: DrawnFront,
  /** Only photo this near to the brightness of the wall is looked at. */
  wall?: number
) => {
  const counts = (index: number) =>
    covered[index] === 1 &&
    (wall === undefined || Math.abs(grey[index]! - wall) < LIKE_WALL);
  const shown = (values: Uint8Array) =>
    Float32Array.from(values, (value, index) => (counts(index) ? value : 0));
  const photo = shown(grey);
  const drawing = shown(drawn);
  const mean = (values: Float32Array) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const [photoMean, drawnMean] = [mean(photo), mean(drawing)];
  if (drawnMean === 0) return drawn;
  const [near, nearDrawn] = [photo, drawing].map((values) =>
    blurred(values, width, height)
  );
  return new Uint8Array(
    Uint8ClampedArray.from(drawn, (value, index) => {
      const gain =
        (near![index]! + photoMean * FAR_WEIGHT) /
        (nearDrawn![index]! + drawnMean * FAR_WEIGHT);
      return value * Math.min(GAIN.max, Math.max(GAIN.min, gain));
    })
  );
};

/** Lays the covered parts of a photo over the drawing, with soft edges. */
const overlay = async (
  grey: Uint8Array,
  covered: Uint8Array,
  photoRegions: Uint8Array,
  drawn: DrawnFront,
  wall?: number
) => {
  const { width, height } = drawn;
  const alpha = await sharp(
    covered.map((value) => value * 255),
    { raw: { width, height, channels: 1 } }
  )
    .erode(FEATHER_PIXELS)
    .blur(FEATHER_PIXELS / 2)
    .greyscale()
    .raw()
    .toBuffer();
  const mix = (photo: number, kit: number, index: number) =>
    kit + ((photo - kit) * alpha[index]!) / 255;
  const backing = matchDrawing(grey, covered, drawn, wall);
  return {
    grey: grey.map((value, index) => mix(value, backing[index]!, index)),
    regions: photoRegions.map((value, index) =>
      mix(value, drawn.regions[index]!, Math.floor(index / 3))
    ),
  };
};

/** Measured boxes are a little off, so their colour may not end sharply. */
const OFF_BY_A_LITTLE = 0.6;

/** The colours for a photo: only areas large enough to be sure of. */
export const drawPhotoRegions = async (
  layout: FrontLayout,
  building: Reading['building'],
  colors: FrontColors,
  width: number,
  height: number
) => {
  const rect = (color: string, [a, b, c, d]: Box, opacity = 1) =>
    `<rect x="${a * PIXELS_PER_METER}" y="${b * PIXELS_PER_METER}" width="${(c - a) * PIXELS_PER_METER}" height="${(d - b) * PIXELS_PER_METER}" fill="${color}" opacity="${opacity}"/>`;
  const [, , right, bottom] = layout.wall;
  const shapes = [rect(colors.wall, layout.wall)];
  if (layout.cornice) {
    shapes.push(rect(colors.trim, [0, 0, right, layout.cornice[1]]));
  }
  const shops = layout.groundFloor.filter(({ kind }) => kind === 'show-window');
  if (building.groundFloor.value === 'storefront' && shops.length > 0) {
    const top = Math.min(...shops.map(({ box }) => box[1])) - 0.2;
    shapes.push(rect(colors.storefront, [0, top, right, bottom]));
  }
  const windows = layout.rows.flatMap(([top, low]) =>
    layout.columns.map(([a, b]): Box => [a, top, b, low])
  );
  shapes.push(
    ...windows.map((box) => rect(colors.glass, box, OFF_BY_A_LITTLE))
  );
  for (const { kind, box } of layout.groundFloor) {
    if (kind === 'wall-panel') continue;
    const color = kind.endsWith('door') ? colors.door : colors.glass;
    shapes.push(rect(color, box, OFF_BY_A_LITTLE));
  }
  shapes.push(...layout.signs.map(({ box }) => rect(colors.sign, box)));
  if (layout.stoop) shapes.push(rect(colors.stone, layout.stoop.box));
  const image = sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes.join('')}</svg>`
    )
  );
  return new Uint8Array(
    await image.flatten().removeAlpha().blur(2).raw().toBuffer()
  );
};
