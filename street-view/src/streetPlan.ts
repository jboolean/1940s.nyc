import { dot, type PlanPoint } from './planMath.ts';
import type { Scene, SceneStreet } from './scene.ts';

const SAME_CORNER_METERS = 1.5;
const USUAL_CROSSING_METERS = 18;
const RIVER_SLANT_METERS = 8;
/**
 * How far behind a front its body closes it. Fronts are straight, outlines
 * jog, so a front can stand this far before its building.
 */
export const FRONT_DEPTH = 1.4;

/** Whether the far side of a street is the river's, with its pier sheds. */
export const facesRiver = (street: SceneStreet) =>
  (street as SceneStreet & { facing?: string }).facing === 'pier';

/** Two sides whose normals agree this well run along one line. */
const SAME_WAY = 0.9;

const isNear = (a: PlanPoint, b: PlanPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) < SAME_CORNER_METERS;

/** The width of the street that crosses at one end of this one. */
export const crossingWidth = (
  street: SceneStreet,
  streets: SceneStreet[],
  end: 'left' | 'right'
) =>
  streets.find(
    (other) =>
      other !== street &&
      (isNear(other.left, street[end]) || isNear(other.right, street[end]))
  )?.width ?? USUAL_CROSSING_METERS;

/** Street axes: metres along from the left corner, and out from the lots. */
export const streetAxes = ({ left, right, normal }: SceneStreet) => {
  const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const along: PlanPoint = [
    (right[0] - left[0]) / length,
    (right[1] - left[1]) / length,
  ];
  return {
    length,
    along,
    at: (across: number, out: number): PlanPoint => [
      left[0] + along[0] * across + normal[0] * out,
      left[1] + along[1] * across + normal[1] * out,
    ],
  };
};

/** How far the view down a street runs on past its corner. */
export const BEYOND = { reach: 105, capGap: 12 };

/**
 * How far a street is drawn past one end of this side of it. Where the next
 * part of the block has a side on the same line, it stops there, so that one
 * part never lays its road or houses over the other.
 */
export const streetReach = (
  street: SceneStreet,
  streets: SceneStreet[],
  end: 'left' | 'right'
): { meters: number; isOpen: boolean } => {
  const { along, length } = streetAxes(street);
  const way = end === 'right' ? 1 : -1;
  const corner = street[end];
  // A street that runs down to the river stops at the pier line.
  const river = streets.find(
    (other) =>
      facesRiver(other) &&
      (isNear(other.left, corner) || isNear(other.right, corner))
  );
  if (river && !facesRiver(street)) {
    // Streets meet the river at a slant, so it stops a little short of it.
    return { meters: river.width - RIVER_SLANT_METERS, isOpen: false };
  }
  const gaps = streets.flatMap((other) => {
    if (
      other === street ||
      other.name !== street.name ||
      dot(other.normal, street.normal) < SAME_WAY
    ) {
      return [];
    }
    const gap = Math.min(
      ...[other.left, other.right].map(
        (point) =>
          way * dot([point[0] - corner[0], point[1] - corner[1]], along)
      )
    );
    return gap > -length / 2 ? [Math.max(0, gap)] : [];
  });
  return gaps.length > 0
    ? { meters: Math.min(...gaps), isOpen: false }
    : {
        meters:
          crossingWidth(street, streets, end) + BEYOND.reach + BEYOND.capGap,
        isOpen: true,
      };
};

/**
 * The open ground of one side of a street, from the lots to the far building
 * line, as far as it is drawn. `inset` takes something off both building lines,
 * since neither the lines nor the outlines are exact.
 */
export const corridorOf = (
  street: SceneStreet,
  streets: SceneStreet[],
  inset = 0
): PlanPoint[] => {
  const { length, at } = streetAxes(street);
  const from = -streetReach(street, streets, 'left').meters;
  const to = length + streetReach(street, streets, 'right').meters;
  const far = street.width - inset;
  return [at(from, inset), at(to, inset), at(to, far), at(from, far)];
};

const signedArea = (ring: PlanPoint[]) =>
  ring.reduce((sum, [x, z], index) => {
    const [px, pz] = ring.at(index - 1)!;
    return sum + px * z - x * pz;
  }, 0) / 2;

/** The area of a ring that lies inside a convex outline, in square metres. */
export const overlapArea = (ring: PlanPoint[], outline: PlanPoint[]) => {
  const turn = Math.sign(signedArea(outline));
  let cut = ring.slice(1);
  for (const [index, end] of outline.entries()) {
    const start = outline.at(index - 1)!;
    const side = ([x, z]: PlanPoint) =>
      turn *
      ((end[0] - start[0]) * (z - start[1]) -
        (end[1] - start[1]) * (x - start[0]));
    cut = cut.flatMap((point, corner) => {
      const before = cut.at(corner - 1)!;
      const [a, b] = [side(before), side(point)];
      const crossing: PlanPoint[] =
        a >= 0 === b >= 0
          ? []
          : [
              [
                before[0] + ((point[0] - before[0]) * a) / (a - b),
                before[1] + ((point[1] - before[1]) * a) / (a - b),
              ],
            ];
      return b >= 0 ? [...crossing, point] : crossing;
    });
  }
  return Math.abs(signedArea(cut));
};

/** A wider space between two fronts may be a real alley or yard. */
const SLIT = { least: 0.05, most: 1.2, step: 2.5, inside: 0.6 };

export type Slit = { from: PlanPoint; to: PlanPoint; height: number };

/**
 * The narrow slots between neighbouring fronts, where outlines miss each other
 * and sky shows through. Each gets a wall set a little inside it.
 */
export const findSlits = ({ buildings, masses }: Scene): Slit[] => {
  const fronts = [
    ...buildings.flatMap(({ fronts: own, height }) =>
      own.map((front) => ({ ...front, height }))
    ),
    ...masses.flatMap(({ fronts: own, height }) =>
      own.map((front) => ({ ...front, height }))
    ),
  ].filter(({ street }) => street);
  return fronts.flatMap((a) => {
    const size = Math.hypot(a.right[0] - a.left[0], a.right[1] - a.left[1]);
    const along: PlanPoint = [
      (a.right[0] - a.left[0]) / size,
      (a.right[1] - a.left[1]) / size,
    ];
    return fronts.flatMap((b): Slit[] => {
      if (a === b || b.street !== a.street) return [];
      if (dot(a.normal, b.normal) < SAME_WAY) return [];
      const to: PlanPoint = [b.left[0] - a.right[0], b.left[1] - a.right[1]];
      const [gap, out] = [dot(to, along), dot(to, a.normal)];
      if (gap < SLIT.least || gap > SLIT.most || Math.abs(out) > SLIT.step) {
        return [];
      }
      // Behind whichever of the two stands further back, and into both.
      const deep = Math.min(0, out) - SLIT.inside;
      const at = (across: number): PlanPoint => [
        a.right[0] + along[0] * across + a.normal[0] * deep,
        a.right[1] + along[1] * across + a.normal[1] * deep,
      ];
      return [
        {
          from: at(-0.3),
          to: at(gap + 0.3),
          height: Math.min(a.height, b.height),
        },
      ];
    });
  });
};

/**
 * The street in whose road a point lies, if any. A road runs on through its
 * crossings, so a thing at a corner can stand in the road of the other street.
 */
export const roadAt = (at: PlanPoint, streets: SceneStreet[]) =>
  streets.find((street) => {
    const { along, length } = streetAxes(street);
    const from: PlanPoint = [at[0] - street.left[0], at[1] - street.left[1]];
    const [across, out] = [dot(from, along), dot(from, street.normal)];
    return (
      across > -streetReach(street, streets, 'left').meters &&
      across < length + streetReach(street, streets, 'right').meters &&
      out > street.sidewalk + 0.1 &&
      out < street.width - street.sidewalk - 0.1
    );
  });
