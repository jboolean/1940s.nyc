import type { PlanPoint } from './planMath.ts';
import type { SceneStreet } from './scene.ts';

const SAME_CORNER_METERS = 1.5;
const USUAL_CROSSING_METERS = 18;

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
