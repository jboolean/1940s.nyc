import { frontsLeft, stepAreas } from '../src/houses.ts';
import { directionOf, dot, inside, type PlanPoint } from '../src/planMath.ts';
import type { Scene, SceneBuilding } from '../src/scene.ts';
import { FENCE, stoopOf } from '../src/stoop.ts';
import { facesRiver, streetAxes } from '../src/streetPlan.ts';

const SPACING = 10;
/** Far enough back to see a whole front, as the photographers stood. */
const VIEWING_DISTANCE = 13;
const FROM_FAR_WALL = 3;
const MIN_APART = 4.5;
const BODY = 0.5;
/** Points to stand on keep this far from every wall. */
const CLEAR = 2.5;
const EYE = 1.6;
const MAX_LOOK_UP = 5.5;

const ringsAround = (reach: number) =>
  Array.from({ length: 12 }, (_, index) => {
    const angle = (index * Math.PI) / 6;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  });

/** Everything that a person cannot stand in, stoops and fences included. */
export const solidsOf = ({ buildings, masses }: Scene): PlanPoint[][] => [
  ...buildings.flatMap(({ rings }) => rings),
  ...masses.map(({ ring }) => ring),
  ...buildings.flatMap(({ house }) => (house ? stepAreas(house) : [])),
  ...buildings
    .flatMap((building) =>
      frontsLeft(building).map((front) => ({ front, look: building.look }))
    )
    .flatMap(({ front, look }) => {
      const stoop = stoopOf((front.photo ?? front).layout);
      const { wall } = front.layout;
      const along = directionOf(front);
      const at = (across: number, out: number): PlanPoint => [
        front.left[0] + along[0] * across + front.normal[0] * out,
        front.left[1] + along[1] * across + front.normal[1] * out,
      ];
      const area = (from: number, to: number, out: number) => [
        at(from, 0),
        at(to, 0),
        at(to, out),
        at(from, out),
      ];
      return [
        ...(stoop ? [area(stoop.left, stoop.right, stoop.out)] : []),
        ...(look.fence && front.street ? [area(0, wall[2], FENCE.out)] : []),
      ];
    }),
];

/** The box round each outline, so that most are passed over at once. */
const boxes = new WeakMap<PlanPoint[], [number, number, number, number]>();
const boxOf = (ring: PlanPoint[]) => {
  let box = boxes.get(ring);
  if (!box) {
    const [xs, zs] = [0, 1].map((axis) => ring.map((point) => point[axis]!));
    box = [
      Math.min(...xs!),
      Math.min(...zs!),
      Math.max(...xs!),
      Math.max(...zs!),
    ];
    boxes.set(ring, box);
  }
  return box;
};

export const isClear = (
  solids: PlanPoint[][],
  [x, z]: PlanPoint,
  reach: number
) => {
  const near = solids.filter((ring) => {
    const [left, top, right, bottom] = boxOf(ring);
    return (
      x + reach >= left &&
      x - reach <= right &&
      z + reach >= top &&
      z - reach <= bottom
    );
  });
  return [[0, 0] as const, ...ringsAround(reach)].every(([dx, dz]) =>
    near.every((ring) => !inside([x + dx, z + dz], ring))
  );
};

/** Where to stand, and which way to look, to see a building's front. */
export const viewOf = (
  scene: Scene,
  building: SceneBuilding
): NonNullable<SceneBuilding['camera']> => {
  const front =
    building.fronts.find(({ photo }) => photo) ?? building.fronts[0]!;
  const street = scene.streets.find(
    ({ name, normal }) =>
      name === front.street && Math.abs(dot(normal, front.normal)) > 0.7
  );
  const middle: PlanPoint = [
    (front.left[0] + front.right[0]) / 2,
    (front.left[1] + front.right[1]) / 2,
  ];
  const solids = solidsOf(scene);
  const farthest = Math.min(
    VIEWING_DISTANCE,
    (street?.width ?? VIEWING_DISTANCE) - FROM_FAR_WALL
  );
  const ahead = (out: number): PlanPoint => [
    middle[0] + front.normal[0] * out,
    middle[1] + front.normal[1] * out,
  ];
  const own = building.camera?.position;
  const options: PlanPoint[] = [
    ...(own ? [[own[0], own[2]] as PlanPoint] : []),
    ...Array.from({ length: 5 }, (_, index) => ahead(farthest - index)),
  ];
  const [x, z] =
    options.find((point) => isClear(solids, point, CLEAR)) ?? ahead(farthest);
  const up = Math.min(building.height / 2, MAX_LOOK_UP);
  return {
    position: [x, EYE, z],
    direction: [middle[0] - x, up - EYE, middle[1] - z],
  };
};

/** Points to step between: every photographer's position, then the gaps. */
export const findPlaces = (scene: Scene) => {
  const { buildings, streets } = scene;
  const solids = solidsOf(scene);
  const places: PlanPoint[] = [];
  // A photographer may have stood further off than a walker can go.
  const canStand = makeGround(scene);
  const add = (point: PlanPoint) => {
    const near = places.some(
      ([x, z]) => Math.hypot(x - point[0], z - point[1]) < MIN_APART
    );
    if (!near && isClear(solids, point, CLEAR) && canStand(point)) {
      places.push(point);
    }
  };
  for (const { camera } of buildings) {
    if (camera) add([camera.position[0], camera.position[2]]);
  }
  for (const street of streets) {
    const { length, at } = streetAxes(street);
    const { width, sidewalk } = street;
    const out = Math.min(VIEWING_DISTANCE, width - sidewalk - 1);
    const count = Math.round((length + 2 * out) / SPACING);
    for (let index = 0; index <= count; index += 1) {
      add(at(-out + ((length + 2 * out) * index) / count, out));
    }
  }
  return places;
};

/** Whether a walker may stand here. */
export const makeGround = (scene: Scene) => {
  const solids = solidsOf(scene);
  const EDGE = 30;
  const points = scene.streets.flatMap(({ left, right }) => [left, right]);
  const bounds = [0, 1].map((axis) => ({
    min: Math.min(...points.map((point) => point[axis]!)) - EDGE,
    max: Math.max(...points.map((point) => point[axis]!)) + EDGE,
  }));
  /** Past the pier line is water, between the sheds too. */
  const rivers = scene.streets.filter(facesRiver).map((street) => ({
    street,
    ...streetAxes(street),
  }));
  const isWet = ([x, z]: PlanPoint) =>
    rivers.some(({ street, along, length }) => {
      const [dx, dz] = [x - street.left[0], z - street.left[1]];
      const across = dx * along[0] + dz * along[1];
      const out = dx * street.normal[0] + dz * street.normal[1];
      return (
        across > -90 && across < length + 90 && out > street.width - BODY / 2
      );
    });
  return ([x, z]: PlanPoint) =>
    !isWet([x, z]) &&
    x > bounds[0]!.min &&
    x < bounds[0]!.max &&
    z > bounds[1]!.min &&
    z < bounds[1]!.max &&
    isClear(solids, [x, z], BODY);
};
