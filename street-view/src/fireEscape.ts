import type { FrontLayout } from './frontLayout.ts';

/** Platforms are this deep, with a rail this high. */
export const PLATFORM = { depth: 0.95, rail: 0.9 };
/** The stairs between platforms run between these distances from the wall. */
export const STAIRS = { near: 0.32, far: 0.82 };
const MIN_LEVEL_METERS = 2.8;
const BESIDE_WINDOW_METERS = 0.35;
/** The marked box may end a little above its lowest platform. */
const BELOW_BOX_METERS = 0.6;
const EDGE_METERS = 0.05;
const STAIR_END_METERS = 0.45;
const STAIR_SLOPE = 0.7;

type Flight = { from: number; to: number; top: number; bottom: number };
export type FireEscape = {
  left: number;
  right: number;
  /** Heights of the platforms, from the top one down. */
  levels: number[];
  flights: Flight[];
};

/** No platform runs along more of a front than this. */
const MAX_SPAN_METERS = 6.5;

/**
 * A box that is wider holds two fire escapes, of which the one at the edge is
 * mostly the neighbour's.
 */
const oneOf = (columns: [number, number][], width: number) => {
  let kept = columns;
  while (kept.length > 1 && kept.at(-1)![1] - kept[0]![0] > MAX_SPAN_METERS) {
    const atLeft = kept[0]![0] < width - kept.at(-1)![1];
    kept = atLeft ? kept.slice(1) : kept.slice(0, -1);
  }
  return kept;
};

/** A fire escape laid out from the window columns and floors it serves. */
export const fireEscapeOf = (layout: FrontLayout): FireEscape | null => {
  if (!layout.fireEscape) return null;
  const { box, platforms } = layout.fireEscape;
  const [, , width, height] = layout.wall;
  const served = oneOf(
    layout.columns.filter(
      ([a, b]) => (a + b) / 2 > box[0] && (a + b) / 2 < box[2]
    ),
    width
  );
  const left = served[0] ? served[0][0] - BESIDE_WINDOW_METERS : box[0];
  const right = served.at(-1)
    ? served.at(-1)![1] + BESIDE_WINDOW_METERS
    : box[2];
  const sills = layout.rows
    .filter(([, sill]) => sill > box[1] && sill < box[3] + BELOW_BOX_METERS)
    .map(([, sill]) => height - sill - 0.12);
  const levels = (sills.length > 0 ? sills : platforms.map((y) => height - y))
    .filter((level) => level > MIN_LEVEL_METERS)
    .toSorted((a, b) => b - a);
  const ends = {
    left: Math.max(EDGE_METERS, left),
    right: Math.min(width - EDGE_METERS, right),
  };
  const flights = levels.slice(1).map((bottom, index): Flight => {
    const top = levels[index]!;
    const leansLeft = index % 2 === 0;
    const from = leansLeft
      ? ends.right - STAIR_END_METERS
      : ends.left + STAIR_END_METERS;
    const reach = Math.min(
      ends.right - ends.left - 2 * STAIR_END_METERS,
      (top - bottom) * STAIR_SLOPE
    );
    return { from, to: from + (leansLeft ? -reach : reach), top, bottom };
  });
  return { ...ends, levels, flights };
};
