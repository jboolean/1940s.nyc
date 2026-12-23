import type { PlanPoint } from './planMath.ts';

/** A known height of the ground, in metres. */
export type Height = { at: PlanPoint; height: number };

/** Past the known points the ground goes on level from here, in metres. */
const MARGIN = 40;

const bend = (squared: number) =>
  squared === 0 ? 0 : (squared * Math.log(squared)) / 2;

/** Solves a small set of linear equations. */
const solve = (rows: number[][]) => {
  const size = rows.length;
  for (let column = 0; column < size; column += 1) {
    const best = rows
      .slice(column)
      .reduce(
        (most, row, index) =>
          Math.abs(row[column]!) > Math.abs(rows[most]![column]!)
            ? column + index
            : most,
        column
      );
    [rows[column], rows[best]] = [rows[best]!, rows[column]!];
    const pivot = rows[column]!;
    for (const row of rows) {
      if (row === pivot) continue;
      const share = row[column]! / pivot[column]!;
      if (share === 0) continue;
      for (let at = column; at <= size; at += 1) row[at]! -= share * pivot[at]!;
    }
  }
  return rows.map((row, index) => row[size]! / row[index]!);
};

/**
 * The height of the ground anywhere, as a thin sheet bent to the known points
 * (a thin plate spline). `looseness` lets it pass by points that disagree with
 * their neighbours; at 0 it goes through every one.
 */
export const groundThrough = (points: Height[], looseness: number) => {
  if (points.length < 3) throw new Error('The ground needs three heights');
  // In units of 100 m, or the numbers get too far apart to solve well.
  const spots = points.map(({ at }) => at.map((value) => value / 100));
  const rows = [
    ...spots.map(([x, z], index) => [
      ...spots.map(
        ([ox, oz], other) =>
          bend((x! - ox!) ** 2 + (z! - oz!) ** 2) +
          (index === other ? looseness : 0)
      ),
      1,
      x!,
      z!,
      points[index]!.height,
    ]),
    [...spots.map(() => 1), 0, 0, 0, 0],
    [...spots.map(([x]) => x!), 0, 0, 0, 0],
    [...spots.map(([, z]) => z!), 0, 0, 0, 0],
  ];
  const weights = solve(rows);
  const [base, east, south] = weights.slice(-3);
  const limits = [0, 1].map((axis) => {
    const values = points.map(({ at }) => at[axis]!);
    return [Math.min(...values) - MARGIN, Math.max(...values) + MARGIN];
  });
  return ([px, pz]: PlanPoint) => {
    const [x, z] = [px, pz].map(
      (value, axis) =>
        Math.min(limits[axis]![1]!, Math.max(limits[axis]![0]!, value)) / 100
    );
    return spots.reduce(
      (sum, [ox, oz], index) =>
        sum + weights[index]! * bend((x! - ox!) ** 2 + (z! - oz!) ** 2),
      base! + east! * x! + south! * z!
    );
  };
};

/**
 * The ground of a scene, from its grid of heights: smooth enough between the
 * grid's lines, and quick, since every corner that is drawn asks for it.
 */
export type GroundGrid = {
  /** The corner with the least x and z, and metres between lines. */
  from: PlanPoint;
  step: number;
  /** Metres, row after row from north to south. */
  rows: number[][];
};

export const heightOn = ({ from, step, rows }: GroundGrid) => {
  const [across, down] = [rows[0]!.length - 1, rows.length - 1];
  return (x: number, z: number) => {
    const u = Math.min(across, Math.max(0, (x - from[0]) / step));
    const v = Math.min(down, Math.max(0, (z - from[1]) / step));
    const [i, j] = [
      Math.min(across - 1, Math.floor(u)),
      Math.min(down - 1, Math.floor(v)),
    ];
    const [s, t] = [u - i, v - j];
    const [upper, lower] = [rows[j]!, rows[j + 1]!];
    return (
      (upper[i]! * (1 - s) + upper[i + 1]! * s) * (1 - t) +
      (lower[i]! * (1 - s) + lower[i + 1]! * s) * t
    );
  };
};

type Edge = { left: PlanPoint; right: PlanPoint; street: unknown };

/**
 * Where a building's foot stands: at the ground before its street fronts, the
 * widest counting most. One without a front stands at the middle of its plan.
 */
export const baseOf = (
  heightAt: (x: number, z: number) => number,
  fronts: Edge[],
  rings: PlanPoint[][]
) => {
  const spots = fronts
    .filter(({ street }) => street)
    .map(({ left, right }) => ({
      weight: Math.hypot(right[0] - left[0], right[1] - left[1]),
      height: heightAt((left[0] + right[0]) / 2, (left[1] + right[1]) / 2),
    }));
  const all =
    spots.length > 0
      ? spots
      : rings.flat().map(([x, z]) => ({ weight: 1, height: heightAt(x, z) }));
  const whole = all.reduce((sum, { weight }) => sum + weight, 0);
  return (
    all.reduce((sum, { weight, height }) => sum + weight * height, 0) / whole
  );
};
