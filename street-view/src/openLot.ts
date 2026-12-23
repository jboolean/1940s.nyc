import type { Building } from './buildings.ts';
import type { OpenLot } from './corrections.ts';
import { directionOf, dot, type PlanPoint } from './planMath.ts';

/** One face of the low building around an open lot. */
export type Wing = {
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
  street: null;
};

const plus = (a: PlanPoint, b: PlanPoint, times = 1): PlanPoint => [
  a[0] + b[0] * times,
  a[1] + b[1] * times,
];

const faceBetween = (left: PlanPoint, right: PlanPoint): Wing => {
  const [x, z] = directionOf({ left, right });
  return {
    left,
    right,
    normal: [-z, x],
    width: Math.hypot(right[0] - left[0], right[1] - left[1]),
    street: null,
  };
};

/**
 * An open corner lot, such as a filling station: a shallow building stands
 * along the two party lines, and the corner itself is open to both streets.
 */
export const openCornerLot = (
  { rings, fronts }: Building,
  { depth }: OpenLot
) => {
  const pairs = fronts.flatMap((a) =>
    fronts.flatMap((b) => {
      const apart = Math.hypot(a.right[0] - b.left[0], a.right[1] - b.left[1]);
      return a === b ? [] : [{ a, b, apart }];
    })
  );
  const corner = pairs.toSorted((p, q) => p.apart - q.apart)[0];
  if (!corner) throw new Error('An open lot needs fronts on two streets');
  // Seen from outside the corner, `first` ends and `last` begins there.
  const { a: first, b: last } = corner;
  const [start, end] = [first.left, last.right];
  const rear = rings
    .flat()
    .toSorted(
      (p, q) =>
        dot(p, plus(first.normal, last.normal)) -
        dot(q, plus(first.normal, last.normal))
    )[0]!;
  const near = plus(start, directionOf(first), depth);
  const far = plus(end, directionOf(last), -depth);
  const inner = plus(
    plus(rear, directionOf(first), depth),
    directionOf(last),
    -depth
  );
  const ring = [start, rear, end, far, inner, near, start];
  return {
    ring,
    /** As a person at the corner sees them. */
    wings: [faceBetween(near, inner), faceBetween(inner, far)] as const,
    /** The narrow ends on the two streets. */
    ends: [faceBetween(start, near), faceBetween(far, end)] as const,
  };
};
