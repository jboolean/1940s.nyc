/**
 * Checks the built scenes without a browser.
 * Usage: node src/check-scene.ts [block ...]
 * Prints what is wrong and exits 1.
 */
import { baseOf, heightOn } from './ground.ts';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { findPlaces, isClear, makeGround, solidsOf } from '../viewer/places.ts';
import { readJson } from './block.ts';
import { blockDir, sceneFile } from './paths.ts';
import { dot, inside, type PlanPoint } from './planMath.ts';
import type { Scene } from './scene.ts';
import {
  corridorOf,
  findSlits,
  FRONT_DEPTH,
  overlapArea,
  roadAt,
  streetAxes,
  streetReach,
} from './streetPlan.ts';

/** Outlines and street lines are each about this exact. */
const SLACK_METERS = 1;
/** Less than this over a street line is a sliver of a corner. */
const SLACK_AREA = 2;
/** The room a person needs, as when walking. */
const BODY = 0.5;
const CELL = 0.5;
/** How far behind a building line a row is tried for gaps. */
const ROW_PROBE = 2;
const PROBE_STEP = 0.1;
/** How deep a front hides the ground behind it, for the rows. */
const HIDDEN = 3;
/** A wider gap between invented houses reads as a yard or a side street. */
const ROW_GAP = 8;
/** On the block itself, open lots and alleys are real; a slit never was. */
const SLIT = 1;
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
    const road = roadAt(at, streets);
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

const distanceTo = ([x, z]: PlanPoint, ring: PlanPoint[]) =>
  Math.min(
    ...ring.map(([bx, bz], index) => {
      const [ax, az] = ring.at(index - 1)!;
      const [dx, dz] = [bx - ax, bz - az];
      const share = Math.max(
        0,
        Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
      );
      return Math.hypot(x - ax - dx * share, z - az - dz * share);
    })
  );

/**
 * No front stands further before its outline than the body that closes it,
 * or it shows as a free wall with slits and black boxes behind.
 */
const checkBacks = ({ buildings, masses }: Scene) =>
  [
    ...buildings.map(({ fronts, rings }) => ({ fronts, rings })),
    ...masses.map(({ fronts, ring }) => ({ fronts, rings: [ring] })),
  ].flatMap(({ fronts, rings }) =>
    fronts.flatMap(({ id, left, right }) => {
      const stands = [0, 0.5, 1].some((share) => {
        const at = [0, 1].map(
          (axis) => left[axis]! + (right[axis]! - left[axis]!) * share
        ) as PlanPoint;
        return rings.every(
          (ring) => !inside(at, ring) && distanceTo(at, ring) > FRONT_DEPTH
        );
      });
      return stands ? [`front ${id} stands free of its building`] : [];
    })
  );

/**
 * No slot of sky between houses that close a view, and no slit between houses
 * of the block. Each building line is walked just behind its fronts.
 */
const checkRows = (scene: Scene) => {
  const { streets, buildings, masses } = scene;
  // A front hides what is behind it, whatever the outlines do there.
  const behindFronts = [
    ...buildings.flatMap(({ fronts }) => fronts),
    ...masses.flatMap(({ fronts }) => fronts),
  ].map(({ left, right, normal }): PlanPoint[] => [
    left,
    right,
    [right[0] - normal[0] * HIDDEN, right[1] - normal[1] * HIDDEN],
    [left[0] - normal[0] * HIDDEN, left[1] - normal[1] * HIDDEN],
  ]);
  const rings = [
    ...buildings.flatMap(({ rings: own }) => own),
    ...masses.map(({ ring }) => ring),
    ...behindFronts,
    // The viewer walls off the narrow slots; see findSlits.
    ...findSlits(scene).map(({ from, to }): PlanPoint[] => {
      const size = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const back: PlanPoint = [
        ((to[1] - from[1]) / size) * HIDDEN,
        (-(to[0] - from[0]) / size) * HIDDEN,
      ];
      return [
        [from[0] - back[0], from[1] - back[1]],
        [to[0] - back[0], to[1] - back[1]],
        [to[0] + back[0], to[1] + back[1]],
        [from[0] + back[0], from[1] + back[1]],
      ];
    }),
  ];
  const roads = streets.map((street) => corridorOf(street, streets));
  return streets.flatMap((street) => {
    const { length, at } = streetAxes(street);
    const { name, width, normal, facing } = street as typeof street & {
      facing?: string;
    };
    const facesPart = streets.some(
      (other) =>
        other !== street && other.name === name && dot(other.normal, normal) < 0
    );
    const from = -streetReach(street, streets, 'left').meters;
    const to = length + streetReach(street, streets, 'right').meters;
    const sides = [
      { out: -ROW_PROBE, most: SLIT, span: [0, length] },
      // Real outlines across the street have real gaps.
      ...(facesPart || facing === 'footprints'
        ? []
        : [{ out: width + ROW_PROBE, most: ROW_GAP, span: [from, to] }]),
    ];
    return sides.flatMap(({ out, most, span }) => {
      const found: string[] = [];
      let lastBuilt: number | null = null;
      let isOpenRoad = false;
      for (let x = span[0]!; x <= span[1]!; x += PROBE_STEP) {
        const point = at(x, out);
        if (roads.some((road) => inside(point, road))) {
          isOpenRoad = true;
        }
        if (!rings.some((ring) => inside(point, ring))) continue;
        const gap = lastBuilt === null ? 0 : x - lastBuilt - PROBE_STEP;
        if (gap > PROBE_STEP * 1.5 && gap < most && !isOpenRoad) {
          found.push(
            `a ${gap.toFixed(1)} m gap in the row on ${name} at ${spot(at(x - gap / 2, out))}`
          );
        }
        lastBuilt = x;
        isOpenRoad = false;
      }
      return found;
    });
  });
};

/**
 * Each photo camera stands clear and sees its front, or the comparison with
 * the photo comes out black or blocked.
 */
const checkCameras = (scene: Scene) => {
  const solids = solidsOf(scene);
  return scene.buildings.flatMap((building) => {
    const { block, lots, camera, fronts } = building;
    if (!camera) return [];
    // Its own outline may bulge before the straight front, so it is left out.
    const rings = [
      ...scene.buildings
        .filter((other) => other !== building)
        .flatMap(({ rings: own }) => own),
      ...scene.masses.map(({ ring }) => ring),
    ];
    const name = `the camera of ${block} lot ${lots[0]}`;
    const from: PlanPoint = [camera.position[0], camera.position[2]];
    if (!isClear(solids, from, BODY)) return [`${name} does not stand clear`];
    const front = fronts.find(({ photo }) => photo);
    if (!front) return [];
    const { left, right } = front;
    const to = [0, 1].map((axis) => (left[axis]! + right[axis]!) / 2);
    const far = Math.hypot(to[0]! - from[0], to[1]! - from[1]);
    // Stops short of the front, which may stand a little inside its outline.
    const steps = Math.floor((far - BODY) / PROBE_STEP);
    const isHidden = Array.from({ length: steps }, (_, step) => {
      const share = (step * PROBE_STEP) / far;
      return [0, 1].map(
        (axis) => from[axis]! + (to[axis]! - from[axis]!) * share
      );
    }).some((point) => rings.some((ring) => inside(point, ring)));
    return isHidden ? [`${name} cannot see its front`] : [];
  });
};

/** Metres up for each metre along; Manhattan's steepest streets have less. */
const STEEPEST = 0.12;
/** What a foundation or a ground floor can take up, in metres. */
const MOST_STEP = 1.2;

/** A wrong spot in the heights shows as a cliff or a house in a pit. */
const checkGround = ({ ground, streets, buildings }: Scene) => {
  const heightAt = heightOn(ground);
  const cliffs = streets.flatMap(({ name, left, right }) => {
    const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
    const steps = Math.ceil(length / 10);
    const heights = Array.from({ length: steps + 1 }, (_, step) =>
      heightAt(
        left[0] + ((right[0] - left[0]) * step) / steps,
        left[1] + ((right[1] - left[1]) * step) / steps
      )
    );
    const steepest = Math.max(
      ...heights
        .slice(1)
        .map((height, step) => Math.abs(height - heights[step]!))
    );
    return steepest / (length / steps) > STEEPEST
      ? [`${name} is too steep: look for a wrong height`]
      : [];
  });
  const pits = buildings.flatMap(({ lots, fronts, rings }) => {
    const base = baseOf(heightAt, fronts, rings);
    const off = Math.max(
      0,
      ...fronts
        .filter(({ street }) => street)
        .flatMap(({ left, right }) => [left, right])
        .map((end) => Math.abs(heightAt(...end) - base))
    );
    return off > MOST_STEP
      ? [
          `lot ${lots.join(', ')} stands ${off.toFixed(1)} m off the sidewalk at one end`,
        ]
      : [];
  });
  return [...cliffs, ...pits];
};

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
    ...checkGround(scene),
    ...checkRoads(scene),
    ...checkPlaces(scene),
    ...checkItems(scene),
    ...checkFronts(scene),
    ...checkBacks(scene),
    ...checkRows(scene),
    ...checkCameras(scene),
  ];
  for (const problem of problems) console.log(`block ${block}: ${problem}`);
  console.log(`block ${block}: ${problems.length} problems`);
  if (problems.length > 0) process.exitCode = 1;
}
