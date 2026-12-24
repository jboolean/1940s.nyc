import { levenbergMarquardt } from 'ml-levenberg-marquardt';
import type { Building, Front } from './buildings.ts';
import {
  FOCAL_LENGTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  toCamera,
  type FrontPose,
  type Point,
} from './camera.ts';
import { edgesUp } from './planCamera.ts';
import { inside, type PlanPoint } from './planMath.ts';
import type { Wall } from './wallReading.ts';

/** One wall of a building on the map: a street front, or a bare wall. */
export type MapFace = {
  key: string;
  building: Building;
  street: string | null;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
  /** The height that the building should have, in metres. */
  height: number;
  /** Whether that height was measured, and not guessed from its floors. */
  isHeightKnown: boolean;
  /** Up to where the next building covers it, in metres. */
  foot: number;
};

/** A photo whose camera is known from the front that it was taken of. */
export type KnownCamera = {
  identifier: string;
  pose: FrontPose;
  front: Pick<Front, 'left' | 'right' | 'normal'>;
  /** The key of that front's face. */
  main: string;
  /** Whether it was measured from that front's marked corners. */
  isMeasured?: boolean;
};

/** A wall in a photo, found on the map. */
export type WallView = {
  identifier: string;
  wall: Wall;
  /** The camera, from this face's bottom left corner. */
  pose: FrontPose;
  /** How well the outline fits the face, from 0 to 1. */
  fit: number;
  /** The outline on the face itself: metres across and up. */
  shown: Point[];
};

/** Where the ray through a point of the photo meets the face, in metres. */
export const toWall = (pose: FrontPose, [x, y]: Point): Point | null => {
  // The columns are the camera's axes, seen from the wall.
  const right = toCamera(pose, 1, 0, 0);
  const up = toCamera(pose, 0, 1, 0);
  const away = toCamera(pose, 0, 0, 1);
  const seen = [
    (x - GRID_WIDTH / 2) / FOCAL_LENGTH,
    (GRID_HEIGHT / 2 - y) / FOCAL_LENGTH,
    1,
  ] as const;
  const along = ({ x: a, y: b, z: c }: typeof right) =>
    a * seen[0] + b * seen[1] + c * seen[2];
  const toFace = along(away);
  if (toFace < 1e-3) return null;
  const distance = pose.away / toFace;
  return [
    pose.across + along(right) * distance,
    pose.eyeHeight + along(up) * distance,
  ];
};

export const areaOf = (ring: Point[]) =>
  Math.abs(
    ring.reduce((sum, [x, y], index) => {
      const [px, py] = ring.at(index - 1)!;
      return sum + px * y - x * py;
    }, 0)
  ) / 2;

/** Samples of the part of a polygon that lies in the photo, on a grid this fine. */
const STEP_GRID = 18;
const samplesIn = (ring: Point[]) => {
  const [xs, ys] = [0, 1].map((axis) => ring.map((point) => point[axis]!));
  const found: Point[] = [];
  const [right, bottom] = [
    Math.min(GRID_WIDTH, Math.max(...xs!)),
    Math.min(GRID_HEIGHT, Math.max(...ys!)),
  ];
  for (let x = Math.max(0, Math.min(...xs!)); x < right; x += STEP_GRID)
    for (let y = Math.max(0, Math.min(...ys!)); y < bottom; y += STEP_GRID)
      if (inside([x, y], ring)) found.push([x, y]);
  return found;
};

/** Nearer to a wall's plane than this, a photo shows it as a sliver. */
const MIN_AWAY = 0.8;
/** The marked top of a wall and the map's may differ this much, in metres. */
const NEAR = 0.3;

/** The part of a face before the camera, as the photo would show it. */
export const projectFace = (
  pose: FrontPose,
  width: number,
  height: number,
  foot = 0
): Point[] | null => {
  if (pose.away < MIN_AWAY) return null;
  // What lies beside or behind the camera is cut off.
  const depth = (x: number) => toCamera(pose, x - pose.across, 0, pose.away).z;
  const [near, far] = [depth(0), depth(width)];
  if (Math.max(near, far) < NEAR * 4) return null;
  const edge = (from: number, to: number, a: number, b: number) =>
    a >= NEAR * 4 ? from : from + ((to - from) * (NEAR * 4 - a)) / (b - a);
  const left = edge(0, width, near, far);
  const right = edge(width, 0, far, near);
  return [
    projectToPhoto(pose, [left, height]),
    projectToPhoto(pose, [right, height]),
    projectToPhoto(pose, [right, foot]),
    projectToPhoto(pose, [left, foot]),
  ];
};

const misalignment = (
  pose: FrontPose,
  [from, to]: [Point, Point],
  axis: 'level' | 'upright'
) => {
  const vanishing =
    axis === 'level' ? toCamera(pose, 1, 0, 0) : toCamera(pose, 0, 1, 0);
  const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
  const expected = [
    FOCAL_LENGTH * vanishing.x - (middle[0] - GRID_WIDTH / 2) * vanishing.z,
    FOCAL_LENGTH * vanishing.y - (GRID_HEIGHT / 2 - middle[1]) * vanishing.z,
  ] as const;
  const line = [to[0] - from[0], from[1] - to[1]] as const;
  return (
    (line[0] * expected[1] - line[1] * expected[0]) /
    (Math.hypot(...line) * Math.hypot(...expected) || 1)
  );
};

/** How far a line of the wall may run from its way on the face, as a sine. */
const MAX_TILT = { level: 0.26, upright: 0.12 };

/** Which walls of a photo may be this face at all. */
const explains = (
  wall: Wall,
  samples: Point[],
  pose: FrontPose,
  quad: Point[],
  onPhoto: Point[]
) => {
  const covered =
    samples.filter((point) => inside(point, quad)).length /
    Math.max(1, samples.length);
  const filled =
    onPhoto.filter((point) => inside(point, wall.outline)).length /
    Math.max(1, onPhoto.length);
  const tilts = (['level', 'upright'] as const).flatMap((axis) =>
    wall[axis].map(
      (line) => Math.abs(misalignment(pose, line, axis)) / MAX_TILT[axis]
    )
  );
  const tilt =
    tilts.toSorted((a, b) => a - b)[Math.floor(tilts.length / 2)] ?? 0.5;
  return { covered, filled, tilt };
};

/** How far the camera may move for one face, as a share of these. */
const PLAY = { meters: 6, radians: 0.2, tilt: 0.12, eye: 1.2 };
const LAST_PLAY = 0.35;
/** What each of the fit's wishes counts, against a metre at an edge. */
const WEIGHT = {
  line: 14,
  edge: 1,
  top: 0.35,
  foot: 0.5,
  move: 0.1,
  turn: 2,
  eye: 0.6,
};
/** An edge further off than this says that the wall ends elsewhere. */
const MAX_PULL = 2.5;

const heightsOf = (shown: Point[]) => {
  const ys = shown.map(([, y]) => y);
  return { top: Math.max(...ys), bottom: Math.min(...ys) };
};

/** The usual place across, so that a sign that sticks out does not count. */
const middleOf = (points: Point[]) =>
  points.map(([x]) => x).toSorted((a, b) => a - b)[
    Math.floor(points.length / 2)
  ] ?? NaN;

const onWall = (pose: FrontPose, outline: Point[]) =>
  outline.flatMap((point) => {
    const at = toWall(pose, point);
    return at ? [at] : [];
  });

type Match = {
  wall: Wall;
  face: MapFace;
  score: number;
  /** The face's ends that are ends of the wall too; it may hold two houses. */
  ends: { left: boolean; right: boolean };
  /** Where the wall's left and right edges are, at some heights. */
  edges: { y: number; from: number; to: number }[];
};

/** What a camera leaves wrong about one wall; all zero would be perfect. */
const wishesOf = ({ wall, face, ends, edges }: Match, pose: FrontPose) => {
  const lines = (['level', 'upright'] as const).flatMap((axis) =>
    wall[axis].map((line) => {
      const tilt = misalignment(pose, line, axis);
      const most = MAX_TILT[axis];
      return Math.max(-most, Math.min(most, tilt)) * WEIGHT.line;
    })
  );
  const { top, bottom } = heightsOf(onWall(pose, wall.outline));
  const across = (at: 'from' | 'to') =>
    middleOf(
      onWall(
        pose,
        edges.map(({ y, [at]: x }): Point => [x, y])
      )
    );
  const clamp = (value: number) =>
    Number.isFinite(value) ? Math.max(-MAX_PULL, Math.min(MAX_PULL, value)) : 0;
  const pull = (end: Wall['cut'][number], value: number) =>
    wall.cut.includes(end) ? 0 : clamp(value);
  return [
    ...lines,
    ends.left ? pull('left', -across('from')) * WEIGHT.edge : 0,
    ends.right ? pull('right', across('to') - face.width) * WEIGHT.edge : 0,
    face.isHeightKnown ? pull('top', top - face.height) * WEIGHT.top : 0,
    face.street ? pull('bottom', bottom) * WEIGHT.foot : 0,
  ];
};

/**
 * Moves the camera until the lines of the wall run level and upright on its
 * face, and its real ends meet the ends on the map.
 */
const settle = (match: Match, start: FrontPose): FrontPose => {
  const NAMES = [
    'across',
    'away',
    'yaw',
    'pitch',
    'roll',
    'eyeHeight',
  ] as const;
  const reach = [
    PLAY.meters,
    PLAY.meters,
    PLAY.radians,
    PLAY.tilt,
    PLAY.tilt,
    PLAY.eye,
  ].map((value) => value * LAST_PLAY);
  const stay = [
    WEIGHT.move,
    WEIGHT.move,
    WEIGHT.turn,
    WEIGHT.turn,
    WEIGHT.turn,
    WEIGHT.eye,
  ];
  const poseOf = (values: number[]) => ({
    ...start,
    ...Object.fromEntries(NAMES.map((name, index) => [name, values[index]!])),
  });
  const wishes = (pose: FrontPose) => [
    ...wishesOf(match, pose).map((wish) => wish * Math.sqrt(match.score)),
    ...NAMES.map((name, index) => (pose[name] - start[name]) * stay[index]!),
  ];
  const x = wishes(start).map((_, index) => index);
  const from = NAMES.map((name) => start[name]);
  const { parameterValues } = levenbergMarquardt(
    { x, y: x.map(() => 0) },
    (values: number[]) => {
      const found = wishes(poseOf(values));
      return (index: number) => found[index]!;
    },
    {
      initialValues: from,
      minValues: from.map((value, index) => value - reach[index]!),
      maxValues: from.map((value, index) => value + reach[index]!),
      damping: 1,
      maxIterations: 40,
      gradientDifference: 1e-4,
      errorTolerance: 1e-6,
    }
  );
  return poseOf(parameterValues);
};

/**
 * A front is seldom taken for a bare wall. The long side of a corner house is,
 * so what was read as a side may well be a front.
 */
const WRONG_KIND = { front: 0.6, side: 0.92 };
/** A wall that hardly covers the face shows nothing of use. */
const MIN_SCORE = 0.05;
/** A roof this much off what the floors of a house allow is of another wall. */
const ROOF = { low: 0.68, high: 1.5, share: 0.3 };
const AT_EDGE = 45;

/**
 * Whether a wall would come out as high as the house is. A row of houses that
 * was read as one wall fits the width of one house, but not its height.
 */
export const roofFits = (wall: Wall, pose: FrontPose, face: MapFace) => {
  const points = wall.outline.flatMap(([u, v]) => {
    const at = toWall(pose, [u, v]);
    const isAtEdge = v < AT_EDGE || u < AT_EDGE || u > GRID_WIDTH - AT_EDGE;
    return at ? [{ up: at[1], isAtEdge }] : [];
  });
  const top = Math.max(...points.map(({ up }) => up));
  // Where the photo ends below the roof, nothing tells how high it is.
  const isRoof =
    !wall.cut.includes('top') &&
    points.some(({ up, isAtEdge }) => !isAtEdge && up > top * 0.85);
  return !(
    (isRoof && top < face.height * ROOF.low) ||
    top > face.height * ROOF.high
  );
};

/** Of two houses in one wall, the smaller has to take this much of it. */
const MIN_PART = 0.25;

/**
 * Looks at one photo's walls on the faces that they were found to be. Each
 * face gets the camera that fits it best, because the map is not quite true.
 */
export const viewsOf = (
  identifier: string,
  walls: Wall[],
  facesOf: (wall: number) => MapFace[],
  poseOf: (face: MapFace) => FrontPose
): Map<string, WallView> => {
  const views = new Map<string, WallView>();
  for (const wall of walls) {
    const run = facesOf(wall.id);
    const samples = samplesIn(wall.outline);
    const edges = edgesUp(wall.outline);
    const found = run.flatMap((face, index) => {
      const pose = poseOf(face);
      const quad = projectFace(pose, face.width, face.height, face.foot);
      const onPhoto = quad ? samplesIn(quad) : [];
      if (!quad || onPhoto.length === 0) return [];
      const { covered, filled, tilt } = explains(
        wall,
        samples,
        pose,
        quad,
        onPhoto
      );
      if (run.length > 1 && covered < MIN_PART) return [];
      const isKind = (wall.kind === 'front') === Boolean(face.street);
      const score =
        Math.min(1, covered * run.length) *
        Math.sqrt(filled) *
        (1 - Math.min(1, tilt) / 2) *
        (face.isHeightKnown && face.street && !roofFits(wall, pose, face)
          ? ROOF.share
          : 1) *
        (isKind ? 1 : WRONG_KIND[wall.kind === 'front' ? 'front' : 'side']);
      if (score < MIN_SCORE) return [];
      const ends = { left: index === 0, right: index === run.length - 1 };
      return [{ wall, face, score, ends, edges, pose }];
    });
    for (const { pose: start, ...match } of found) {
      const { face, score } = match;
      if ((views.get(face.key)?.fit ?? 0) >= score) continue;
      const pose = settle(match, start);
      views.set(face.key, {
        identifier,
        wall,
        pose: { ...pose, height: face.height },
        fit: score,
        shown: onWall(pose, wall.outline),
      });
    }
  }
  return views;
};
