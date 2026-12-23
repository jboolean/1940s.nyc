import type { FrontLayout } from './frontLayout.ts';
import { kitLayout, pickBays } from './kitLayout.ts';
import type { Mass } from './masses.ts';
import { pickColors, type FrontColors } from './palette.ts';
import { pierLayout, pierReading } from './pier.ts';
import { inside, type PlanPoint } from './planMath.ts';
import type { Look, SceneFront, SceneMass, SceneStreet } from './scene.ts';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';
import { inventSign } from './shopNames.ts';
import { corridorOf } from './streetPlan.ts';

type Building = Reading['building'];

const MIN_FRONT_METERS = 4;
const STOREY_METERS = 3.4;
/** Share of invented buildings that take a detail of their own. */
const OWN_WINDOW_HEAD = 0.4;
const OWN_CORNICE = 0.4;
/** A wall is dressed if a street begins this near to it. */
const STREET_REACH_METERS = 4;
/** Party walls and walls on a yard have another building this near. */
const NEIGHBOUR_REACH_METERS = [1, 5, 9];
/** A shop wider than this is two shops. */
const SHOP_METERS = 9;

type Face = Pick<SceneFront, 'left' | 'right' | 'normal'> & { width: number };

/** Edges that turn less than this, in radians, are one wall. */
const STRAIGHT = 0.06;

/** Leaves out the points along a straight wall, which outlines have by dozens. */
const cornersOf = (ring: PlanPoint[]): PlanPoint[] => {
  const points = ring.slice(1);
  const corners = points.filter((point, index) => {
    const [before, after] = [
      points.at(index - 1)!,
      points[(index + 1) % points.length]!,
    ];
    const turn =
      Math.atan2(after[1] - point[1], after[0] - point[0]) -
      Math.atan2(point[1] - before[1], point[0] - before[0]);
    return Math.abs(Math.sin(turn)) > STRAIGHT || Math.cos(turn) < 0;
  });
  return [...corners, corners[0]!];
};

/** The walls of an outline that a person around the block can see. */
const openFaces = (
  ring: PlanPoint[],
  others: PlanPoint[][],
  roads: PlanPoint[][]
): Face[] => {
  const corners = cornersOf(ring);
  return corners.slice(1).flatMap((end, index) => {
    const start = corners[index]!;
    const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
    const width = Math.hypot(dx, dz);
    if (width < MIN_FRONT_METERS) return [];
    let normal: PlanPoint = [dz / width, -dx / width];
    const outside = (out: number): PlanPoint => [
      (start[0] + end[0]) / 2 + normal[0] * out,
      (start[1] + end[1]) / 2 + normal[1] * out,
    ];
    if (inside(outside(0.2), ring)) normal = [-normal[0], -normal[1]];
    const isHidden = NEIGHBOUR_REACH_METERS.some((out) =>
      others.some((other) => other !== ring && inside(outside(out), other))
    );
    const isOnStreet = roads.some((road) =>
      inside(outside(STREET_REACH_METERS), road)
    );
    // The block lies around zero, so a wall that looks that way may be seen
    // over a crossing.
    const looksBack = normal[0] * outside(0)[0] + normal[1] * outside(0)[1] < 0;
    if (isHidden || !(isOnStreet || looksBack)) return [];
    const startIsLeft = dx * normal[1] - dz * normal[0] > 0;
    return [
      {
        left: startIsLeft ? start : end,
        right: startIsLeft ? end : start,
        normal,
        width,
      },
    ];
  });
};

const pick = <T>(choices: T[], ...key: (string | number)[]) =>
  choices[Math.floor(seeded(...key) * choices.length)]!;

/** A house of its own, put together from what the block's photos show. */
const inventReading = (
  key: string,
  height: number,
  examples: Building[]
): Building => {
  const example = pick(examples, key);
  // One trait may come from another house, so that few are alike.
  const other = <T>(share: number, detail: string, own: T, theirs: T) =>
    seeded(key, detail) < share ? theirs : own;
  const heads = pick(examples, key, 'head').windowHead;
  const cornices = pick(examples, key, 'cornice from').cornice;
  // A far row that closes a view is told apart by its tones alone.
  const tone = key.includes('-cap-') && {
    wallLightness: {
      value: pick(['dark', 'mid', 'light'] as const, key, 'tone'),
      confidence: 'low' as const,
    },
  };
  return {
    ...example,
    ...tone,
    floors: {
      value: Math.max(1, Math.round((height - 1) / STOREY_METERS)),
      confidence: 'low',
    },
    bays: { value: null, confidence: 'not-visible' },
    windowHead: other(OWN_WINDOW_HEAD, 'head', example.windowHead, heads),
    cornice: other(OWN_CORNICE, 'cornice', example.cornice, cornices),
    signs: [],
  };
};

/**
 * Dresses a plain building in the manner of the block's photographed ones, or
 * as a pier shed. Everything here is invented, its signs included.
 */
export const dressMass = (
  { key, ring, height, isPier }: Mass,
  others: PlanPoint[][],
  examples: Building[],
  streets: SceneStreet[],
  lookOf: (reading: Building, colors: FrontColors) => Look
): SceneMass => {
  const roads = streets.map((street) => corridorOf(street, streets));
  const open = openFaces(ring, others, roads);
  // A shed's sides are over the water and need no front of their own.
  const faces = isPier
    ? open.filter(({ left, right, normal }) =>
        roads.some((road) =>
          inside(
            [
              (left[0] + right[0]) / 2 + normal[0] * STREET_REACH_METERS,
              (left[1] + right[1]) / 2 + normal[1] * STREET_REACH_METERS,
            ],
            road
          )
        )
      )
    : open;
  const isShed = height < 2 * STOREY_METERS && ring.length === 5;
  const reading: Building = isPier
    ? pierReading(examples[0]!, key)
    : {
        ...inventReading(key, height, examples),
        ...(isShed && { groundFloor: { value: 'garage', confidence: 'low' } }),
      };
  const realSigns = examples.flatMap(({ signs }) =>
    signs.map(({ text }) => text)
  );
  /** A way in for carts and trucks takes no barber's or laundry's sign. */
  const isGarage = reading.groundFloor.value === 'garage';
  const garageSign = () =>
    pick(
      ['GARAGE', 'AUTO REPAIRS', 'TRUCKING', 'STORAGE', '', ''],
      key,
      'sign'
    );
  const layoutFor = ({ width, left, right }: Face, id: string): FrontLayout => {
    if (isPier) {
      return pierLayout(width, height, id, (left[1] + right[1]) / 2);
    }
    const shops = Math.max(1, Math.round(width / SHOP_METERS));
    return kitLayout(
      {
        ...reading,
        signs: Array.from({ length: shops }, (_, shop) => ({
          text: isGarage
            ? garageSign()
            : inventSign(`${key}-${shop}`, realSigns),
          place: 'over-storefront' as const,
        })),
      },
      width,
      height,
      pickBays(null, width, key).count,
      true,
      id
    );
  };
  return {
    ring,
    height,
    look: {
      ...lookOf(reading, pickColors(reading, key).colors),
      ...(isPier && { isPier }),
    },
    fronts: faces.map(({ width, ...place }, index): SceneFront => {
      const id = `${key}-${index}`;
      return {
        id,
        street: null,
        ...place,
        layout: layoutFor({ ...place, width }, id),
        signBasis: 'invented',
        photo: null,
      };
    }),
  };
};
