import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dot, inside, type PlanPoint } from '../src/planMath.ts';
import type { Scene, SceneStreet, SceneItem } from '../src/scene.ts';
import { seeded } from '../src/seed.ts';
import {
  crossingWidth,
  facesRiver,
  findSlits,
  streetAxes,
  streetReach,
} from '../src/streetPlan.ts';
import { buildSlitWalls } from './bodies.ts';
import { frontMatrix } from './fronts.ts';
import {
  manholeCover,
  ROAD_KINDS,
  roadWear,
  sidewalkWear,
  STRETCH,
} from './ground.ts';
import { surface } from './materials.ts';
import { buildItem, VEHICLES } from './props.ts';
import { river, wideRoad } from './river.ts';
import { ALONG_GROUND, type HeightAt } from './still.ts';

/** Off until there are period models; the scene data keeps their places. */
const SHOW_VEHICLES = false;
const CURB = 0.15;
const CURB_WIDTH = 0.17;
const CORNER_RADIUS = 2.6;
const GROUND_METERS = 600;
const OVERRUN = 60;
/** The paving runs on a little past the houses that close a street. */
const BEYOND_PAVING = 8;
const SAMPLE = 6;
/** Wider than this, a road needs more than lanes to look like a street. */
const WIDE_STREET = 40;
/** Fronts stand a little behind the street line; the paving runs up to them. */
const TO_WALL = 1.3;
/** The Ninth Avenue El: two tracks on columns that stand by the curbs. */
const RAILWAY = {
  half: 4.6,
  underside: 5.2,
  girder: 1.3,
  bay: 14,
  column: 0.42,
  tie: 0.75,
};

const iron = new MeshStandardMaterial({
  color: 0x2f3130,
  roughness: 0.65,
  metalness: 0.3,
});
const flags = surface('flagstone', {
  color: new Color('#76726a'),
  relief: 0.7,
});
const granite = surface('stone', { color: new Color('#7c7870'), relief: 0.8 });
/** Made when a block first needs one, since each brings its pictures. */
const makeRoad = {
  // The asphalt picture has one long crack, which repeated every 3 m. A plain
  // grain is used, and the wear is painted over it.
  asphalt: () => {
    const asphalt = surface('stucco', {
      color: new Color('#4b4946'),
      relief: 2,
    });
    // Its own shine made a white sheet of the road against the low sun.
    asphalt.roughnessMap = null;
    return asphalt;
  },
  block: () => surface('block', { color: new Color('#6a665f'), relief: 1.4 }),
};
const roads = new Map<string, Material>();
const roadOf = (paving: keyof typeof makeRoad) => {
  const road = roads.get(paving) ?? makeRoad[paving]();
  roads.set(paving, road);
  return road;
};

/** The same, drawn over the ground wherever the two are too near to tell. */
const overRoads = new Map<string, Material>();
const overRoadOf = (paving: keyof typeof makeRoad) => {
  const road = overRoads.get(paving) ?? makeRoad[paving]();
  road.polygonOffset = true;
  road.polygonOffsetFactor = -1;
  road.polygonOffsetUnits = -1;
  overRoads.set(paving, road);
  return road;
};

const toShape = (points: PlanPoint[]) =>
  points.map(([x, z]) => new Vector2(x, -z));

const raised = (shape: Shape, material: Material, top: number) => {
  const mesh = new Mesh(
    new ExtrudeGeometry(shape, { depth: CURB + top, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, -CURB, 0),
    material
  );
  mesh.receiveShadow = true;
  return mesh;
};

type Axes = ReturnType<typeof streetAxes>;

/** A sidewalk slab with a granite curb along its outer edge. */
const slab = (outer: PlanPoint[], inner: PlanPoint[]) => {
  const curb = new Shape(toShape(outer));
  curb.holes.push(new Path(toShape(inner)));
  return [
    raised(new Shape(toShape(inner)), flags, 0),
    raised(curb, granite, 0.012),
  ];
};

/** Rounds the corners of an outline. */
const rounded = (corners: PlanPoint[], radius: number): PlanPoint[] =>
  corners.flatMap((corner, index) => {
    const before = corners.at(index - 1)!;
    const after = corners[(index + 1) % corners.length]!;
    const towards = (other: PlanPoint) => {
      const size = Math.hypot(other[0] - corner[0], other[1] - corner[1]);
      const reach = Math.min(radius, size / 2.1) / size;
      return new Vector2(
        corner[0] + (other[0] - corner[0]) * reach,
        corner[1] + (other[1] - corner[1]) * reach
      );
    };
    const curve = new Path().moveTo(towards(before).x, towards(before).y);
    curve.quadraticCurveTo(...corner, towards(after).x, towards(after).y);
    return curve.getPoints(8).map(({ x, y }): PlanPoint => [x, y]);
  });

const strip = (
  { at }: Axes,
  [from, to]: [number, number],
  [near, far]: [number, number]
): PlanPoint[] => [at(from, near), at(to, near), at(to, far), at(from, far)];

/** A flat piece of painted wear laid over the ground. */
const wearOn = (
  street: SceneStreet,
  [from, to]: [number, number],
  [near, far]: [number, number],
  height: number,
  material: Material,
  isFlipped = false
) => {
  const geometry = new PlaneGeometry(to - from, far - near)
    .rotateX(-Math.PI / 2)
    .translate((from + to) / 2, height, (near + far) / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    const across = (position.getZ(index) - near) / (far - near);
    uv.setXY(
      index,
      position.getX(index) / STRETCH,
      isFlipped ? across : 1 - across
    );
  }
  const mesh = new Mesh(geometry, material);
  mesh.applyMatrix4(frontMatrix(street));
  mesh.receiveShadow = true;
  return mesh;
};

const railway = (street: SceneStreet, streets: SceneStreet[]) => {
  const { half, underside, girder, bay, column, tie } = RAILWAY;
  const crossings = (['left', 'right'] as const).map((end) =>
    crossingWidth(street, streets, end)
  );
  const size = Math.hypot(
    street.right[0] - street.left[0],
    street.right[1] - street.left[1]
  );
  const middle = street.width / 2;
  const [from, to] = [-OVERRUN, size + OVERRUN];
  const pieces: BufferGeometry[] = [];
  const add = (
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    z1: number,
    z2: number
  ) =>
    pieces.push(
      new BoxGeometry(x2 - x1, y2 - y1, z2 - z1).translate(
        (x1 + x2) / 2,
        (y1 + y2) / 2,
        (z1 + z2) / 2
      )
    );
  const top = underside + girder;
  for (const side of [-1, 1]) {
    const z = middle + side * half;
    add(from, to, underside, top, z - 0.06, z + 0.06);
    for (const flange of [underside, top]) {
      add(from, to, flange - 0.03, flange + 0.03, z - 0.2, z + 0.2);
    }
    for (let x = from; x < to; x += 1.6) {
      add(x - 0.04, x + 0.04, underside, top, z - 0.14, z + 0.14);
    }
    add(from, to, top + 1, top + 1.05, z + side * 0.9, z + side * 0.94);
    add(from, to, top + 0.15, top + 0.2, z, z + side * 0.95);
  }
  /** Columns stand back from a crossing, so that none is in its road. */
  const inCrossing = (x: number) =>
    (x > -crossings[0]! + 2 && x < -2) ||
    (x > size + 2 && x < size + crossings[1]! - 2);
  for (let x = from; x <= to; x += bay) {
    add(x - 0.15, x + 0.15, underside, top, middle - half, middle + half);
    if (inCrossing(x)) continue;
    for (const side of [-1, 1]) {
      const z = middle + side * half;
      add(x - column / 2, x + column / 2, -CURB, underside, z - 0.03, z + 0.03);
      add(
        x - column / 2,
        x - column / 2 + 0.05,
        -CURB,
        underside,
        z - 0.17,
        z + 0.17
      );
      add(
        x + column / 2 - 0.05,
        x + column / 2,
        -CURB,
        underside,
        z - 0.17,
        z + 0.17
      );
      add(x - 0.4, x + 0.4, -CURB, 0.35, z - 0.35, z + 0.35);
    }
  }
  for (const track of [-2.1, 2.1]) {
    for (const rail of [-0.72, 0.72]) {
      const z = middle + track + rail;
      add(from, to, top + 0.2, top + 0.34, z - 0.035, z + 0.035);
      add(from, to, underside + 0.4, top, z - 0.05, z + 0.05);
    }
    for (let x = from; x < to; x += tie) {
      add(
        x,
        x + 0.22,
        top,
        top + 0.2,
        middle + track - 1.3,
        middle + track + 1.3
      );
    }
  }
  const mesh = new Mesh(mergeGeometries(pieces), iron);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.applyMatrix4(frontMatrix(street));
  return mesh;
};

/** Where two street lines, moved outwards, meet. */
const meeting = (
  a: SceneStreet,
  b: SceneStreet,
  inwards: number
): PlanPoint => {
  const line = (street: SceneStreet) => {
    const { at, along } = streetAxes(street);
    return { from: at(0, street.sidewalk - inwards), along };
  };
  const [p, q] = [line(a), line(b)];
  const cross = p.along[0] * q.along[1] - p.along[1] * q.along[0];
  const share =
    ((q.from[0] - p.from[0]) * q.along[1] -
      (q.from[1] - p.from[1]) * q.along[0]) /
    cross;
  return [p.from[0] + p.along[0] * share, p.from[1] + p.along[1] * share];
};

/** Covers lie in rows over the mains; a wide street has several. */
const manholes = (street: SceneStreet) => {
  const { length, at } = streetAxes(street);
  const { width, sidewalk, name } = street;
  const paved = width - 2 * sidewalk;
  const rows = Math.max(1, Math.round(paved / 14));
  const covers: BufferGeometry[] = [];
  for (let row = 0; row < rows; row += 1) {
    const out = sidewalk + (paved * (row + 0.5)) / rows + 0.8;
    for (let x = 14 + ((row * 17) % 41); x < length; x += 41) {
      const [px, pz] = at(x + seeded(`${name}-${row}-${x}`) * 6, out);
      covers.push(
        new CircleGeometry(0.36, 32)
          .rotateX(-Math.PI / 2)
          .translate(px, -CURB + 0.006, pz)
      );
    }
  }
  if (covers.length === 0) return [];
  const mesh = new Mesh(mergeGeometries(covers), manholeCover());
  mesh.receiveShadow = true;
  return [mesh];
};

/** A road of another stone than the ground, laid over it. */
const otherRoad = (
  street: SceneStreet,
  [from, to]: [number, number],
  material: Material
) => {
  const { width, sidewalk } = street;
  const { at } = streetAxes(street);
  const geometry = new ShapeGeometry(
    new Shape(
      toShape([
        at(from, sidewalk),
        at(to, sidewalk),
        at(to, width - sidewalk),
        at(from, width - sidewalk),
      ])
    )
  ).rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.y = -CURB + 0.0015;
  mesh.receiveShadow = true;
  return mesh;
};

/** Whether the street shows this object, or only knows where it stood. */
export const isDrawn = (item: SceneItem) =>
  (SHOW_VEHICLES || !VEHICLES.includes(item.type)) && buildItem(item) !== null;

export const buildStreets = (scene: Scene, heightAt: HeightAt) => {
  const { parts, streets, buildings, masses, items } = scene;
  const group = new Group();
  group.userData.lies = ALONG_GROUND;
  group.add(buildSlitWalls(findSlits(scene)));
  const paving = streets.every((street) => street.paving === 'block')
    ? 'block'
    : 'asphalt';
  const ground = new Mesh(
    new PlaneGeometry(GROUND_METERS, GROUND_METERS),
    roadOf(paving)
  );
  const uv = ground.geometry.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(
      index,
      uv.getX(index) * GROUND_METERS,
      uv.getY(index) * GROUND_METERS
    );
  }
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -CURB;
  ground.receiveShadow = true;
  group.add(ground);

  for (const part of parts) {
    const around = part
      .filter((_, index) => index % 2 === 1)
      .flatMap(
        (left) =>
          streets.find(
            (street) => street.left[0] === left[0] && street.left[1] === left[1]
          ) ?? []
      );
    const ring = (inwards: number) =>
      rounded(
        around.map((street, index) =>
          meeting(street, around[(index + 1) % around.length]!, inwards)
        ),
        CORNER_RADIUS - inwards
      );
    group.add(...slab(ring(0), ring(CURB_WIDTH)));
  }

  const solids = [
    ...buildings.flatMap(({ rings }) => rings),
    ...masses.map(({ ring }) => ring),
  ];
  for (const street of streets) {
    const { normal, width, sidewalk, elevatedRailway } = street;
    const axes = streetAxes(street);
    const { length, at } = axes;
    const isBlock = street.paving === 'block';
    const facesPart = streets.some(
      (other) =>
        other !== street &&
        other.name === street.name &&
        dot(other.normal, normal) < 0
    );
    const [before, after] = (['left', 'right'] as const).map((end) => ({
      crossing: crossingWidth(street, streets, end),
      ...streetReach(street, streets, end),
    }));
    const spans: [number, number][] = [
      before!.isOpen
        ? [-before!.meters - BEYOND_PAVING, -before!.crossing]
        : [0, 0],
      [0, length],
      after!.isOpen
        ? [length + after!.crossing, length + after!.meters + BEYOND_PAVING]
        : [0, 0],
    ];
    if (street.paving !== paving) {
      const reach: [number, number] = [
        Math.min(0, spans[0]![0]),
        Math.max(length, spans[2]![1]),
      ];
      group.add(otherRoad(street, reach, overRoadOf(street.paving)));
    }
    for (const [index, span] of spans.entries()) {
      const isBeside = index === 1;
      if (span[0] === span[1]) continue;
      const isLined = (out: number) => {
        const [from, to] = span;
        for (let x = from + 2; x < to; x += SAMPLE) {
          if (solids.some((ring) => inside(at(x, out), ring))) return true;
        }
        return false;
      };
      group.add(
        wearOn(
          street,
          span,
          [sidewalk, width - sidewalk],
          -CURB + 0.003,
          roadWear(
            width - 2 * sidewalk,
            isBlock,
            (streets.indexOf(street) + index) % ROAD_KINDS
          )
        )
      );
      const sides = [
        {
          inner: 0,
          outer: sidewalk,
          isDrawn: !isBeside && isLined(-3),
          wear: isBeside || isLined(-3),
        },
        {
          inner: width,
          outer: width - sidewalk,
          isDrawn: isBeside ? !facesPart : isLined(width + 3),
          wear: isBeside ? !facesPart : isLined(width + 3),
        },
      ];
      for (const { inner, outer, isDrawn, wear } of sides) {
        const way = Math.sign(inner - outer);
        const ends: [number, number] = [span[0] - sidewalk, span[1] + sidewalk];
        if (isDrawn) {
          const edge = (inwards: number) =>
            rounded(
              strip(
                axes,
                [ends[0] + inwards, ends[1] - inwards],
                [inner + way * (6 - inwards), outer + way * inwards]
              ),
              CORNER_RADIUS - inwards
            );
          group.add(...slab(edge(0), edge(CURB_WIDTH)));
        }
        if (wear) {
          const flat = [
            Math.min(inner + way * TO_WALL, outer + way * CURB_WIDTH),
            Math.max(inner + way * TO_WALL, outer + way * CURB_WIDTH),
          ] as [number, number];
          group.add(
            wearOn(street, span, flat, 0.002, sidewalkWear(sidewalk), way > 0)
          );
        }
      }
    }
    group.add(...manholes(street));
    if (width > WIDE_STREET) group.add(wideRoad(street, -CURB));
    if (facesRiver(street)) {
      const water = river(scene, street, -CURB);
      water.userData.lies = heightAt(...axes.at(length / 2, width));
      group.add(water);
    }
    if (elevatedRailway) group.add(railway(street, streets));
  }
  for (const item of items) {
    if (!SHOW_VEHICLES && VEHICLES.includes(item.type)) continue;
    const built = buildItem(item);
    if (!built) continue;
    built.userData.lies = heightAt(...item.at);
    group.add(built);
  }
  return group;
};
