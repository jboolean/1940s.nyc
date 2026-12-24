import {
  FOCAL_LENGTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  type FrontPose,
  type Point,
} from './camera.ts';
import { directionOf, dot, inside, type PlanPoint } from './planMath.ts';
import type { Wall } from './wallReading.ts';
import type { KnownCamera, MapFace } from './wallViews.ts';

/**
 * Finds places on the map from which a photo may have been taken. Seen from
 * above, a photo is a row of joints between houses, each in a known direction,
 * and the map is a row of joints at known places. A camera is good if the two
 * meet, if the walls stand the right way round, and if feet and roofs lie as
 * high in the photo as their distance asks for. All costs are like the
 * negative logarithm of a chance, so that they can be added up.
 */

/** A camera on the map: its place, the way it looks, and how it is held. */
export type PlanCamera = {
  eye: PlanPoint;
  heading: number;
  pitch: number;
  roll: number;
  eyeHeight: number;
};

/** The faces that each wall of the photo shows, from left to right. */
export type Assignment = Map<number, MapFace[]>;
export type Placement = {
  camera: PlanCamera;
  cost: number;
  assignment: Assignment;
  /** How high each face's wall reaches here; at least, if it is cut off. */
  tops: Map<MapFace, { up: number; isCut: boolean }>;
};

type Ray = { bearing: number; rise: number };
type SeenWall = {
  wall: Wall;
  left: number;
  right: number;
  samples: Ray[];
  feet: Ray[];
  tops: Ray[];
};
type WallPoints = {
  wall: Wall;
  isCut: { left: boolean; right: boolean; top: boolean; bottom: boolean };
  left: Point[];
  right: Point[];
  samples: Point[];
  feet: Point[];
  tops: Point[];
  /** Grid units across. */
  size: number;
  numbers: number[];
};
export type PhotoWalls = {
  walls: WallPoints[];
  /** Where the arrow of the lot board points. */
  arrow: number | null;
};

const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const AT_EDGE = 25;
const SHARES = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92];

/** Where a straight line across the photo crosses an outline. */
const crossings = (ring: Point[], at: number, axis: 0 | 1) =>
  ring
    .flatMap((to, index) => {
      const from = ring.at(index - 1)!;
      if (from[axis] > at === to[axis] > at) return [];
      const share = (at - from[axis]) / (to[axis] - from[axis]);
      const other = axis === 0 ? 1 : 0;
      return [from[other] + (to[other] - from[other]) * share];
    })
    .toSorted((a, b) => a - b);

/**
 * Where the arrow of the lot board points: its tip, if the outline has one,
 * and otherwise the middle of the board.
 */
export const arrowOf = (outline: Point[]) => {
  const xs = outline.map(([x]) => x);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [tip, next] = outline.toSorted((a, b) => a[1] - b[1]);
  const share = (tip![0] - left) / (right - left);
  return share > 0.25 && share < 0.75 && next![1] - tip![1] > 6
    ? tip![0]
    : (left + right) / 2;
};

/**
 * Points on the left and right edges of an outline, some way up. Signs and
 * awnings push an outline out, so its edge is where most of these are.
 */
export const edgesUp = (outline: Point[]) => {
  const ys = outline.map(([, y]) => y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return SHARES.flatMap((share) => {
    const y = top + (bottom - top) * share;
    const at = crossings(outline, y, 1);
    return at.length < 2 ? [] : [{ y, from: at[0]!, to: at.at(-1)! }];
  });
};

/** The parts of a reading that tell where the camera stood. */
export const photoWalls = (
  walls: Wall[],
  arrow: number | null,
  numbersOf: (wall: number) => number[]
): PhotoWalls => ({
  arrow,
  walls: walls.flatMap((wall) => {
    const { outline } = wall;
    const rows = edgesUp(outline);
    if (rows.length === 0) return [];
    const [left, right] = [
      median(rows.map(({ from }) => from)),
      median(rows.map(({ to }) => to)),
    ];
    const size = right - left;
    if (size < 12) return [];
    const columns = SHARES.flatMap((share) => {
      const x = left + size * share;
      const at = crossings(outline, x, 0);
      return at.length < 2 ? [] : [{ x, from: at[0]!, to: at.at(-1)! }];
    });
    if (columns.length < 3) return [];
    const ends = [columns[0]!, columns.at(-1)!];
    return [
      {
        wall,
        isCut: {
          left: wall.cut.includes('left') || left < AT_EDGE,
          right: wall.cut.includes('right') || right > GRID_WIDTH - AT_EDGE,
          top:
            wall.cut.includes('top') ||
            Math.min(...columns.map(({ from }) => from)) < AT_EDGE * 2,
          bottom: wall.cut.includes('bottom'),
        },
        left: rows.map(({ y, from }): Point => [from, y]),
        right: rows.map(({ y, to }): Point => [to, y]),
        // Low on a front: an outline may take in a taller wall behind its roof.
        samples: columns.map(({ x, from, to }): Point => [
          x,
          to + (from - to) * (wall.kind === 'front' ? 0.25 : 0.5),
        ]),
        feet: ends.map(({ x, to }): Point => [x, to]),
        tops: columns.map(({ x, from }): Point => [x, from]),
        size,
        numbers: numbersOf(wall.id),
      },
    ];
  }),
});

/** Turns a point of the photo into a way on the map and a rise. */
const rayOf = (
  { pitch, roll }: Pick<PlanCamera, 'pitch' | 'roll'>,
  [u, v]: Point
): Ray => {
  const a = (u - GRID_WIDTH / 2) / FOCAL_LENGTH;
  const b = (GRID_HEIGHT / 2 - v) / FOCAL_LENGTH;
  const right = a * Math.cos(roll) + b * Math.sin(roll);
  const y = -a * Math.sin(roll) + b * Math.cos(roll);
  const up = y * Math.cos(pitch) + Math.sin(pitch);
  const ahead = -y * Math.sin(pitch) + Math.cos(pitch);
  return {
    bearing: Math.atan2(right, ahead),
    rise: up / Math.hypot(right, ahead),
  };
};

const seenWalls = (
  { walls }: PhotoWalls,
  hold: Pick<PlanCamera, 'pitch' | 'roll'>
) =>
  walls.map((one): SeenWall => {
    const rays = (points: Point[]) => points.map((at) => rayOf(hold, at));
    const edge = (points: Point[]) =>
      median(rays(points).map(({ bearing }) => bearing));
    return {
      wall: one.wall,
      left: edge(one.left),
      right: edge(one.right),
      samples: rays(one.samples),
      feet: rays(one.feet),
      tops: rays(one.tops),
    };
  });

/** The camera as step 9 wants it: seen from one face. */
export const poseOn = (camera: PlanCamera, face: MapFace): FrontPose => {
  const along = directionOf(face);
  const offset: PlanPoint = [
    camera.eye[0] - face.left[0],
    camera.eye[1] - face.left[1],
  ];
  const view: PlanPoint = [Math.sin(camera.heading), -Math.cos(camera.heading)];
  return {
    across: dot(offset, along),
    away: dot(offset, face.normal),
    yaw: Math.atan2(dot(view, along), -dot(view, face.normal)),
    pitch: camera.pitch,
    roll: camera.roll,
    height: face.height,
    eyeHeight: camera.eyeHeight,
  };
};

/** The same camera on the map, from how it is seen from one face. */
export const cameraOf = ({ pose, front }: KnownCamera): PlanCamera => {
  const along = directionOf(front);
  const { normal } = front;
  const onMap = (right: number, out: number): PlanPoint => [
    along[0] * right + normal[0] * out,
    along[1] * right + normal[1] * out,
  ];
  const [x, z] = onMap(pose.across, pose.away);
  const view = onMap(Math.sin(pose.yaw), -Math.cos(pose.yaw));
  return {
    eye: [front.left[0] + x, front.left[1] + z],
    heading: Math.atan2(view[0], -view[1]),
    pitch: pose.pitch,
    roll: pose.roll,
    eyeHeight: pose.eyeHeight,
  };
};

type NearFace = {
  face: MapFace;
  along: PlanPoint;
  /** From the camera to the left end. */
  to: PlanPoint;
  away: number;
  left: number;
  right: number;
};

const REACH = 110;
const turned = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** The faces that are turned to the camera, with the ways to their ends. */
const facesAround = (
  faces: { face: MapFace; along: PlanPoint }[],
  { eye, heading }: PlanCamera
) => {
  const near: NearFace[] = [];
  for (const { face, along } of faces) {
    const to: PlanPoint = [face.left[0] - eye[0], face.left[1] - eye[1]];
    const away = -(to[0] * face.normal[0] + to[1] * face.normal[1]);
    if (away < 0.4) continue;
    const end: PlanPoint = [face.right[0] - eye[0], face.right[1] - eye[1]];
    if (Math.min(Math.hypot(...to), Math.hypot(...end)) > REACH) continue;
    const left = turned(Math.atan2(to[0], -to[1]) - heading);
    let right = turned(Math.atan2(end[0], -end[1]) - heading);
    if (right < left) right += 2 * Math.PI;
    if (left > 0.75 || right < -0.75) continue;
    near.push({ face, along, to, away, left, right });
  }
  return near;
};

const distanceTo = (
  { face, away }: NearFace,
  heading: number,
  bearing: number
) => {
  const angle = heading + bearing;
  const facing = -(
    Math.sin(angle) * face.normal[0] -
    Math.cos(angle) * face.normal[1]
  );
  return facing > 1e-3 ? away / facing : Infinity;
};

/** A wall whose height is only guessed may be this much higher. */
const HIGHER = { known: 1.12, guessed: 1.35 };

/** The first face that a ray meets which is high enough to stop it. */
const firstHit = (
  near: NearFace[],
  { heading, eyeHeight }: PlanCamera,
  { bearing, rise }: Ray
) => {
  let best: NearFace | null = null;
  let nearest = Infinity;
  for (const one of near) {
    if (bearing < one.left || bearing > one.right) continue;
    const distance = distanceTo(one, heading, bearing);
    if (distance >= nearest) continue;
    const { height, isHeightKnown } = one.face;
    const most = height * (isHeightKnown ? HIGHER.known : HIGHER.guessed);
    if (eyeHeight + rise * distance > most + 0.5) continue;
    best = one;
    nearest = distance;
  }
  return best;
};

/** Costs, and how far off each measure usually is. */
const EDGE = { grid: 9, meters: 0.5, most: 4.5 };
const LINE = { level: 0.045, most: 6 };
const FOOT = { grid: 14, meters: 0.3, most: 6 };
const ROOF = { known: 0.12, guessed: 0.28, most: 6 };
const NO_FACE = { front: 14, side: 5 };
const WRONG_KIND = { front: 3, side: 0.5 };
/** For a house of this size that the reader joined to the next one. */
const MERGED = { grid: 60, most: 1.5 };
const NUMBER = { right: -2.5, near: -0.5, wrong: 2.5 };
const ARROW = { grid: 30, most: 9, unseen: 10 };
/** For a side wall that is laid on the street line of the fronts beside it. */
const SAME_LINE = 4;
/** For two walls that are laid on one face. */
const TWICE = 2;
/** For a photo that shows nothing of its lot, or not from its address. */
const OWN = { unseen: 5, otherStreet: 2.5 };
/** For a wall that was checked in the photo and is laid elsewhere. */
const AGAINST_KNOWN = 25;

/**
 * How far the level lines of a wall are from level, as a sine, if the wall is
 * turned this way. At one height, the rise of a ray goes with the cosine of
 * its angle to the wall.
 */
const levelError = (rays: [Ray, Ray][], turn: number) => {
  const errors = rays.map(([from, to]) => {
    const expected =
      (from.rise * Math.cos(to.bearing - turn)) /
      Math.max(0.03, Math.cos(from.bearing - turn));
    return (
      Math.abs(to.rise - expected) /
      Math.max(1e-3, Math.hypot(to.bearing - from.bearing, to.rise - from.rise))
    );
  });
  return errors.length > 0 ? median(errors) : null;
};

export type Scene = {
  photo: PhotoWalls;
  faces: { face: MapFace; along: PlanPoint }[];
  /** The fronts of the photo's own lot. */
  own: MapFace[];
  /** The street of the photo's address. */
  street: string | null;
  rings: PlanPoint[][];
  /** By a wall's number, the keys of the faces that it is known to be. */
  known: Record<string, string[]>;
  /** How far a number is from a face's own numbers; null if unknown. */
  numberGap: (face: MapFace, number: number) => number | null;
};

const capped = (value: number, most: number) =>
  // Smooth, so that a far one still gives way little by little.
  most * (1 - Math.exp(-value / most));

/** What speaks against a camera, and the faces that its walls show. */
export const judge = (
  scene: Scene,
  camera: PlanCamera,
  seen = seenWalls(scene.photo, camera)
): Placement => {
  const near = facesAround(scene.faces, camera);
  const { heading, eyeHeight } = camera;
  const assignment: Assignment = new Map();
  const tops: Placement['tops'] = new Map();
  const gaps = new Map<number, number>();
  let cost = 0;
  for (const [index, points] of scene.photo.walls.entries()) {
    const wall = seen[index]!;
    // A sliver tells less than a wall that fills the photo.
    const weight = Math.min(1, 0.35 + points.size / 160);
    const counts = new Map<NearFace, number>();
    let missed = 0;
    for (const ray of wall.samples) {
      const hit = firstHit(near, camera, ray);
      if (hit) counts.set(hit, (counts.get(hit) ?? 0) + 1);
      else missed += 1;
    }
    const most = Math.max(0, ...counts.values());
    if (missed > wall.samples.length / 2 || most === 0) {
      cost += NO_FACE[points.wall.kind === 'front' ? 'front' : 'side'] * weight;
      continue;
    }
    const main = [...counts].find(([, count]) => count === most)![0];
    const way = (one: NearFace) => dot(one.face.normal, main.face.normal);
    const run = [...counts]
      .filter(([one, count]) => one === main || (count >= 2 && way(one) > 0.95))
      .map(([one]) => one)
      .toSorted((a, b) => a.left - b.left);
    // What a shop or a yard behind takes of the wall is not explained.
    const others = [...counts].filter(([one]) => !run.includes(one));
    cost +=
      weight *
      ((missed + others.reduce((sum, [, count]) => sum + count, 0)) /
        wall.samples.length) *
      4;
    const [first, last] = [run[0]!, run.at(-1)!];
    const edge = (one: NearFace, at: number, expected: number) => {
      const distance = Math.max(1, distanceTo(one, heading, expected));
      const slant = one.away / distance;
      const off = (at - expected) * FOCAL_LENGTH;
      const usual = Math.hypot(
        EDGE.grid,
        (EDGE.meters * FOCAL_LENGTH * slant) / distance
      );
      return (off / usual) ** 2 / 2;
    };
    if (!points.isCut.left)
      cost += weight * capped(edge(first, wall.left, first.left), EDGE.most);
    if (!points.isCut.right)
      cost += weight * capped(edge(last, wall.right, last.right), EDGE.most);
    for (let next = 1; next < run.length; next += 1) {
      const width = (one: NearFace) =>
        (Math.min(one.right, wall.right) - Math.max(one.left, wall.left)) *
        FOCAL_LENGTH;
      cost +=
        MERGED.most *
        Math.min(
          1,
          Math.max(0, Math.min(width(run[next - 1]!), width(run[next]!))) /
            MERGED.grid
        );
    }
    const turn = turned(
      Math.atan2(-main.face.normal[0], main.face.normal[1]) - heading
    );
    const level = levelError(
      points.wall.level.map(([a, b]) => [rayOf(camera, a), rayOf(camera, b)]),
      turn
    );
    if (level !== null)
      cost += weight * capped((level / LINE.level) ** 2 / 2, LINE.most);
    const isBehind = main.face.foot > 0;
    if (points.wall.kind === 'front' && !main.face.street)
      cost += WRONG_KIND.front * weight;
    if (points.wall.kind !== 'front' && main.face.street)
      cost += WRONG_KIND.side * weight;
    if (!points.isCut.bottom && !isBehind)
      for (const [end, one] of [
        [wall.feet[0]!, first],
        [wall.feet[1]!, last],
      ] as const) {
        const distance = distanceTo(one, heading, end.bearing);
        const off = (end.rise + eyeHeight / distance) * FOCAL_LENGTH;
        const usual = Math.hypot(
          FOOT.grid,
          (FOOT.meters * FOCAL_LENGTH) / distance
        );
        cost += (weight / 2) * capped((off / usual) ** 2 / 2, FOOT.most);
      }
    const up = median(
      wall.tops.map(
        ({ bearing, rise }) =>
          eyeHeight + rise * distanceTo(main, heading, bearing)
      )
    );
    if (points.wall.kind === 'front' && points.size > 40)
      tops.set(main.face, { up, isCut: points.isCut.top });
    const ratio = Math.log(Math.max(0.5, up) / main.face.height);
    const usual = main.face.isHeightKnown ? ROOF.known : ROOF.guessed;
    if (!points.isCut.top || ratio > 0)
      cost += weight * capped((ratio / usual) ** 2 / 2, ROOF.most);
    for (const number of points.numbers)
      for (const { face } of run) {
        const gap = scene.numberGap(face, number);
        if (gap !== null)
          gaps.set(number, Math.min(gap, gaps.get(number) ?? Infinity));
      }
    assignment.set(
      wall.wall.id,
      run.map(({ face }) => face)
    );
  }
  // A sign that sticks out covers the next house, so its number may be read on
  // two walls and is right on one.
  for (const gap of gaps.values())
    cost += gap === 0 ? NUMBER.right : gap <= 2 ? NUMBER.near : NUMBER.wrong;
  for (const [wall, keys] of Object.entries(scene.known)) {
    const found = (assignment.get(Number(wall)) ?? []).map(({ key }) => key);
    if (
      keys.some((key) => !found.includes(key)) ||
      (keys.length > 0 && found.length > keys.length)
    )
      cost += AGAINST_KNOWN;
  }
  const lines = scene.photo.walls.flatMap(({ wall: { id, kind } }) => {
    const face = assignment.get(id)?.[0];
    return face ? [{ kind, face }] : [];
  });
  for (const { kind, face } of lines)
    if (
      kind !== 'front' &&
      lines.some(
        (other) =>
          other.kind === 'front' && dot(other.face.normal, face.normal) > 0.95
      )
    )
      cost += SAME_LINE;
  const laid = [...assignment.values()].flat();
  cost += TWICE * (laid.length - new Set(laid).size);
  const arrow = scene.photo.arrow ?? GRID_WIDTH / 2;
  const isBoard = scene.photo.arrow !== null;
  const at = rayOf(camera, [arrow, GRID_HEIGHT * 0.6]).bearing;
  const beside = near
    .filter(({ face }) => scene.own.includes(face))
    .map(
      ({ left, right }) => Math.max(0, left - at, at - right) * FOCAL_LENGTH
    );
  const shown = [...assignment.values()].flat();
  cost +=
    beside.length === 0
      ? ARROW.unseen
      : capped(
          (Math.min(...beside) / (ARROW.grid * (isBoard ? 1 : 2))) ** 2 / 2,
          ARROW.most
        );
  // A photo shows the lot that it was taken of.
  const lot = scene.own.filter((face) => shown.includes(face));
  if (lot.length === 0) cost += OWN.unseen;
  else if (!lot.some(({ street }) => street === scene.street))
    cost += OWN.otherStreet;
  if (scene.rings.some((ring) => inside(camera.eye, ring))) cost += 12;
  cost += ((eyeHeight - 1.6) / 0.25) ** 2 / 2 + (camera.roll / 0.06) ** 2 / 2;
  return { camera, cost, assignment, tops };
};

const uprightError = (camera: PlanCamera, [from, to]: [Point, Point]) => {
  const [a, b] = [rayOf(camera, from), rayOf(camera, to)];
  return (
    (b.bearing - a.bearing) /
    Math.max(1e-3, Math.hypot(b.bearing - a.bearing, b.rise - a.rise))
  );
};

/** Lines that agree this badly may as well mean another pitch and roll. */
const VAGUE = 0.035;

/**
 * Pitch and roll at which the upright lines of all walls stand upright. Two of
 * them if the lines do not agree.
 */
const holdsOf = ({ walls }: PhotoWalls) => {
  const lines = walls.flatMap(({ wall }) => wall.upright);
  // The street lies below the lens, however far away it is.
  const feet = walls
    .filter(({ wall, isCut }) => wall.kind === 'front' && !isCut.bottom)
    .flatMap((one) => one.feet);
  const found: { pitch: number; roll: number; cost: number }[] = [];
  for (let pitch = -0.1; pitch <= 0.55; pitch += 0.02)
    for (let roll = -0.18; roll <= 0.18; roll += 0.02) {
      const hold = { pitch, roll };
      const cost =
        lines.reduce(
          (sum, line) =>
            sum +
            Math.min(
              0.06,
              Math.abs(uprightError({ ...hold } as PlanCamera, line))
            ),
          0
        ) /
          Math.max(1, lines.length) +
        (feet.reduce(
          (sum, at) => sum + Math.max(0, rayOf(hold, at).rise + 0.03),
          0
        ) /
          Math.max(1, feet.length)) *
          0.5 +
        Math.abs(pitch - 0.08) * 0.02 +
        Math.abs(roll) * 0.05;
      found.push({ pitch, roll, cost });
    }
  found.sort((a, b) => a.cost - b.cost);
  const best = found[0]!;
  const other = found.find(
    ({ pitch, roll }) =>
      Math.abs(pitch - best.pitch) > 0.15 || Math.abs(roll - best.roll) > 0.09
  );
  return best.cost > VAGUE && other ? [best, other] : [best];
};

/** Ways a wall may be turned to the camera, by its level lines, best first. */
const turnsOf = (
  hold: Pick<PlanCamera, 'pitch' | 'roll'>,
  levels: [Point, Point][]
) => {
  const rays = levels.map(([a, b]): [Ray, Ray] => [
    rayOf(hold, a),
    rayOf(hold, b),
  ]);
  const found: { turn: number; error: number }[] = [];
  for (let turn = -1.5; turn <= 1.5; turn += 0.03)
    found.push({
      turn,
      error: levelError(rays, turn) ?? 1,
    });
  const lows = found.filter(
    ({ error }, index) =>
      error <= (found[index - 1]?.error ?? Infinity) &&
      error <= (found[index + 1]?.error ?? Infinity)
  );
  return lows.toSorted((a, b) => a.error - b.error).slice(0, 2);
};

/** Moves a camera so that the ends, lines and feet of its walls fit best. */
const refine = (scene: Scene, start: Placement): Placement => {
  const uprights = scene.photo.walls.flatMap(({ wall }) => wall.upright);
  const upright = (camera: PlanCamera) =>
    (3 *
      uprights.reduce(
        (sum, line) =>
          sum + capped((uprightError(camera, line) / 0.02) ** 2 / 2, 3),
        0
      )) /
    Math.max(1, uprights.length);
  const total = (camera: PlanCamera) => {
    const placed = judge(scene, camera);
    return { ...placed, cost: placed.cost + upright(camera) };
  };
  let best = total(start.camera);
  // A search along each measure in turn, with ever smaller steps.
  // The last two go around a point before the camera, which a move and a turn
  // one after the other would never find.
  let steps = [1.2, 1.2, 0.05, 0.03, 0.02, 0.15, 1, 1.5];
  const moved = (camera: PlanCamera, axis: number, by: number): PlanCamera => {
    const { eye, heading, pitch, roll, eyeHeight } = camera;
    const [ahead, side] = [
      [Math.sin(heading), -Math.cos(heading)],
      [Math.cos(heading), Math.sin(heading)],
    ] as const;
    if (axis < 2) {
      const way = axis === 0 ? ahead : side;
      return { ...camera, eye: [eye[0] + way[0] * by, eye[1] + way[1] * by] };
    }
    if (axis > 5) {
      const reach = axis === 6 ? 10 : 28;
      return {
        ...camera,
        eye: [eye[0] + side[0] * by, eye[1] + side[1] * by],
        heading: heading - by / reach,
      };
    }
    return {
      ...camera,
      heading: heading + (axis === 2 ? by : 0),
      pitch: pitch + (axis === 3 ? by : 0),
      roll: roll + (axis === 4 ? by : 0),
      eyeHeight: eyeHeight + (axis === 5 ? by : 0),
    };
  };
  for (let round = 0; round < 14; round += 1) {
    steps = steps.map((step, axis) => {
      for (const by of [step, -step]) {
        const next = total(moved(best.camera, axis, by));
        if (next.cost < best.cost) {
          best = next;
          return step * 1.3;
        }
      }
      return step * 0.5;
    });
  }
  return best;
};

export const keyOf = (assignment: Assignment) =>
  [...assignment]
    .map(([wall, faces]) => `${wall}:${faces.map(({ key }) => key).join('+')}`)
    .join(' ');

const DISTANCES = [2, 2.6, 3.4, 4.4, 5.6, 7, 9, 11.5, 14.5, 18, 22, 27, 33, 40];
const BESIDE = { meters: 13, step: 1.5 };
const FOLLOWED = 24;
/** A place that costs this much more than the best is not worth keeping. */
const WORSE = 25;
/** What counts for a place that agrees with the camera measured in step 7. */
const MEASURED = { meters: 4, turn: 0.15, worth: 8 };

/** The best places for a photo, each with other faces on its walls. */
export const placesFor = (
  scene: Scene,
  most: number,
  /** Cameras that were found in another way. */
  others: PlanCamera[] = []
): Placement[] => {
  const { photo, own } = scene;
  if (photo.walls.length === 0 || own.length === 0) return [];
  const larger = photo.walls.toSorted((a, b) => b.size - a.size).slice(0, 4);
  // The ways that the streets around the lot face.
  const ways: number[] = [];
  for (const { face } of scene.faces) {
    if (
      !face.street ||
      !own.some(
        ({ left }) =>
          Math.hypot(face.left[0] - left[0], face.left[1] - left[1]) < 35
      )
    )
      continue;
    const way = Math.atan2(-face.normal[0], face.normal[1]);
    if (!ways.some((other) => Math.abs(turned(way - other)) < 0.12))
      ways.push(way);
  }
  const first: Placement[] = [];
  for (const hold of holdsOf(photo)) {
    const seen = seenWalls(photo, hold);
    const levels = [
      photo.walls
        .filter(({ wall }) => wall.kind === 'front')
        .flatMap(({ wall }) => wall.level),
      ...larger.map(({ wall }) => wall.level),
    ].filter((lines) => lines.length > 0);
    const turns = levels.flatMap((lines) => turnsOf(hold, lines));
    const headings: number[] = [];
    for (const { turn } of turns)
      for (const way of ways) {
        const heading = turned(way - turn);
        if (!headings.some((other) => Math.abs(turned(other - heading)) < 0.05))
          headings.push(heading);
      }
    const arrow = rayOf(hold, [
      photo.arrow ?? GRID_WIDTH / 2,
      GRID_HEIGHT * 0.6,
    ]);
    for (const heading of headings) {
      const angle = heading + arrow.bearing;
      const ray: PlanPoint = [Math.sin(angle), -Math.cos(angle)];
      for (const face of own) {
        if (dot(ray, face.normal) > -0.05) continue;
        const along = directionOf(face);
        for (
          let at = -BESIDE.meters;
          at <= face.width + BESIDE.meters;
          at += BESIDE.step
        )
          for (const distance of DISTANCES)
            first.push(
              judge(
                scene,
                {
                  eye: [
                    face.left[0] + along[0] * at - ray[0] * distance,
                    face.left[1] + along[1] * at - ray[1] * distance,
                  ],
                  heading,
                  pitch: hold.pitch,
                  roll: hold.roll,
                  eyeHeight: 1.6,
                },
                seen
              )
            );
      }
    }
  }
  first.sort((a, b) => a.cost - b.cost);
  // Each other way to give the walls away is followed up once.
  const started = new Map<string, Placement[]>();
  let count = 0;
  for (const one of first) {
    if (count >= FOLLOWED) break;
    const key = keyOf(one.assignment);
    const same = started.get(key) ?? [];
    if (same.length >= 2) continue;
    started.set(key, [...same, one]);
    count += 1;
  }
  const isMeasured = ({ eye, heading }: PlanCamera) =>
    others.some(
      (other) =>
        Math.hypot(eye[0] - other.eye[0], eye[1] - other.eye[1]) <
          MEASURED.meters &&
        Math.abs(turned(heading - other.heading)) < MEASURED.turn
    );
  const best = new Map<string, Placement>();
  for (const one of [
    ...others.map((camera) => judge(scene, camera)),
    ...[...started.values()].flat(),
  ]) {
    const placed = refine(scene, one);
    if (isMeasured(placed.camera)) placed.cost -= MEASURED.worth;
    const key = keyOf(placed.assignment);
    if (placed.cost < (best.get(key)?.cost ?? Infinity)) best.set(key, placed);
  }
  const sorted = [...best.values()].toSorted((a, b) => a.cost - b.cost);
  return sorted
    .filter(({ cost }) => cost < sorted[0]!.cost + WORSE)
    .slice(0, most);
};
