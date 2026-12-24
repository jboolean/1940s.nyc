import type { Building } from './buildings.ts';
import type { OpenLot } from './corrections.ts';
import { directionOf, dot, type PlanPoint } from './planMath.ts';

const plus = (a: PlanPoint, b: PlanPoint, times = 1): PlanPoint => [
  a[0] + b[0] * times,
  a[1] + b[1] * times,
];

/**
 * The outline of what stands on an open corner lot, such as a filling station:
 * a shallow building along the two party lines, with the corner itself open to
 * both streets.
 */
export const openCornerLot = (
  { rings, fronts }: Building,
  { depth }: OpenLot
): PlanPoint[] => {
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
  return [start, rear, end, far, inner, near, start];
};
