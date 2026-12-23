/**
 * Checks the built scenes without a browser.
 * Usage: node src/check-scene.ts [block ...]
 * Prints what is wrong and exits 1.
 */
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { findPlaces, isClear, makeGround, solidsOf } from '../viewer/places.ts';
import { readJson } from './block.ts';
import { blockDir, sceneFile } from './paths.ts';
import { dot, inside, type PlanPoint } from './planMath.ts';
import type { Scene } from './scene.ts';
import { corridorOf, overlapArea, streetAxes } from './streetPlan.ts';

/** Outlines and street lines are each about this exact. */
const SLACK_METERS = 1;
/** Less than this over a street line is a sliver of a corner. */
const SLACK_AREA = 2;
/** The room a person needs, as when walking. */
const BODY = 0.5;
const CELL = 0.5;
/** These lie on the road by nature, or were parked in it. */
const IN_ROAD = ['manhole', 'grate', 'car', 'taxi', 'truck', 'bus'];

const spot = ([x, z]: number[]) => `${x!.toFixed(1)},${z!.toFixed(1)}`;

const middleOf = (ring: PlanPoint[]) =>
  [0, 1].map(
    (axis) =>
      ring.slice(1).reduce((sum, point) => sum + point[axis]!, 0) /
      (ring.length - 1)
  );

/** No building stands on a road or a sidewalk. */
const checkRoads = ({ streets, buildings, masses }: Scene) => {
  const solids = [
    ...buildings.flatMap(({ block, lots, rings }) =>
      rings.map((ring) => ({ name: `building ${block} lot ${lots[0]}`, ring }))
    ),
    ...masses.map(({ ring }) => ({ name: 'mass', ring })),
  ];
  const roads = streets.map((street) => ({
    street,
    outline: corridorOf(street, streets, SLACK_METERS),
  }));
  return solids.flatMap(({ name, ring }) => {
    const hit = roads.find(
      ({ outline }) => overlapArea(ring, outline) > SLACK_AREA
    );
    return hit
      ? [
          `${name} at ${spot(middleOf(ring))} covers ${overlapArea(ring, hit.outline).toFixed()} m2 of ${hit.street.name}`,
        ]
      : [];
  });
};

/** Every place to stand is clear, and all can be walked between. */
const checkPlaces = (scene: Scene) => {
  const places = findPlaces(scene);
  const solids = solidsOf(scene);
  const canStand = makeGround(scene);
  const problems = places
    .filter((place) => !isClear(solids, place, BODY) || !canStand(place))
    .map((place) => `the place at ${spot(place)} cannot be stood on`);

  const cellOf = ([x, z]: PlanPoint): PlanPoint => [
    Math.round(x / CELL),
    Math.round(z / CELL),
  ];
  const keyOf = ([x, z]: PlanPoint) => `${x},${z}`;
  const queue = [cellOf(places[0]!)];
  const reached = new Set([keyOf(queue[0]!)]);
  while (queue.length > 0) {
    const [x, z] = queue.pop()!;
    for (const next of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ] as PlanPoint[]) {
      const key = keyOf(next);
      if (reached.has(key) || !canStand([next[0] * CELL, next[1] * CELL])) {
        continue;
      }
      reached.add(key);
      queue.push(next);
    }
  }
  return [
    ...problems,
    ...places
      .filter((place) => !reached.has(keyOf(cellOf(place))))
      .map((place) => `the place at ${spot(place)} cannot be walked to`),
  ];
};

/** No street object stands in a wall, or in the road. */
const checkItems = ({ items, streets, buildings, masses }: Scene) => {
  const rings = [
    ...buildings.flatMap(({ rings: own }) => own),
    ...masses.map(({ ring }) => ring),
  ];
  return items.flatMap(({ type, at }) => {
    if (IN_ROAD.includes(type)) return [];
    const name = `${type} at ${spot(at)}`;
    if (rings.some((ring) => inside(at, ring))) return [`${name} is in a wall`];
    const road = streets.find((street) => {
      const { along, length } = streetAxes(street);
      const from: PlanPoint = [at[0] - street.left[0], at[1] - street.left[1]];
      const [across, out] = [dot(from, along), dot(from, street.normal)];
      return (
        across > 0 &&
        across < length &&
        out > street.sidewalk + 0.1 &&
        out < street.width - street.sidewalk - 0.1
      );
    });
    return road ? [`${name} is in the road of ${road.name}`] : [];
  });
};

/** Every photographed building shows a front: on a street, or with its photo. */
const checkFronts = ({ buildings }: Scene) =>
  buildings
    .filter(
      ({ photo, fronts }) =>
        photo && !fronts.some((front) => front.street || front.photo)
    )
    .map(
      ({ block, lots }) => `${block} lot ${lots[0]} has a photo but no front`
    );

const everyBlock = async () => {
  const names = await readdir(path.dirname(blockDir(1)));
  const blocks = names.flatMap(
    (name) => name.match(/^block-(\d+)$/)?.[1] ?? []
  );
  const built = await Promise.all(
    blocks.map(async (block) => {
      const files = await readdir(blockDir(Number(block)));
      return files.includes('scene.json') ? [Number(block)] : [];
    })
  );
  return built.flat();
};

const asked = process.argv.slice(2).map(Number);
for (const block of asked.length > 0 ? asked : await everyBlock()) {
  const scene = await readJson<Scene>(sceneFile(block));
  const problems = [
    ...checkRoads(scene),
    ...checkPlaces(scene),
    ...checkItems(scene),
    ...checkFronts(scene),
  ];
  for (const problem of problems) console.log(`block ${block}: ${problem}`);
  console.log(`block ${block}: ${problems.length} problems`);
  if (problems.length > 0) process.exitCode = 1;
}
