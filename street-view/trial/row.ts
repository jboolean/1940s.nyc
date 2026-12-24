/**
 * For a stretch of a row: every photo's camera is solved once, with points of
 * several houses on one line along the row. Also the walls every house has.
 */
import { Shape, ShapeGeometry } from 'three';
import { block, type maker, points, type Spot } from './parts.ts';
import type { Pair, Photo } from './projector.ts';

export type Outline = [number, number][];

/** A point of the model (or of the row's line) and where a photo shows it. */
export const at = (
  x: number,
  y: number,
  z: number,
  u: number,
  v: number
): Pair => ({ at: [x, y, z], seen: [u, v] });

export const row = <Name extends string, Lot extends number>(
  /** Left foot of each lot along the line: x runs right. */
  lots: Record<Lot, number>,
  photos: Record<Name, Photo>,
  /** What stands before the houses, and the sky: once for each photo. */
  masks: Partial<Record<Name, Outline[]>> = {}
) => ({
  /** A solved photo, as one house sees it: its own left foot at 0. */
  shot: (name: Name, lot: Lot, more: Outline[] = []): Photo => {
    const { id, pairs, start } = photos[name];
    const left = lots[lot];
    return {
      id,
      start: [start[0] - left, start[1], start[2]],
      pairs: pairs.map(({ at: [x, y, z], seen }) => ({
        at: [x - left, y, z],
        seen,
      })),
      masks: [...(masks[name] ?? []), ...more],
    };
  },
  /** A photo solved on one house's own features: already in its frame. */
  own: (name: Name): Photo => ({ ...photos[name], masks: masks[name] ?? [] }),
});

type House = ReturnType<typeof maker>;

/** Side walls, back and flat roof. */
export const body = (
  { add, box }: House,
  width: number,
  top: number,
  depth = 10
) => {
  const side = { hidden: true, tint: 80 };
  for (const x of [0, width]) {
    const part = new ShapeGeometry(
      new Shape(points(block([0, depth], [0, top])))
    );
    part.rotateY(x ? Math.PI / 2 : -Math.PI / 2);
    part.translate(x, 0, x ? 0 : -depth);
    add(part, side);
  }
  box([0, width], [top - 0.1, top], [-depth, -0.7], { hidden: true, tint: 60 });
  box([0, width], [0, top], [-depth, 0.01 - depth], side);
};

/** A string course across the front. */
export const course = (
  { run }: House,
  x: Spot,
  y: number,
  out = 0.12,
  tint = 66
) =>
  run(
    [
      [0, y - 0.2],
      [out * 0.5, y - 0.17],
      [out * 0.65, y - 0.07],
      [out, y - 0.05],
      [out, y],
      [0, y + 0.03],
    ],
    x,
    { tint }
  );
