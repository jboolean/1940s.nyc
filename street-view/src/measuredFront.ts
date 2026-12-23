import { existsSync } from 'node:fs';
import path from 'node:path';
import { readJson } from './block.ts';
import type { Building } from './buildings.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import type { FrontPose } from './camera.ts';
import { blockDir } from './paths.ts';
import type { RoofLine } from './roofLine.ts';
import type { MeasuredSecondFace } from './secondFace.ts';

/** A front measured in its own photo, by step 8. */
export type MeasuredFront = {
  lot: number;
  identifier: string;
  street: string;
  /** The front's true width, from the map. */
  width: number;
  height: number;
  pose: FrontPose;
  /** The front within the pose's plane, before scaling to the true width. */
  wall: Box;
  /** Scaled to the true width, with the front's top left corner as zero. */
  layout: FrontLayout;
  /** A face beside the front that the same photo shows. */
  second: MeasuredSecondFace | null;
  /** Found in step 9, where sky shows below the marked top. */
  roof?: RoofLine | null;
};

/** The camera, in metres true to the front's size and from its foot. */
export const settledPose = ({
  pose,
  wall: [left, top, right, bottom],
  width,
  height,
}: Pick<MeasuredFront, 'pose' | 'wall' | 'width' | 'height'>): FrontPose => {
  const scale = width / (right - left);
  return {
    ...pose,
    across: (pose.across - left) * scale,
    away: pose.away * scale,
    eyeHeight:
      ((pose.eyeHeight - (pose.height - bottom)) * height) / (bottom - top),
    height,
  };
};

export const measuredFrontFile = (block: number, lot: number) =>
  path.join(blockDir(block), 'fronts', `${lot}.json`);

export const readMeasuredFront = async (block: number, lot: number) => {
  const file = measuredFrontFile(block, lot);
  return existsSync(file) ? readJson<MeasuredFront>(file) : null;
};

export const photographedFront = ({ fronts }: Building) =>
  fronts.find(({ photographed }) => photographed);

/** Share of the front's foot that something hides. */
const hiddenFoot = ({ wall, obstacles }: FrontLayout, at: number) => {
  const [left, , right] = wall;
  const STEP = 0.1;
  let hidden = 0;
  let steps = 0;
  for (let x = left; x < right; x += STEP) {
    steps += 1;
    if (
      obstacles.some(
        ({ box }) => x > box[0] && x < box[2] && at > box[1] && at < box[3]
      )
    ) {
      hidden += 1;
    }
  }
  return hidden / steps;
};

/** Looks just above the marked foot. */
const FOOT_REACH_METERS = -0.3;
const MAX_HIDDEN_FOOT = 0.5;
const MAX_HEIGHT_ERROR = 0.3;

/** Windows this much nearer to one edge suggest that the other is wrong. */
const UNEVEN_MARGINS_METERS = 0.7;

/** The marked side edges, and a pair that leaves the windows centred. */
const sideEdges = ({ wall, columns }: FrontLayout): [number, number][] => {
  const [left, , right] = wall;
  const marked: [number, number] = [left, right];
  const first = columns[0];
  const last = columns.at(-1);
  if (!first || !last) return [marked];
  const [before, after] = [first[0] - left, right - last[1]];
  if (Math.abs(before - after) < UNEVEN_MARGINS_METERS) return [marked];
  const margin = Math.min(before, after);
  return [marked, [first[0] - margin, last[1] + margin]];
};

/**
 * The wall's edges. The foot can come from the marks or from the camera
 * position. Where cars hide it, the lower one is right, because a car is
 * easily taken for the foot. Otherwise the edges that give the front its
 * likely height, at its true width, are right.
 */
export const settleWall = (
  layout: FrontLayout,
  pose: FrontPose,
  width: number,
  likelyHeight: number
): Box => {
  const [, top, , marked] = layout.wall;
  const hidden =
    hiddenFoot(layout, marked + FOOT_REACH_METERS) > MAX_HIDDEN_FOOT;
  const feet = hidden ? [Math.max(marked, pose.height)] : [marked, pose.height];
  const error = ([left, , right, foot]: Box) =>
    Math.abs(((foot - top) * width) / (right - left) - likelyHeight);
  return sideEdges(layout)
    .flatMap(([left, right]) =>
      feet.map((foot): Box => [left, top, right, foot])
    )
    .toSorted((a, b) => error(a) - error(b))[0]!;
};

/**
 * The city's roof height keeps a row's cornices level. It is used unless the
 * photo disagrees so much that the building must have changed.
 */
export const settleHeight = (measured: number, known: number | null) =>
  known && Math.abs(measured / known - 1) < MAX_HEIGHT_ERROR ? known : measured;

const movedWall = (
  measured: MeasuredFront,
  /** The front's true edges, in the metres of its layout. */
  edges: Box
): MeasuredFront => {
  const { wall, width, height, layout } = measured;
  const [left, top, right, bottom] = wall;
  const across = (right - left) / width;
  const down = (bottom - top) / height;
  return {
    ...measured,
    wall: [
      left + edges[0] * across,
      top + edges[1] * down,
      left + edges[2] * across,
      top + edges[3] * down,
    ],
    layout: normalizeLayout(layout, edges, width, height),
  };
};

/** A wall's foot this far below its shop is the sidewalk and the kerb. */
const KERB_METERS = { min: 0.25, max: 1.8 };
/** Party lines are marked this far off, at most. */
const MAX_SHIFT_METERS = 0.7;
const MIN_SHIFT_METERS = 0.2;

/** Corrects what is surely marked wrong: the edges, and cut-off doors. */
export const correctEdges = (measured: MeasuredFront): MeasuredFront => {
  const settled = settleEdges(measured);
  return { ...settled, layout: finishDoors(settled.layout) };
};

/** A cut-off door hangs at most this far above the ground. */
const MAX_DOOR_GAP_METERS = 1.6;
const DOOR_WIDTH_METERS = 1.2;

/**
 * A door that is wider than tall was marked down to the car or the fence that
 * hides the rest. Without steps it reaches the ground.
 */
const finishDoors = (layout: FrontLayout): FrontLayout => {
  const foot = layout.wall[3];
  const finish = ([left, top, right, bottom]: Box): Box => {
    const isCut =
      right - left > bottom - top && foot - bottom < MAX_DOOR_GAP_METERS;
    if (!isCut) return [left, top, right, bottom];
    const middle = (left + right) / 2;
    const half = Math.min(right - left, DOOR_WIDTH_METERS) / 2;
    return [middle - half, top, middle + half, foot];
  };
  return layout.stoop
    ? layout
    : {
        ...layout,
        groundFloor: layout.groundFloor.map((part) =>
          part.kind === 'door' ? { ...part, box: finish(part.box) } : part
        ),
      };
};

/**
 * Corrects the marked edges by what the layout says. Shop windows and doors
 * without steps stand on the ground. The windows of a row house stand in its
 * middle, so a strip of the neighbour's windows at one edge means that the
 * wall was marked too far to that side.
 */
const settleEdges = (measured: MeasuredFront): MeasuredFront => {
  const { layout, width, height } = measured;
  const { groundFloor, stoop, columns } = layout;
  const onGround = groundFloor.filter(({ kind }) =>
    ['show-window', 'garage-door', 'door'].includes(kind)
  );
  const isShop = onGround.some(({ kind }) => kind !== 'door');
  const foot = Math.max(0, ...onGround.map(({ box }) => box[3]));
  const kerb = height - foot;
  const bottom =
    isShop && !stoop && kerb > KERB_METERS.min && kerb < KERB_METERS.max
      ? foot
      : height;
  const [first, last] = [columns[0], columns.at(-1)];
  const shift =
    first && last && columns.length > 1
      ? (first[0] - (width - last[1])) / 2
      : 0;
  const by =
    Math.abs(shift) > MIN_SHIFT_METERS && Math.abs(shift) < MAX_SHIFT_METERS
      ? shift
      : 0;
  return by === 0 && bottom === height
    ? measured
    : movedWall(measured, [by, 0, width + by, bottom]);
};

/** Scales a layout to the front's true size, from the wall's corner. */
export const normalizeLayout = (
  layout: FrontLayout,
  wall: Box,
  width: number,
  height: number
): FrontLayout => {
  const [left, top, right, bottom] = wall;
  const scale = width / (right - left);
  const x = (value: number) => (value - left) * scale;
  const y = (value: number) => ((value - top) * height) / (bottom - top);
  const box = ([a, b, c, d]: Box): Box => [x(a), y(b), x(c), y(d)];
  return {
    wall: [0, 0, width, height],
    columns: layout.columns.map(([a, b]) => [x(a), x(b)]),
    rows: layout.rows.map(([a, b]) => [y(a), y(b)]),
    cornice: layout.cornice && [y(layout.cornice[0]), y(layout.cornice[1])],
    groundFloor: layout.groundFloor.map((part) => ({
      ...part,
      box: box(part.box),
    })),
    signs: layout.signs.map((sign) => ({ ...sign, box: box(sign.box) })),
    fireEscape: layout.fireEscape && {
      box: box(layout.fireEscape.box),
      platforms: layout.fireEscape.platforms.map(y),
    },
    stoop: layout.stoop && { box: box(layout.stoop.box) },
    obstacles: layout.obstacles.map((obstacle) => ({
      ...obstacle,
      box: box(obstacle.box),
    })),
  };
};
