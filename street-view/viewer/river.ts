import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { directionOf, type PlanPoint } from '../src/planMath.ts';
import type { Scene, SceneStreet } from '../src/scene.ts';
import { seeded } from '../src/seed.ts';
import { streetAxes } from '../src/streetPlan.ts';
import { frontMatrix } from './fronts.ts';
import { surface } from './materials.ts';
import { bar, box, Pieces } from './pieces.ts';

/** How far the river is drawn past the bulkhead, and past the ends. */
const RIVER = { out: 500, past: 250 };
/** The middle of a very wide street was paved and worn apart from its sides. */
const MIDDLE_HALF = 9;
const CROSSING = { flag: 0.7, apart: 3.2 };
const BOLLARD = { step: 3.4, high: 0.75 };

/** Made when a riverside street first needs them. */
const made: Record<string, Material> = {};
const materialOf = (name: keyof typeof makers) =>
  (made[name] ??= makers[name]());
/** Laid on the ground without a gap that would show, or a flicker. */
const lifted = (units: number) => ({
  polygonOffset: true,
  polygonOffsetFactor: units,
  polygonOffsetUnits: units,
});
const makers = {
  water: () => {
    const water = surface('stucco', { color: 0x283a40, relief: 1.6 });
    water.roughnessMap = null;
    water.map = null;
    water.color.set(0x283a40);
    water.roughness = 0.2;
    return water;
  },
  middle: () =>
    surface('block', { color: 0x47453f, relief: 1.6, ...lifted(-1) }),
  crossing: () =>
    surface('stone', { color: 0x97938a, relief: 0.6, ...lifted(-4) }),
  puddle: () =>
    new MeshStandardMaterial({
      color: 0x1d1c1a,
      roughness: 0.07,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }),
  iron: () =>
    new MeshStandardMaterial({
      color: 0x2b2c2a,
      roughness: 0.6,
      metalness: 0.3,
    }),
  timber: () => new MeshStandardMaterial({ color: 0x4a3d30, roughness: 0.95 }),
};

/** A flat stretch of ground in the street's own frame. */
const flat = (
  [from, to]: [number, number],
  [near, far]: [number, number],
  y: number
) => {
  const geometry = new PlaneGeometry(to - from, far - near)
    .rotateX(-Math.PI / 2)
    .translate((from + to) / 2, y, (near + far) / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(index, position.getX(index), position.getZ(index));
  }
  return geometry;
};

const laid = (
  street: SceneStreet,
  geometry: BufferGeometry,
  name: keyof typeof makers
) => {
  const mesh = new Mesh(geometry, materialOf(name));
  mesh.applyMatrix4(frontMatrix(street));
  mesh.receiveShadow = true;
  return mesh;
};

/** What breaks up a very wide street: its middle, crossings and wet patches. */
export const wideRoad = (street: SceneStreet, y: number) => {
  const { length } = streetAxes(street);
  const { width, sidewalk, name } = street;
  const half = Math.min(MIDDLE_HALF, width / 2 - sidewalk - 4);
  const group = new Group();
  group.add(
    laid(
      street,
      flat([-90, length + 90], [width / 2 - half, width / 2 + half], y + 0.002),
      'middle'
    )
  );
  const stones = [-4.5, length + 1.3].flatMap((x) =>
    [0, CROSSING.apart].map((more) =>
      flat(
        [x + more, x + more + CROSSING.flag],
        [sidewalk, width - sidewalk],
        y + 0.006
      )
    )
  );
  group.add(laid(street, mergeGeometries(stones), 'crossing'));
  const puddles = Array.from({ length: 70 }, (_, index) => {
    const random = (detail: string) => seeded(name, 'puddle', index, detail);
    const x = -60 + random('x') * (length + 120);
    // Most lie in the gutters and the ruts.
    const out = sidewalk + 0.5 + random('out') * (width - 2 * sidewalk - 1);
    const long = 0.5 + random('long') ** 2 * 3.5;
    const shape = new Shape();
    for (let corner = 0; corner < 11; corner += 1) {
      const angle = (corner / 11) * Math.PI * 2;
      const reach = 0.55 + seeded(name, index, corner) * 0.6;
      const [px, py] = [
        Math.cos(angle) * long * reach,
        Math.sin(angle) * long * 0.3 * reach,
      ];
      if (corner === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    return new ShapeGeometry(shape.closePath())
      .rotateX(-Math.PI / 2)
      .translate(x, y + 0.008, out);
  });
  group.add(laid(street, mergeGeometries(puddles), 'puddle'));
  return group;
};

/** A small steamer alongside a shed, bow to the river: hull, house, masts. */
const ship = (pieces: Pieces, x: number, z: number, key: string) => {
  const long = 26 + seeded(key, 'long') * 14;
  const at = (up: number, deep: number) => new Vector3(x, up, z - deep);
  const isSmall = seeded(key, 'small') < 0.35;
  pieces.add(
    'paint',
    '#1f2123',
    box([x - 3.6, -0.3, z - long], [x + 3.6, isSmall ? 1.6 : 3.4, z])
  );
  pieces.add(
    'paint',
    '#6e3a30',
    box([x - 3.65, -0.3, z - long - 0.05], [x + 3.65, 0.7, z + 0.05])
  );
  if (!isSmall) {
    pieces.add(
      'paint',
      '#c4bfb0',
      box([x - 3, 3.4, z - long * 0.7], [x + 3, 6, z - long * 0.25]),
      box([x - 2.2, 6, z - long * 0.55], [x + 2.2, 7.8, z - long * 0.3])
    );
    for (const [radius, low, high, color] of [
      [1.2, 7.8, 11.6, '#2a2a2a'],
      [1.23, 9.6, 10.5, '#9c4a38'],
    ] as const) {
      pieces.add(
        'paint',
        color,
        new CylinderGeometry(radius, radius, high - low, 14).translate(
          x,
          (low + high) / 2,
          z - long * 0.45
        )
      );
    }
  }
  for (const share of isSmall ? [0.3] : [0.1, 0.85]) {
    const top = isSmall ? 12 : 19;
    pieces.add(
      'iron',
      '#3b342b',
      bar(at(1.5, long * share), at(top, long * share), 0.22)
    );
    pieces.add(
      'iron',
      '#3b342b',
      bar(
        new Vector3(x - 2.6, top - 3, z - long * share),
        new Vector3(x + 2.6, top - 3, z - long * share),
        0.12
      ),
      bar(at(top - 4, long * share), at(6, long * share + 7), 0.14)
    );
  }
};

/**
 * The river beyond a street of pier sheds: water in the slips between them,
 * ships in some, and a timber edge with bollards before it.
 */
export const river = (scene: Scene, street: SceneStreet, y: number): Group => {
  const { length } = streetAxes(street);
  const { width, sidewalk } = street;
  const ends: [number, number] = [-RIVER.past, length + RIVER.past];
  const group = new Group();
  group.add(
    laid(street, flat(ends, [width, width + RIVER.out], y + 0.012), 'water')
  );
  const edge = box(
    [-90, -0.2, width + 0.05],
    [length + 90, 0.28, width + 0.45]
  );
  group.add(laid(street, edge, 'timber'));
  const bollards: BufferGeometry[] = [];
  for (let x = -60; x < length + 60; x += BOLLARD.step) {
    const out = width - sidewalk + 0.35;
    bollards.push(
      new CylinderGeometry(0.13, 0.19, BOLLARD.high, 10).translate(
        x,
        BOLLARD.high / 2,
        out
      ),
      new SphereGeometry(0.17, 10, 6).translate(x, BOLLARD.high, out),
      new CircleGeometry(0.3, 10).rotateX(-Math.PI / 2).translate(x, 0.02, out)
    );
  }
  group.add(laid(street, mergeGeometries(bollards), 'iron'));
  for (const { look, fronts, ring } of scene.masses) {
    if (!look.isPier) continue;
    for (const front of fronts) {
      const along = directionOf(front);
      const size = Math.hypot(
        front.right[0] - front.left[0],
        front.right[1] - front.left[1]
      );
      const key = `${ring[0]!.map(Math.round).join()} slip`;
      if (seeded(key) > 0.85) continue;
      // In the middle of the slip to the right of this shed.
      const spot: PlanPoint = [
        front.left[0] + along[0] * (size + 5),
        front.left[1] + along[1] * (size + 5),
      ];
      const pieces = new Pieces();
      ship(pieces, 0, -5 - seeded(key, 'back') * 16, key);
      group.add(
        pieces.build(
          frontMatrix({
            left: spot,
            right: [spot[0] + along[0], spot[1] + along[1]],
            normal: front.normal,
          })
        )
      );
    }
  }
  return group;
};
