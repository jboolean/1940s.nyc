import type { FrontLayout } from './frontLayout.ts';

/** Platforms are this deep, with a rail this high. */
export const PLATFORM = { depth: 0.95, rail: 0.9 };
/** The stairs between platforms run between these distances from the wall. */
export const STAIRS = { near: 0.32, far: 0.82 };
const MIN_LEVEL_METERS = 2.8;
const BESIDE_WINDOW_METERS = 0.35;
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

/** A fire escape laid out from the window columns and floors it serves. */
export const fireEscapeOf = (layout: FrontLayout): FireEscape | null => {
  if (!layout.fireEscape) return null;
  const { box, platforms } = layout.fireEscape;
  const [, , width, height] = layout.wall;
  const served = layout.columns.filter(
    ([a, b]) => (a + b) / 2 > box[0] && (a + b) / 2 < box[2]
  );
  const left = served[0] ? served[0][0] - BESIDE_WINDOW_METERS : box[0];
  const right = served.at(-1)
    ? served.at(-1)![1] + BESIDE_WINDOW_METERS
    : box[2];
  const sills = layout.rows.map(([, bottom]) => height - bottom - 0.12);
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
