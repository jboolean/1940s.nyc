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
import { directionOf, inside, type PlanPoint } from './planMath.ts';
import { turnPose } from './secondFace.ts';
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
/** Nothing farther than this from the camera is looked for on the map. */
const MAX_REACH = 90;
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

/** What the outline has to share with the face to be taken for it. */
const MIN_COVERED = 0.45;
const MIN_FILLED = 0.2;

/** How far the fit may move the camera, and then once more beside one face. */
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
/** An edge that is known to be right pulls from farther away. */
const MAX_KNOWN_PULL = 15;

const edgesOf = (shown: Point[]) => {
  const xs = shown.map(([x]) => x);
  const ys = shown.map(([, y]) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.max(...ys),
    bottom: Math.min(...ys),
  };
};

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
  /** Someone looked, so where it does not fit, the camera is wrong. */
  isKnown: boolean;
};
type Turn = (pose: FrontPose, face: MapFace) => FrontPose;

/** What a camera leaves wrong about one wall; all zero would be perfect. */
const wishesOf = ({ wall, face, ends, isKnown }: Match, pose: FrontPose) => {
  const lines = (['level', 'upright'] as const).flatMap((axis) =>
    wall[axis].map((line) => {
      const tilt = misalignment(pose, line, axis);
      const most = MAX_TILT[axis];
      return Math.max(-most, Math.min(most, tilt)) * WEIGHT.line;
    })
  );
  const { left, right, top, bottom } = edgesOf(onWall(pose, wall.outline));
  const most = isKnown ? MAX_KNOWN_PULL : MAX_PULL;
  const clamp = (value: number) =>
    Number.isFinite(value) ? Math.max(-most, Math.min(most, value)) : 0;
  const pull = (end: Wall['cut'][number], value: number) =>
    wall.cut.includes(end) ? 0 : clamp(value);
  // What the photo cuts off goes on, so it cannot reach past the face's end.
  // Only sure for a wall that someone looked at.
  const side = (end: 'left' | 'right', beyond: number) => {
    if (!wall.cut.includes(end)) return clamp(beyond);
    return isKnown ? clamp(Math.max(0, beyond)) : 0;
  };
  return [
    ...lines,
    ends.left ? side('left', -left) * WEIGHT.edge : 0,
    ends.right ? side('right', right - face.width) * WEIGHT.edge : 0,
    face.isHeightKnown ? pull('top', top - face.height) * WEIGHT.top : 0,
    face.street ? pull('bottom', bottom) * WEIGHT.foot : 0,
  ];
};

/**
 * Moves the camera until the lines of all these walls run level and upright
 * on their faces, and their real ends meet the ends on the map.
 */
const settle = (
  matches: Match[],
  start: FrontPose,
  turn: Turn,
  share = 1
): FrontPose => {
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
  ].map((value) => value * share);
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
    ...matches.flatMap((match) =>
      wishesOf(match, turn(pose, match.face)).map(
        (wish) => wish * Math.sqrt(match.score)
      )
    ),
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
const MIN_SCORE = 0.2;
/** So much of a second house has to lie in the wall that holds both. */
const MIN_SHARED = 0.7;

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

/** Known walls may move the camera this much more. */
const KNOWN_PLAY = 2;

type ReadWall = {
  wall: Wall;
  samples: Point[];
  /** The faces it is known to be of, if someone has looked. */
  known: string[] | null;
};
/** What a wall that is known to be a face scores at the least. */
const KNOWN = 0.9;

/** Finds the walls of one photo on the map. Each wall is given to one face. */
const pairUp = (
  walls: ReadWall[],
  camera: KnownCamera,
  faces: MapFace[]
): Match[] => {
  const eye: PlanPoint = [0, 1].map(
    (axis) =>
      camera.front.left[axis]! +
      directionOf(camera.front)[axis]! * camera.pose.across +
      camera.front.normal[axis]! * camera.pose.away
  ) as PlanPoint;
  const pinned = new Set(walls.flatMap(({ known }) => known ?? []));
  const allPairs = faces.flatMap((face) => {
    const middle: PlanPoint = [
      (face.left[0] + face.right[0]) / 2 - eye[0],
      (face.left[1] + face.right[1]) / 2 - eye[1],
    ];
    const reach = Math.hypot(...middle);
    if (reach > MAX_REACH) return [];
    const pose = turnPose(camera.pose, camera.front, face);
    const quad = projectFace(pose, face.width, face.height, face.foot);
    const onPhoto = quad ? samplesIn(quad) : [];
    if (!quad || onPhoto.length === 0) return [];
    return walls.flatMap(({ wall, samples, known }) => {
      if (known && !known.includes(face.key)) return [];
      if (!known && pinned.has(face.key)) return [];
      const { covered, filled, tilt } = explains(
        wall,
        samples,
        pose,
        quad,
        onPhoto
      );
      if (known) return [{ wall, face, score: KNOWN, filled: 1, covered: 1 }];
      if (covered < 0.05 || filled < MIN_FILLED || tilt > 1) return [];
      const isKind = (wall.kind === 'front') === Boolean(face.street);
      // Of two faces behind each other, the photo shows the nearer one.
      const score =
        covered *
        Math.sqrt(filled) *
        (1 - tilt / 2) *
        (1 - reach / 300) *
        (face.street && !roofFits(wall, pose, face) ? ROOF.share : 1) *
        (isKind ? 1 : WRONG_KIND[wall.kind === 'front' ? 'front' : 'side']);
      return [{ wall, face, score, filled, covered }];
    });
  });
  const pairs = allPairs.filter(
    ({ score, covered }) => covered > MIN_COVERED && score > MIN_SCORE
  );
  const matches: Match[] = [];
  const add = ({ wall, face, score }: (typeof pairs)[number]) =>
    matches.push({
      wall,
      face,
      score,
      ends: { left: true, right: true },
      isKnown: pinned.has(face.key),
    });
  const sorted = pairs.toSorted((a, b) => b.score - a.score);
  const isFree = (pair: (typeof pairs)[number]) =>
    !matches.some(({ face }) => face === pair.face);
  for (const pair of sorted)
    if (isFree(pair) && !matches.some(({ wall }) => wall === pair.wall))
      add(pair);
  // Two houses may have been read as one wall. The others of its row that it
  // fills belong to it too.
  for (const pair of allPairs.toSorted((a, b) => b.filled - a.filled)) {
    const beside = matches.find(({ wall }) => wall === pair.wall);
    if (
      !beside ||
      !isFree(pair) ||
      !beside.face.street ||
      beside.face.street !== pair.face.street ||
      pair.filled < MIN_SHARED
    )
      continue;
    add(pair);
  }
  for (const match of matches) {
    const along = directionOf(match.face);
    const at = ({ left }: MapFace) => left[0] * along[0] + left[1] * along[1];
    const group = matches.filter(({ wall }) => wall === match.wall);
    match.ends = {
      left: group.every(({ face }) => at(face) >= at(match.face)),
      right: group.every(({ face }) => at(face) <= at(match.face)),
    };
  }
  return matches;
};

/** The way the camera looked at a wall, from the wall's own lines alone. */
const lookAt = (wall: Wall, uprights: [Point, Point][]) => {
  const lines = [
    ...wall.level.map((line) => ({ line, axis: 'level' as const })),
    ...uprights.map((line) => ({ line, axis: 'upright' as const })),
  ];
  const still = { across: 0, away: 10, height: 10, eyeHeight: EYE_HEIGHT };
  const fits = [-1.1, -0.6, -0.2, 0.2, 0.6, 1.1].map((yaw) => {
    const poseOf = ([a, b, c]: number[]): FrontPose => ({
      ...still,
      yaw: a!,
      pitch: b!,
      roll: c!,
    });
    const wishes = (values: number[]) => {
      const pose = poseOf(values);
      return [
        ...lines.map(({ line, axis }) =>
          Math.max(-0.2, Math.min(0.2, misalignment(pose, line, axis)))
        ),
        (values[1]! - 0.08) * 0.05,
        values[2]! * 0.1,
      ];
    };
    const from = [yaw, 0.08, 0];
    const { parameterValues } = levenbergMarquardt(
      {
        x: wishes(from).map((_, index) => index),
        y: wishes(from).map(() => 0),
      },
      (values: number[]) => {
        const found = wishes(values);
        return (index: number) => found[index]!;
      },
      {
        initialValues: from,
        minValues: [-1.45, -0.3, -0.2],
        maxValues: [1.45, 0.7, 0.2],
        damping: 0.1,
        maxIterations: 40,
        gradientDifference: 1e-4,
      }
    );
    const error = wishes(parameterValues).reduce((sum, v) => sum + v * v, 0);
    return { pose: poseOf(parameterValues), error };
  });
  return fits.toSorted((a, b) => a.error - b.error)[0]!.pose;
};

const EYE_HEIGHT = 1.6;

/**
 * First guesses at the camera that put one wall on one face. The foot of the
 * wall lies an eye's height below the lens, which gives the distance. The
 * place along the face follows from either end.
 */
const guessesFor = (
  wall: Wall,
  face: MapFace,
  uprights: [Point, Point][],
  /** Tried as well, in metres from the wall. */
  distances: number[] = []
) => {
  const look = lookAt(wall, uprights);
  const flat = onWall({ ...look, away: 1, eyeHeight: 0 }, wall.outline);
  const { left, right, bottom } = edgesOf(flat);
  if (!(bottom < -0.01)) return [];
  const byFoot = EYE_HEIGHT / -bottom;
  const isWhole = !wall.cut.includes('left') && !wall.cut.includes('right');
  const byWidth = face.width / (right - left);
  return [byFoot, ...(isWhole ? [byWidth] : []), ...distances]
    .filter((away) => away > 2 && away < 70)
    .flatMap((away) =>
      [-left * away, face.width - right * away].map((across) => ({
        ...look,
        away,
        across,
        height: face.height,
      }))
    );
};

/** How far the lot board stands from the face, as a share of its width. */
const besideBoard = (camera: KnownCamera, face: MapFace, board: number) => {
  const pose =
    camera.main === face.key
      ? camera.pose
      : turnPose(camera.pose, camera.front, face);
  const quad = projectFace(pose, face.width, face.height);
  if (!quad) return 1;
  const xs = quad.map(([x]) => x);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  return Math.max(0, left - board, board - right) / (right - left);
};

const ROUNDS = 3;
/** So many of the first guesses are followed up. */
const FOLLOWED = 4;
/** With known walls each guess is worth it. */
const FOLLOWED_IF_KNOWN = 16;
/** From the pavement beside a house to the far side of its street. */
const KNOWN_DISTANCES = [2.5, 3.5, 5, 7, 10, 15];
/** What a guess loses for a board that stands beside another house. */
const OFF_BOARD = 0.6;
/** What it loses where the lot's own front is not among the walls. */
const NOT_OWN = 0.4;
/** What it loses where the lot shows, but not from its own street. */
const OTHER_STREET = 0.75;
/** What it loses if the lot's own front is a small one among larger walls. */
const NOT_LARGEST = 0.25;
/** The measured camera is right more often than any other guess. */
const MEASURED = 1.15;

/**
 * Works out where a photo was taken from, and which walls on the map it
 * shows. The camera measured from the lot's own front is one guess. Each
 * larger wall, taken for that front, gives others. The guess that explains
 * most of the walls, with the board before the right house, is right.
 */
export const findWalls = (
  identifier: string,
  read: Wall[],
  /** Where the lot board stands, across the photo. */
  board: number | null,
  /** The faces that the photo may have been taken of, on its own lot. */
  own: MapFace[],
  /** The street of the photo's address. */
  street: string | null,
  faces: MapFace[],
  measured: KnownCamera | null,
  /** By a wall's number, the keys of the faces it is known to be of. */
  knownWalls: Record<string, string[]> = {}
): { camera: KnownCamera; views: Map<string, WallView> } | null => {
  const walls = read.map((wall) => ({
    wall,
    samples: samplesIn(wall.outline),
    known: knownWalls[wall.id] ?? null,
  }));
  const size = new Map(
    walls.map(({ wall, samples }) => [wall, Math.sqrt(samples.length)])
  );
  const largest = Math.max(1, ...size.values());
  const hasKnown = walls.some(({ known }) => known);
  const uprights = read.flatMap(({ upright }) => upright);
  const larger = walls
    .toSorted((a, b) => b.samples.length - a.samples.length)
    .slice(0, 4);
  const guesses: KnownCamera[] = [
    ...(measured ? [measured] : []),
    ...walls.flatMap(({ wall, known }) =>
      // Of a wall that holds several houses, one face would guess too wide.
      faces
        .filter(({ key }) => known?.length === 1 && known[0] === key)
        .flatMap((face) =>
          guessesFor(wall, face, uprights, KNOWN_DISTANCES).map((pose) => ({
            identifier,
            pose,
            front: face,
            main: face.key,
          }))
        )
    ),
    ...own.flatMap((face) =>
      larger.flatMap(({ wall }) =>
        guessesFor(wall, face, uprights).map((pose) => ({
          identifier,
          pose,
          front: face,
          main: face.key,
        }))
      )
    ),
  ];
  const turnFrom =
    ({ front, main }: KnownCamera): Turn =>
    (pose, face) =>
      face.key === main ? pose : turnPose(pose, front, face);
  const worthOf = (camera: KnownCamera, matches: Match[]) => {
    const turn = turnFrom(camera);
    const explained = matches.reduce((sum, match) => {
      const wishes = wishesOf(match, turn(camera.pose, match.face)).slice(-4);
      const off = Math.hypot(wishes[0]!, wishes[1]!, wishes[3]!);
      return sum + (match.score * size.get(match.wall)!) / (1 + off / 2);
    }, 0);
    const ownFaces = matches.filter(({ face }) => own.includes(face));
    const ownSize = Math.max(0, ...ownFaces.map(({ wall }) => size.get(wall)!));
    const beside = Math.min(
      1,
      ...own.map((face) => besideBoard(camera, face, board ?? GRID_WIDTH / 2))
    );
    return (
      explained *
      (ownFaces.length === 0
        ? NOT_OWN
        : ownFaces.some(({ face }) => face.street === street)
          ? 1
          : OTHER_STREET) *
      (camera.isMeasured ? MEASURED : 1) *
      (1 - OFF_BOARD * beside) *
      (1 - NOT_LARGEST * (1 - ownSize / largest))
    );
  };
  const first = guesses
    .map((camera) => {
      const matches = pairUp(walls, camera, faces);
      return { camera, matches, worth: worthOf(camera, matches) };
    })
    .toSorted((a, b) => b.worth - a.worth);
  const followed = first
    .slice(0, hasKnown ? FOLLOWED_IF_KNOWN : FOLLOWED)
    .map(({ camera: from, matches }) => {
      let [camera, found] = [from, matches];
      for (let round = 0; round < ROUNDS && found.length > 0; round += 1) {
        camera = {
          ...camera,
          pose: settle(
            found,
            camera.pose,
            turnFrom(camera),
            found.some(({ isKnown }) => isKnown) ? KNOWN_PLAY : 1
          ),
        };
        found = pairUp(walls, camera, faces);
      }
      return { camera, matches: found, worth: worthOf(camera, found) };
    });
  const best = followed.toSorted((a, b) => b.worth - a.worth)[0];
  if (!best || best.matches.length === 0) return null;
  const { camera, matches } = best;
  const turn = turnFrom(camera);
  const views = new Map(
    matches.map((match): [string, WallView] => {
      const { wall, face, score } = match;
      // Outlines on the map are not quite true, so each face gets its own.
      const pose = settle(
        [match],
        turn(camera.pose, face),
        (its) => its,
        LAST_PLAY
      );
      return [
        face.key,
        {
          identifier,
          wall,
          pose: { ...pose, height: face.height },
          fit: score,
          shown: onWall(pose, wall.outline),
        },
      ];
    })
  );
  return { camera, views };
};
