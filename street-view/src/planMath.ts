/** Metres east and south of the block's middle. */
export type PlanPoint = [number, number];

export const dot = (a: PlanPoint, b: PlanPoint) => a[0] * b[0] + a[1] * b[1];

export const inside = ([x, y]: number[], ring: number[][]) => {
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > y! !== yj > y! && x! < ((xj - xi) * (y! - yi)) / (yj - yi) + xi) {
      within = !within;
    }
  }
  return within;
};

/** The way a front or street line runs, from its left end to its right. */
export const directionOf = ({
  left,
  right,
}: {
  left: PlanPoint;
  right: PlanPoint;
}): PlanPoint => {
  const [dx, dz] = [right[0] - left[0], right[1] - left[1]];
  const size = Math.hypot(dx, dz);
  return [dx / size, dz / size];
};
