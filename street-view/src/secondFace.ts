import type { Building, Front } from './buildings.ts';
import type { FrontMark, FrontMarks } from './frontMarks.ts';
import type { Quad } from './frontPose.ts';
import { GRID_WIDTH, type FrontPose } from './camera.ts';
import type { Box } from './frontLayout.ts';
import { directionOf, dot, type PlanPoint } from './planMath.ts';

/** A face that meets the photographed front at one of its corners. */
export type SecondFace = {
  end: 'left' | 'right';
  /** The street it is on, or null for a bare side wall. */
  street: string | null;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
};

/** The second face as its photo shows it. */
export type MeasuredSecondFace = {
  end: SecondFace['end'];
  street: string | null;
  pose: FrontPose;
  /** What the photo shows of it, in grid units. */
  corners: Quad;
  /** Things in front of the building, in grid units. */
  obstacles: Box[];
};

const ON_LINE_METERS = 1;
const MIN_WIDTH_METERS = 4;
/** A neighbour must be this much lower for a side wall to show above it. */
const MIN_RISE_METERS = 2.5;
/** The two faces' corners lie this close together on the map. */
const CORNER_METERS = 4;

const minus = (a: PlanPoint, b: PlanPoint): PlanPoint => [
  a[0] - b[0],
  a[1] - b[1],
];

/** The wall that runs back from one end of a front, if the lot has one. */
const flank = (
  rings: PlanPoint[][],
  front: Front,
  end: SecondFace['end']
): SecondFace | null => {
  const corner = front[end];
  const along = directionOf(front);
  const depths = rings
    .flat()
    .filter(
      (point) => Math.abs(dot(minus(point, corner), along)) < ON_LINE_METERS
    )
    .map((point) => -dot(minus(point, corner), front.normal));
  const width = Math.max(0, ...depths);
  if (width < MIN_WIDTH_METERS) return null;
  const back: PlanPoint = [
    corner[0] - front.normal[0] * width,
    corner[1] - front.normal[1] * width,
  ];
  return end === 'right'
    ? { end, street: null, left: corner, right: back, normal: along, width }
    : {
        end,
        street: null,
        left: back,
        right: corner,
        normal: [-along[0], -along[1]],
        width,
      };
};

const heightOf = ({ outline, record }: Building) =>
  outline.roofHeightFeet
    ? outline.roofHeightFeet * 0.3048
    : (record.reading.building.floors.value ?? 1) * 3.5;

/**
 * The faces a photo may show next to its front: another street front, or a
 * side wall that stands clear of the next building.
 */
export const secondFaces = (
  building: Building,
  front: Front,
  all: Building[]
): SecondFace[] =>
  (['left', 'right'] as const).flatMap((end): SecondFace[] => {
    const other = building.fronts.find(
      (candidate) =>
        candidate !== front &&
        Math.hypot(
          ...minus(candidate[end === 'left' ? 'right' : 'left'], front[end])
        ) < CORNER_METERS
    );
    if (other) {
      const { street, left, right, normal, width } = other;
      return [{ end, street, left, right, normal, width }];
    }
    const wall = flank(building.rings, front, end);
    const next = all.find(
      (candidate) =>
        candidate !== building &&
        candidate.fronts.some(
          (beside) =>
            beside.street === front.street &&
            Math.hypot(
              ...minus(beside[end === 'left' ? 'right' : 'left'], front[end])
            ) < CORNER_METERS
        )
    );
    const covered =
      next && heightOf(next) > heightOf(building) - MIN_RISE_METERS;
    return wall && !covered ? [wall] : [];
  });

/** Tells the reader which other faces to mark in the same answer. */
export const describeSecondFaces = (faces: SecondFace[]) =>
  faces
    .map(({ end, street, width }) =>
      street
        ? `This is a corner building. On its ${end} it has a second street front, on ${street}, about ${width.toFixed(0)} metres long. If the photo shows it, mark it too, as a separate front.`
        : `Its ${end} side wall rises clear of the next building. If the photo shows it, mark the part that is visible too, with "kind":"side-wall".`
    )
    .join('\n');

const middleOf = ({ topLeft, topRight, bottomLeft, bottomRight }: FrontMark) =>
  (topLeft[0] + topRight[0] + bottomLeft[0] + bottomRight[0]) / 4;

export const cornersOf = (mark: FrontMark): Quad => [
  mark.topLeft,
  mark.topRight,
  mark.bottomRight,
  mark.bottomLeft,
];

/** The edge of the photo, in grid units; a mark there is not a corner. */
const EDGE_GRID = 30;

const farTop = ({
  end,
  corners: [topLeft, topRight],
}: Pick<MeasuredSecondFace, 'end' | 'corners'>) =>
  end === 'left' ? topLeft : topRight;

/**
 * Whether a face turns back from the front at their corner. A roof line then
 * falls away from the corner on both sides, as seen from the street. One that
 * rises runs on in the front's own line: it is the next house, or the same
 * front marked in two pieces.
 */
export const turnsAway = (
  face: Pick<MeasuredSecondFace, 'end' | 'corners'>
) => {
  const [topLeft, topRight] = face.corners;
  const shared = face.end === 'left' ? topRight : topLeft;
  return farTop(face)[1] > shared[1];
};

/** Whether the photo ends before the face does. */
export const isCutOff = (face: Pick<MeasuredSecondFace, 'end' | 'corners'>) => {
  const [x] = farTop(face);
  return x < EDGE_GRID || x > GRID_WIDTH - EDGE_GRID;
};

/** Which mark is the photographed front, and which is a face beside it. */
export const matchMarks = (
  { fronts }: FrontMarks,
  street: string,
  faces: SecondFace[]
) => {
  const named = (mark: FrontMark, name: string) =>
    mark.street.toLowerCase().includes(name.toLowerCase().split(' ')[0]!);
  const streets = fronts.filter(({ kind }) => kind === 'street');
  const main = streets.find((mark) => named(mark, street)) ?? streets[0];
  if (!main) return null;
  for (const mark of fronts) {
    if (mark === main) continue;
    const end = middleOf(mark) < middleOf(main) ? 'left' : 'right';
    const face = faces.find((candidate) => candidate.end === end);
    if (face && turnsAway({ end, corners: cornersOf(mark) }))
      return { main, second: { mark, face } };
  }
  return { main, second: null };
};

/**
 * The camera of a front, seen from the face beside it. `front` is the pose
 * scaled to the front's true size.
 */
export const turnPose = (
  pose: FrontPose,
  front: Pick<Front, 'left' | 'right' | 'normal'>,
  face: Pick<SecondFace, 'left' | 'right' | 'normal'>
): FrontPose => {
  const along = directionOf(front);
  const camera: PlanPoint = [0, 1].map(
    (axis) =>
      front.left[axis]! +
      along[axis]! * pose.across +
      front.normal[axis]! * pose.away
  ) as PlanPoint;
  const view: PlanPoint = [0, 1].map(
    (axis) =>
      along[axis]! * Math.sin(pose.yaw) -
      front.normal[axis]! * Math.cos(pose.yaw)
  ) as PlanPoint;
  const faceAlong = directionOf(face);
  const offset = minus(camera, face.left);
  return {
    ...pose,
    across: dot(offset, faceAlong),
    away: dot(offset, face.normal),
    yaw: Math.atan2(dot(view, faceAlong), -dot(view, face.normal)),
  };
};
