import { buffer, convex, featureCollection, flatten, union } from '@turf/turf';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import { dot, inside, type PlanPoint } from './planMath.ts';

export type Shape = Feature<Polygon | MultiPolygon>;

const EARTH_METERS_PER_DEGREE = 111_320;
/** Joins lots across a yard or an alley, but not across a street. */
const SAME_BLOCK_GAP_METERS = 8;
/** How far a wall may turn from its street line and still face the street. */
const MAX_TURN_DEGREES = 25;
/** How far behind the street line a front may stand. */
const MAX_SETBACK_METERS = 5;
const MIN_FRONT_METERS = 2.5;

export const planProjection = ([lng0, lat0]: Position) => {
  const perLng = EARTH_METERS_PER_DEGREE * Math.cos((lat0! * Math.PI) / 180);
  return ([lng, lat]: Position): PlanPoint => [
    (lng! - lng0!) * perLng,
    (lat0! - lat!) * EARTH_METERS_PER_DEGREE,
  ];
};

/** The other way round: from metres back to a place on the map. */
export const planToMap =
  ([lng0, lat0]: Position) =>
  ([x, z]: PlanPoint): { lng: number; lat: number } => ({
    lng:
      lng0! + x / (EARTH_METERS_PER_DEGREE * Math.cos((lat0! * Math.PI) / 180)),
    lat: lat0! - z / EARTH_METERS_PER_DEGREE,
  });

export const polygonsOf = ({ geometry }: Shape): Position[][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

/** Groups lots that no street separates. */
export const splitByStreets = <T extends Shape>(lots: T[]): T[][] => {
  const grown = lots.map(
    (lot) =>
      buffer(lot, SAME_BLOCK_GAP_METERS / 2, { units: 'meters' }) as Shape
  );
  const parts = flatten(union(featureCollection(grown))!).features;
  return parts.map((part) => {
    const ring = part.geometry.coordinates[0]!;
    return lots.filter((lot) => inside(polygonsOf(lot)[0]![0]![0]!, ring));
  });
};

/**
 * One street side. `left` and `right` are as seen from the street, and
 * `normal` points out to the street.
 */
export type Side = { left: PlanPoint; right: PlanPoint; normal: PlanPoint };

const length = ([x, y]: PlanPoint) => Math.hypot(x, y);
const minus = (a: PlanPoint, b: PlanPoint): PlanPoint => [
  a[0] - b[0],
  a[1] - b[1],
];

/** The four street lines of a piece of the block, from its longest edges. */
export const findSides = (rings: PlanPoint[][]): Side[] => {
  const hull = convex(
    featureCollection(
      rings.flat().map((point) => ({
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'Point' as const, coordinates: point },
      }))
    )
  )!.geometry.coordinates[0] as PlanPoint[];
  const area = signedArea(hull);
  const edges = hull.slice(1).map((end, index) => {
    const start = hull[index]!;
    const along = minus(end, start);
    const size = length(along);
    const sign = Math.sign(area);
    const normal: PlanPoint = [
      (along[1] / size) * sign,
      (-along[0] / size) * sign,
    ];
    return { start, end, size, normal };
  });
  const cosTurn = Math.cos((MAX_TURN_DEGREES * Math.PI) / 180);
  const sides: Side[] = [];
  for (const edge of edges.toSorted((a, b) => b.size - a.size)) {
    const taken = sides.some(
      ({ normal }) => dot(normal, edge.normal) > cosTurn
    );
    if (taken || sides.length === 4) continue;
    const across: PlanPoint = [-edge.normal[1], edge.normal[0]].map(
      (value) => -value
    ) as PlanPoint;
    const positions = hull
      .filter(
        (point) =>
          Math.abs(dot(minus(point, edge.start), edge.normal)) <
          MAX_SETBACK_METERS
      )
      .map((point) => dot(minus(point, edge.start), across));
    const at = (position: number): PlanPoint => [
      edge.start[0] + across[0] * position,
      edge.start[1] + across[1] * position,
    ];
    sides.push({
      left: at(Math.min(...positions)),
      right: at(Math.max(...positions)),
      normal: edge.normal,
    });
  }
  return sides;
};

const signedArea = (ring: PlanPoint[]) =>
  ring
    .slice(1)
    .reduce(
      (sum, [x, y], index) => sum + ring[index]![0] * y - x * ring[index]![1],
      0
    ) / 2;

/** The part of a building that faces a street side, or null. */
export const findFront = (
  rings: PlanPoint[][],
  side: Side
): { left: PlanPoint; right: PlanPoint } | null => {
  const along = minus(side.right, side.left);
  const size = length(along);
  const across: PlanPoint = [along[0] / size, along[1] / size];
  const cosTurn = Math.cos((MAX_TURN_DEGREES * Math.PI) / 180);
  const spans: { from: number; to: number; depth: number }[] = [];
  for (const ring of rings) {
    for (const [index, end] of ring.slice(1).entries()) {
      const start = ring[index]!;
      const edge = minus(end, start);
      const edgeSize = length(edge);
      if (edgeSize === 0) continue;
      const depths = [start, end].map(
        (point) => -dot(minus(point, side.left), side.normal)
      );
      if (
        Math.abs(dot(edge, across)) / edgeSize < cosTurn ||
        Math.max(...depths) > MAX_SETBACK_METERS
      ) {
        continue;
      }
      const ends = [start, end].map((point) =>
        dot(minus(point, side.left), across)
      );
      spans.push({
        from: Math.min(...ends),
        to: Math.max(...ends),
        depth: (depths[0]! + depths[1]!) / 2,
      });
    }
  }
  if (spans.length === 0) return null;
  const from = Math.min(...spans.map((span) => span.from));
  const to = Math.max(...spans.map((span) => span.to));
  if (to - from < MIN_FRONT_METERS) return null;
  const longest = spans.toSorted((a, b) => b.to - b.from - (a.to - a.from))[0]!;
  const at = (position: number): PlanPoint => [
    side.left[0] + across[0] * position - side.normal[0] * longest.depth,
    side.left[1] + across[1] * position - side.normal[1] * longest.depth,
  ];
  return { left: at(from), right: at(to) };
};

export const distanceBetween = (a: PlanPoint, b: PlanPoint) =>
  length(minus(a, b));
