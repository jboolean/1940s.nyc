import type { HouseFacts } from './houseFile.ts';
import { directionOf, dot, type PlanPoint } from './planMath.ts';
import type { Scene, SceneBuilding } from './scene.ts';

/** A line of data/block-N/houses.json. */
export type HouseEntry = {
  /** A folder of trial/, baked with trial/bake.ts. */
  model: string;
  /**
   * The fronts that it takes the place of. The model's own front goes to the
   * first; a corner building has its other front here too.
   */
  fronts: string[];
  /** Metres to its roof, where the map's height is known wrong. */
  height?: number;
};

/** A building modelled from its photo, at its place on the map. */
export type House = {
  facts: HouseFacts;
  fronts: string[];
  left: PlanPoint;
  along: PlanPoint;
  normal: PlanPoint;
  /** What its width and height are multiplied by to fit the map. */
  fit: { across: number; up: number };
  /**
   * Steps reach out this far, and are drawn together if the sidewalk of the
   * map has no room for them: from the first of these metres on, by a share.
   */
  steps: { from: number; share: number };
};

/** What stands within this of the wall keeps its depth. */
const NEAR_WALL = 0.6;
/** Above this nobody walks, so a cornice or a marquee keeps its depth. */
const STEPS_HIGH = 4;
/** What a walker needs of the sidewalk. */
const PASSAGE = 1;

/** Where a point of the model comes to stand, before the ground lifts it. */
export const placed = (
  { left, along, normal, fit, steps }: House,
  [x, y, z]: readonly [number, number, number]
): [number, number, number] => {
  const isStep = y < STEPS_HIGH && z > steps.from;
  const out = isStep ? steps.from + (z - steps.from) * steps.share : z;
  const across = x * fit.across;
  return [
    left[0] + along[0] * across + normal[0] * out,
    y * fit.up,
    left[1] + along[1] * across + normal[1] * out,
  ];
};

/** The ground that its steps and railings take, as outlines on the map. */
export const stepAreas = (house: House): PlanPoint[][] =>
  house.facts.steps.map(([left, right, out]) =>
    (
      [
        [left, 0],
        [right, 0],
        [right, out],
        [left, out],
      ] as const
    ).map(([x, z]): PlanPoint => {
      const [east, , south] = placed(house, [x, 0, z]);
      return [east, south];
    })
  );

/** The part of an outline that lies further than this behind a front. */
const behind = (
  ring: PlanPoint[],
  left: PlanPoint,
  normal: PlanPoint,
  deep: number
) => {
  const over = ([x, z]: PlanPoint) =>
    dot([x - left[0], z - left[1]], normal) + deep;
  const kept = ring.slice(1).flatMap((end, index): PlanPoint[] => {
    const start = ring[index]!;
    const [a, b] = [over(start), over(end)];
    const share = a / (a - b);
    return [
      ...(a <= 0 ? [start] : []),
      ...(a * b < 0
        ? [
            [
              start[0] + (end[0] - start[0]) * share,
              start[1] + (end[1] - start[1]) * share,
            ] as PlanPoint,
          ]
        : []),
    ];
  });
  return kept.length < 3 ? null : [...kept, kept[0]!];
};

/** What the map's own building still has to build behind the model. */
export const bodyBehind = (
  { facts, fit, left, normal }: House,
  rings: PlanPoint[][]
) => ({
  height: facts.roof * fit.up,
  rings: facts.isWhole
    ? []
    : rings.flatMap((ring) => {
        const rest = behind(ring, left, normal, facts.deep);
        return rest ? [rest] : [];
      }),
});

const houseAt = (
  { streets }: Scene,
  building: SceneBuilding,
  { fronts, height }: HouseEntry,
  facts: HouseFacts
): House => {
  const front = building.fronts.find(({ id }) => id === fronts[0])!;
  const { left, right } = front;
  const along = directionOf(front);
  // Square to the wall itself, which the street's normal is not quite.
  const side = Math.sign(
    along[0] * front.normal[1] - along[1] * front.normal[0]
  );
  const normal: PlanPoint = [-along[1] * side, along[0] * side];
  const width = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const street = streets.find(
    (each) =>
      each.name === front.street && Math.abs(dot(each.normal, normal)) > 0.7
  );
  const room = Math.max(NEAR_WALL, (street?.sidewalk ?? Infinity) - PASSAGE);
  const reach = Math.max(0, ...facts.steps.map(([, , out]) => out));
  return {
    facts,
    fronts,
    left,
    along,
    normal,
    fit: {
      across: width / facts.width,
      up: (height ?? building.height) / facts.roof,
    },
    steps: {
      from: NEAR_WALL,
      share: reach > room ? (room - NEAR_WALL) / (reach - NEAR_WALL) : 1,
    },
  };
};

/**
 * Puts the models of a block at their places. A model whose file has not been
 * baked on this machine is left out, and the old front stays.
 */
export const withHouses = (
  scene: Scene,
  entries: HouseEntry[],
  facts: Map<string, HouseFacts>
): Scene => ({
  ...scene,
  buildings: scene.buildings.map((building) => {
    const entry = entries.find(({ fronts }) =>
      building.fronts.some(({ id }) => id === fronts[0])
    );
    const known = entry && facts.get(entry.model);
    if (!known) return building;
    const house = houseAt(scene, building, entry, known);
    return { ...building, height: known.roof * house.fit.up, house };
  }),
});

/**
 * The fronts that no model has taken the place of. A drawn blank side wall
 * goes too: its thickness would stand out through the model's front, and what
 * is left of the body behind has plain walls of its own.
 */
export const frontsLeft = ({ fronts, house }: SceneBuilding) =>
  house
    ? fronts.filter(
        ({ id, street, photo }) =>
          !house.fronts.includes(id) && (street !== null || photo)
      )
    : fronts;
