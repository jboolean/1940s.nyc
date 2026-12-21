import { levenbergMarquardt } from 'ml-levenberg-marquardt';
import {
  FOCAL_LENGTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  projectToPhoto,
  toCamera,
  type FrontPose,
  type Point,
} from './camera.ts';
import type { FrontMark } from './frontMarks.ts';
import type { Line } from './wallLines.ts';

const USUAL_EYE_HEIGHT = 1.5;
/** Leaves little play in the eye height, for kerbs and sloping streets. */
const EYE_HEIGHT_WEIGHT = 200;
/** Parked cars hide the foot of most walls, so those marks are guesses. */
const FOOT_WEIGHT = 0.15;
/** The cameras stood on level tripods: grid units lost per radian of roll. */
const ROLL_WEIGHT = 300;
/** A roof height from the city counts about as much as one marked corner. */
const HEIGHT_WEIGHT = 10;
/** One degree between a line and its expected direction counts as 5 units. */
const LINE_WEIGHT = 300;
/** Lines further off than this are fire escapes, wires or shadows. */
const LINE_TOLERANCES_DEGREES = [8, 3];

/** Four corners: top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

const toArray = (pose: FrontPose) => [
  pose.across,
  pose.away,
  pose.yaw,
  pose.pitch,
  pose.roll,
  pose.height,
  pose.eyeHeight,
];
const fromArray = (values: number[]): FrontPose => ({
  across: values[0]!,
  away: values[1]!,
  yaw: values[2]!,
  pitch: values[3]!,
  roll: values[4]!,
  height: values[5]!,
  eyeHeight: values[6]!,
});

/**
 * Sine of the angle between a line in the photo and the way a level or an
 * upright edge on the wall would run through its middle.
 */
const misalignment = (
  pose: FrontPose,
  { from, to }: Line,
  axis: 'level' | 'upright'
) => {
  const vanishing =
    axis === 'level' ? toCamera(pose, 1, 0, 0) : toCamera(pose, 0, 1, 0);
  const middleX = (from[0] + to[0]) / 2 - GRID_WIDTH / 2;
  const middleY = GRID_HEIGHT / 2 - (from[1] + to[1]) / 2;
  const expectedX = FOCAL_LENGTH * vanishing.x - middleX * vanishing.z;
  const expectedY = FOCAL_LENGTH * vanishing.y - middleY * vanishing.z;
  const lineX = to[0] - from[0];
  const lineY = from[1] - to[1];
  return (
    (lineX * expectedY - lineY * expectedX) /
    (Math.hypot(lineX, lineY) * Math.hypot(expectedX, expectedY))
  );
};

export const projectFront = (pose: FrontPose, width: number): Quad => [
  projectToPhoto(pose, [0, pose.height]),
  projectToPhoto(pose, [width, pose.height]),
  projectToPhoto(pose, [width, 0]),
  projectToPhoto(pose, [0, 0]),
];

type AxisLine = { line: Line; axis: 'level' | 'upright' };

const sortLines = (
  pose: FrontPose,
  lines: Line[],
  toleranceDegrees: number
) => {
  const limit = Math.sin((toleranceDegrees * Math.PI) / 180);
  return lines.flatMap((line): AxisLine[] => {
    const axes = (['level', 'upright'] as const).filter(
      (axis) => Math.abs(misalignment(pose, line, axis)) < limit
    );
    return axes.length === 1 ? [{ line, axis: axes[0]! }] : [];
  });
};

const solve = (
  marks: Quad,
  width: number,
  knownHeight: number | null,
  lines: AxisLine[],
  start: FrontPose
) => {
  const weights = [1, 1, 1, 1, 1, FOOT_WEIGHT, 1, FOOT_WEIGHT];
  const modelled = (pose: FrontPose) => [
    ...projectFront(pose, width)
      .flat()
      .map((value, index) => value * weights[index]!),
    pose.roll * ROLL_WEIGHT,
    pose.eyeHeight * EYE_HEIGHT_WEIGHT,
    knownHeight ? pose.height * HEIGHT_WEIGHT : 0,
    ...lines.map(
      ({ line, axis }) => misalignment(pose, line, axis) * LINE_WEIGHT
    ),
  ];
  const y = [
    ...marks.flat().map((value, index) => value * weights[index]!),
    0,
    USUAL_EYE_HEIGHT * EYE_HEIGHT_WEIGHT,
    knownHeight ? knownHeight * HEIGHT_WEIGHT : 0,
    ...lines.map(() => 0),
  ];
  const x = y.map((_, index) => index);
  const { parameterValues, parameterError } = levenbergMarquardt(
    { x, y },
    (values: number[]) => {
      const results = modelled(fromArray(values));
      return (index: number) => results[index]!;
    },
    {
      initialValues: toArray(start),
      minValues: [-60, 3, -1.4, -0.6, -0.3, 3, 0.8],
      maxValues: [100, 60, 1.4, 0.9, 0.3, 40, 2.5],
      damping: 1,
      maxIterations: 200,
      gradientDifference: 1e-4,
      errorTolerance: 1e-6,
    }
  );
  return { pose: fromArray(parameterValues), error: parameterError };
};

/**
 * Finds the camera position that explains the marked corners and the wall's
 * own level and upright lines. Only corners that a real camera could have
 * seen come out, which repairs a badly guessed foot of the wall.
 */
export const fitPose = (
  { topLeft, topRight, bottomRight, bottomLeft }: FrontMark,
  width: number,
  knownHeight: number | null,
  lines: Line[]
): { pose: FrontPose; corners: Quad; error: number; linesUsed: number } => {
  const marks: Quad = [topLeft, topRight, bottomRight, bottomLeft];
  let { pose } = [-0.8, -0.4, 0, 0.4, 0.8]
    .flatMap((yaw) =>
      [10, 25].map((away) =>
        solve(marks, width, knownHeight, [], {
          across: width / 2 - Math.tan(yaw) * away,
          away,
          yaw,
          pitch: 0.1,
          roll: 0.01,
          height: knownHeight ?? 13,
          eyeHeight: USUAL_EYE_HEIGHT,
        })
      )
    )
    .toSorted((a, b) => a.error - b.error)[0]!;

  let used: AxisLine[] = [];
  for (const tolerance of LINE_TOLERANCES_DEGREES) {
    used = sortLines(pose, lines, tolerance);
    ({ pose } = solve(marks, width, knownHeight, used, pose));
  }
  const corners = projectFront(pose, width);
  // The feet are left out: disagreeing there is what the fit is for.
  const error = Math.max(
    ...[0, 1].map((index) =>
      Math.hypot(
        corners[index]![0] - marks[index]![0],
        corners[index]![1] - marks[index]![1]
      )
    )
  );
  return { pose, corners, error, linesUsed: used.length };
};

/** How far the map may misplace the camera beside a second face. */
const FACE_PLAY = { meters: 4, radians: 0.12 };

/**
 * Settles the camera beside a second face. Everything but its place and
 * turn is known from the first front, and so is the corner they share.
 */
export const fitSecondPose = (
  start: FrontPose,
  width: number,
  shared: { end: 'left' | 'right'; top: Point; bottom: Point },
  farTop: Point | null,
  lines: Line[]
): FrontPose => {
  const along = shared.end === 'left' ? 0 : width;
  const far = width - along;
  const used = lines.flatMap((line) =>
    sortLines(start, [line], LINE_TOLERANCES_DEGREES[0]!)
  );
  const toPose = ([across, away, yaw]: number[]) => ({
    ...start,
    across: across!,
    away: away!,
    yaw: yaw!,
  });
  const modelled = (pose: FrontPose) => [
    ...projectToPhoto(pose, [along, pose.height]),
    ...projectToPhoto(pose, [along, 0]),
    ...(farTop ? projectToPhoto(pose, [far, pose.height]) : []),
    ...used.map(
      ({ line, axis }) => misalignment(pose, line, axis) * LINE_WEIGHT
    ),
  ];
  const y = [
    ...shared.top,
    ...shared.bottom,
    ...(farTop ?? []),
    ...used.map(() => 0),
  ];
  const { parameterValues } = levenbergMarquardt(
    { x: y.map((_, index) => index), y },
    (values: number[]) => {
      const results = modelled(toPose(values));
      return (index: number) => results[index]!;
    },
    {
      initialValues: [start.across, start.away, start.yaw],
      minValues: [
        start.across - FACE_PLAY.meters,
        Math.max(0.5, start.away - FACE_PLAY.meters),
        start.yaw - FACE_PLAY.radians,
      ],
      maxValues: [
        start.across + FACE_PLAY.meters,
        start.away + FACE_PLAY.meters,
        start.yaw + FACE_PLAY.radians,
      ],
      damping: 1,
      maxIterations: 200,
      gradientDifference: 1e-4,
      errorTolerance: 1e-6,
    }
  );
  return toPose(parameterValues);
};
