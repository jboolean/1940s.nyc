import { cp } from 'node:fs/promises';
import sharp from 'sharp';
import type { Building } from './buildings.ts';
import { flattenFront, readGreyPhoto } from './flattenFront.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import type { MeasuredFront } from './measuredFront.ts';
import { frontImageFile } from './paths.ts';
import { distanceBetween } from './plan.ts';
import { isSameTone, type HouseInRow } from './rowTone.ts';
import type { SceneBuilding, SceneFront } from './scene.ts';

/** Twins share their walls, their height and, within reason, their width. */
const JOINED_METERS = 1.5;
const SAME_HEIGHT_METERS = 1.2;
const SAME_WIDTH = 1.2;
/** The street level is mostly hidden, so only the floors above are compared. */
const BAND = { top: 0.06, bottom: 0.72 };
/** Coarse, because one of the two photos is. */
const COARSE = { width: 64, height: 128, blur: 1.2 };
/** Marked edges are off by a few tenths of a metre. */
const NUDGE = { across: 5, down: 5 };
/** Of 32 pairs of neighbours, houses of one design reach 0.42 to 0.87. */
export const MIN_LIKENESS = 0.4;

const coarseFront = async (
  { identifier, pose, wall }: MeasuredFront,
  isMirrored: boolean
) => {
  const [left, top, right, bottom] = wall;
  const flat = flattenFront(
    await readGreyPhoto(identifier),
    pose,
    [
      left,
      top + (bottom - top) * BAND.top,
      right,
      top + (bottom - top) * BAND.bottom,
    ],
    COARSE.width * 4,
    COARSE.height * 4
  );
  const image = sharp(flat.data, {
    raw: { width: flat.width, height: flat.height, channels: 1 },
  })
    .resize({ width: COARSE.width, height: COARSE.height, fit: 'fill' })
    .blur(COARSE.blur)
    .flop(isMirrored);
  return image.greyscale().raw().toBuffer();
};

/** Correlation of two pictures, one of them moved by some pixels. */
const correlation = (a: Uint8Array, b: Uint8Array, dx: number, dy: number) => {
  const pairs: [number, number][] = [];
  for (let y = Math.max(0, dy); y < COARSE.height + Math.min(0, dy); y += 1) {
    for (let x = Math.max(0, dx); x < COARSE.width + Math.min(0, dx); x += 1) {
      pairs.push([
        a[y * COARSE.width + x]!,
        b[(y - dy) * COARSE.width + x - dx]!,
      ]);
    }
  }
  const [meanA, meanB] = [0, 1].map(
    (at) => pairs.reduce((sum, pair) => sum + pair[at]!, 0) / pairs.length
  );
  let [ab, aa, bb] = [0, 0, 0];
  for (const [first, second] of pairs) {
    const [da, db] = [first - meanA!, second - meanB!];
    ab += da * db;
    aa += da * da;
    bb += db * db;
  }
  return ab / Math.sqrt(aa * bb || 1);
};

/** How alike two fronts are, from -1 to 1, as they are or mirrored. */
export const likeness = async (own: MeasuredFront, other: MeasuredFront) => {
  const picture = await coarseFront(own, false);
  let best = { isMirrored: false, value: -1 };
  for (const isMirrored of [false, true]) {
    const twin = await coarseFront(other, isMirrored);
    for (let dx = -NUDGE.across; dx <= NUDGE.across; dx += 1) {
      for (let dy = -NUDGE.down; dy <= NUDGE.down; dy += 1) {
        const value = correlation(picture, twin, dx, dy);
        if (value > best.value) best = { isMirrored, value };
      }
    }
  }
  return best;
};

/** Whether two houses stand side by side and are of one height. */
export const isBeside = (house: HouseInRow, other: HouseInRow) =>
  house !== other &&
  house.front.street === other.front.street &&
  Math.min(
    distanceBetween(house.front.right, other.front.left),
    distanceBetween(house.front.left, other.front.right)
  ) < JOINED_METERS &&
  Math.abs(house.measured.height - other.measured.height) < SAME_HEIGHT_METERS;

const isSameWidth = (a: number, b: number) =>
  Math.max(a, b) / Math.min(a, b) < SAME_WIDTH;

const isHouse = ({ record }: Building) =>
  record.reading.building.groundFloor.value === 'residential' &&
  record.reading.building.signs.length === 0;

/** A layout stretched over another front, mirrored if need be. */
const fitLayout = (
  layout: FrontLayout,
  width: number,
  height: number,
  isMirrored: boolean
): FrontLayout => {
  const [, , fromWidth, fromHeight] = layout.wall;
  const y = (value: number) => (value * height) / fromHeight;
  const span = (a: number, b: number): [number, number] => {
    const [from, to] = [a, b].map((value) => (value * width) / fromWidth);
    return isMirrored ? [width - to!, width - from!] : [from!, to!];
  };
  const box = ([a, b, c, d]: Box): Box => {
    const [left, right] = span(a, c);
    return [left, y(b), right, y(d)];
  };
  return {
    wall: [0, 0, width, height],
    columns: layout.columns
      .map(([a, b]) => span(a, b))
      .toSorted((a, b) => a[0] - b[0]),
    rows: layout.rows.map(([a, b]) => [y(a), y(b)]),
    cornice: layout.cornice && [y(layout.cornice[0]), y(layout.cornice[1])],
    groundFloor: layout.groundFloor.map((part) => ({
      ...part,
      box: box(part.box),
    })),
    signs: [],
    fireEscape: layout.fireEscape && {
      box: box(layout.fireEscape.box),
      platforms: layout.fireEscape.platforms.map(y),
    },
    stoop: layout.stoop && { box: box(layout.stoop.box) },
    obstacles: [],
  };
};

const mainOf = (
  { fronts }: SceneBuilding,
  { front }: HouseInRow
): SceneFront | undefined =>
  fronts.find(({ street }) => street === front.street);

const wearTwin = async (
  front: SceneFront,
  twin: SceneFront,
  isMirrored: boolean
) => {
  const from = frontImageFile(twin.id, 'photo');
  const to = frontImageFile(front.id, 'photo');
  if (isMirrored) await sharp(from).flop().jpeg({ quality: 88 }).toFile(to);
  else await cp(from, to);
  const [, , width, height] = front.layout.wall;
  const layout = fitLayout(twin.photo!.layout, width, height, isMirrored);
  front.layout = layout;
  front.photo = { layout, stoop: null, own: 0, drawn: twin.photo!.drawn };
};

type Pair = { house: HouseInRow; scene: SceneBuilding };

/**
 * A house that is drawn, because its own photo is too coarse, still shows in
 * that photo what it is like. If a neighbour with a good photo is of the same
 * design, the house wears the neighbour's photo. If only the tone of the wall
 * is the same, it takes the colours, the lintels and the cornice.
 */
export const dressLikeTwins = async (pairs: Pair[]) => {
  const settled = new Set(
    pairs.filter(({ house, scene }) => mainOf(scene, house)?.photo)
  );
  for (let isChanged = true; isChanged;) {
    isChanged = false;
    for (const pair of pairs) {
      if (settled.has(pair)) continue;
      const { house, scene } = pair;
      const front = mainOf(scene, house);
      if (!front) continue;
      let best: { twin: Pair; isMirrored: boolean; value: number } | null =
        null;
      let sameTone: Pair | null = null;
      for (const twin of settled) {
        if (!isBeside(house, twin.house)) continue;
        const first =
          house.front.right === twin.house.front.left ||
          distanceBetween(house.front.right, twin.house.front.left) <
            JOINED_METERS
            ? ([house, twin.house] as const)
            : ([twin.house, house] as const);
        const hasTone = await isSameTone(...first);
        if (hasTone) sameTone = twin;
        const other = mainOf(twin.scene, twin.house);
        if (
          !other?.photo ||
          other.photo.own === 0 ||
          !isHouse(house.building) ||
          !isHouse(twin.house.building) ||
          !isSameWidth(house.front.width, twin.house.front.width)
        )
          continue;
        const found = await likeness(house.measured, twin.house.measured);
        console.log(
          `${front.id}: ${found.value.toFixed(2)} like ${other.id}${found.isMirrored ? ' mirrored' : ''}${hasTone ? ', of one tone' : ''}`
        );
        if (found.value >= MIN_LIKENESS && found.value > (best?.value ?? 0))
          best = { twin, ...found };
      }
      const twin = best?.twin ?? sameTone;
      if (!twin) continue;
      settled.add(pair);
      isChanged = true;
      const { look, colorBasis } = twin.scene;
      const name = `lot ${twin.scene.lots[0]}`;
      scene.look = {
        ...scene.look,
        colors: look.colors,
        material: look.material,
        painted: look.painted,
        windowHead: look.windowHead,
        cornice: look.cornice,
      };
      scene.colorBasis = colorBasis;
      if (best) {
        await wearTwin(front, mainOf(twin.scene, twin.house)!, best.isMirrored);
        scene.look.panes = look.panes;
        scene.look.fence = look.fence;
      }
      scene.facts.push({
        label: best ? 'Front' : 'Colours',
        value: best ? `photo of ${name}` : `as ${name}`,
        basis: best
          ? 'borrowed from the twin next door, because its own photo is too coarse'
          : 'borrowed from the neighbour, whose wall has the same tone in the photos',
      });
      console.log(
        `${front.id}: ${best ? 'wears the photo' : 'takes the colours'} of ${name}`
      );
    }
  }
};
