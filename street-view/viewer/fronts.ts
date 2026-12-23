import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  Path,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { projectToPhoto, type Point } from '../src/camera.ts';
import { fireEscapeOf } from '../src/fireEscape.ts';
import type { FrontLayout } from '../src/frontLayout.ts';
import type { PlanPoint } from '../src/planMath.ts';
import type { Look, SceneFront, SceneSign } from '../src/scene.ts';
import { stoopOf, type Stoop } from '../src/stoop.ts';
import { addFireEscape, facade, openingsOf, outline } from './facade.ts';
import { IN_DEPTH, litPhoto } from './litPhoto.ts';
import { surroundingsOf, type Surroundings } from './surroundings.ts';
import { box, Pieces } from './pieces.ts';
import { addFence, addRails, addStoop, stoopSteps } from './stoops.ts';

/** How far the photographed openings lie behind the wall, in metres. */
const RECESS = {
  window: 0.12,
  'basement-window': 0.12,
  door: 0.28,
  'garage-door': 0.15,
  'show-window': 0.14,
};
const CURVE_STEPS = 8;
const CORNICE_DEPTH = 0.45;
const CROWN_DEPTH = 0.3;
const BEHIND = 0.02;
const ANISOTROPY = 12;

const loader = new TextureLoader();

const loadTexture = (id: string, version: 'photo' | 'stoop') => {
  const texture = loader.load(
    `${import.meta.env.BASE_URL}fronts/${id}.${version}.jpg`
  );
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = ANISOTROPY;
  return texture;
};

type Place = { left: PlanPoint; right: PlanPoint; normal: PlanPoint };

/** Places a front's own axes (right, up, out) in the scene. */
export const frontMatrix = ({ left, right, normal }: Place) => {
  const width = Math.hypot(right[0] - left[0], right[1] - left[1]) || 1;
  const [x, z] = [(right[0] - left[0]) / width, (right[1] - left[1]) / width];
  // Square to the wall itself. The street's normal is not quite, and a skewed
  // matrix would turn the front off its line.
  const side = Math.sign(x * normal[1] - z * normal[0]) || 1;
  return new Matrix4()
    .makeBasis(
      new Vector3(x, 0, z),
      new Vector3(0, 1, 0),
      new Vector3(-z * side, 0, x * side)
    )
    .setPosition(left[0], 0, left[1]);
};

type Corner = [x: number, y: number, z: number, u: number, v: number];

/** A flat four-sided face; corners run anticlockwise as seen from outside. */
const quad = (corners: [Corner, Corner, Corner, Corner]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      corners.flatMap(([x, y, z]) => [x, y, z]),
      3
    )
  );
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(
      corners.flatMap(([, , , u, v]) => [u, v]),
      2
    )
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return geometry;
};

const CORNERS = (width: number, height: number): Point[] => [
  [0, height],
  [width, height],
];

/** The openings of a front, without any that a stepped or sloping top cuts. */
const openingsUnder = (
  layout: FrontLayout,
  look: Look,
  crown: Point[] | null
) => {
  const roofAt = (x: number) =>
    Math.min(
      ...(crown ?? []).flatMap(([ax, ay], index, all) => {
        const [bx, by] = all[index + 1] ?? [ax, ay];
        return ax <= x + 0.3 && bx >= x - 0.3 ? [ay, by] : [];
      }),
      layout.wall[3]
    );
  return openingsOf(layout, look).filter(
    ({ left, right, top }) => top <= Math.min(roofAt(left), roofAt(right)) - 0.1
  );
};

/**
 * The wall wearing its photo. The windows and doors are set back and wear the
 * photo too.
 */
const skin = (
  layout: FrontLayout,
  look: Look,
  crown: Point[] | null = null
) => {
  const [, , width, height] = layout.wall;
  const wall = new Shape().moveTo(0, 0).lineTo(width, 0);
  for (const [x, y] of (crown ?? CORNERS(width, height)).toReversed())
    wall.lineTo(x, y);
  wall.closePath();
  const faces: BufferGeometry[] = [];
  const u = (x: number) => x / width;
  const v = (y: number) => y / height;
  for (const opening of openingsUnder(layout, look, crown)) {
    const { left, right, bottom, top, kind } = opening;
    const depth = RECESS[kind];
    wall.holes.push(outline(new Path(), { ...opening, arch: 0 }));
    const at = (x: number, y: number, z: number): Corner => [
      x,
      y,
      z,
      u(x),
      v(y),
    ];
    faces.push(
      quad([
        at(left, bottom, -depth),
        at(right, bottom, -depth),
        at(right, top, -depth),
        at(left, top, -depth),
      ])
    );
    // The sides take the tone of the wall just outside the opening.
    const OUT = 0.2;
    const reveal = (
      a: [number, number],
      b: [number, number],
      shiftX: number,
      shiftY: number
    ) => {
      const corner = ([x, y]: [number, number], z: number): Corner => [
        x,
        y,
        z,
        Math.min(1, Math.max(0, u(x + shiftX))) + IN_DEPTH,
        Math.min(1, Math.max(0, v(y + shiftY))),
      ];
      faces.push(
        quad([corner(a, 0), corner(a, -depth), corner(b, -depth), corner(b, 0)])
      );
    };
    reveal([left, bottom], [left, top], -OUT, 0);
    reveal([right, top], [right, bottom], OUT, 0);
    reveal([left, top], [right, top], 0, OUT);
    reveal([right, bottom], [left, bottom], 0, -OUT);
  }
  const face = new ShapeGeometry(wall, CURVE_STEPS);
  const uv = face.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(index, u(uv.getX(index)), v(uv.getY(index)));
  }
  faces.push(face);
  if (layout.cornice) {
    const top = height - layout.cornice[0];
    const bottom = height - layout.cornice[1];
    faces.push(
      quad([
        [0, bottom, CORNICE_DEPTH * 0.6, 0, v(bottom)],
        [width, bottom, CORNICE_DEPTH * 0.6, 1, v(bottom)],
        [width, top, CORNICE_DEPTH, 1, v(top)],
        [0, top, CORNICE_DEPTH, 0, v(top)],
      ])
    );
  }
  return mergeGeometries(faces.map((piece) => piece.toNonIndexed()));
};

/**
 * The 3D steps, wearing the photo of the real ones. Every corner looks up its
 * own place in the photo, so only faces that the camera saw may use it.
 */
const photographedSteps = (
  stoop: Stoop,
  {
    pose,
    crop: [left, top, right, bottom],
  }: NonNullable<NonNullable<SceneFront['photo']>['stoop']>
) => {
  const steps = mergeGeometries(
    stoopSteps(stoop).map((step) => step.toNonIndexed())
  );
  const position = steps.getAttribute('position');
  const normal = steps.getAttribute('normal');
  const uv = steps.getAttribute('uv');
  const seen: number[] = [];
  const unseen: number[] = [];
  for (let face = 0; face < position.count; face += 3) {
    const point = new Vector3().fromBufferAttribute(position, face);
    const toCamera = new Vector3(pose.across, pose.eyeHeight, pose.away).sub(
      point
    );
    const facing = new Vector3().fromBufferAttribute(normal, face);
    // From the height of an eye a tread is a thin line in the photo, which
    // would be drawn out into stripes.
    const isShown = facing.y < 0.5 && toCamera.dot(facing) > 0;
    (isShown ? seen : unseen).push(face, face + 1, face + 2);
  }
  for (let index = 0; index < position.count; index += 1) {
    const [x, y]: Point = projectToPhoto(
      pose,
      [position.getX(index), position.getY(index)],
      position.getZ(index)
    );
    uv.setXY(
      index,
      Math.min(1, Math.max(0, (x - left) / (right - left))),
      1 - Math.min(1, Math.max(0, (y - top) / (bottom - top)))
    );
  }
  const only = (indices: number[]) => {
    const part = steps.clone();
    part.setIndex(indices);
    return part;
  };
  return { seen: only(seen), unseen: only(unseen) };
};

/** The treads are as dark as the photographed risers between them. */
const worn = (stone: string) =>
  `#${new Color(stone).multiplyScalar(0.6).getHexString()}`;

const wearPhoto = (
  front: SceneFront,
  look: Look,
  surroundings: Surroundings
) => {
  const { layout, stoop: seenStoop, crown } = front.photo!;
  const [, , width, height] = layout.wall;
  const group = new Group();
  group.add(
    new Mesh(
      skin(layout, look, crown),
      litPhoto(loadTexture(front.id, 'photo'), surroundings, {
        material: look.material,
        layout,
      })
    )
  );

  const pieces = new Pieces();
  // The flat one was taken out of the photo, see src/clearIron.ts.
  const fireEscape = fireEscapeOf(layout);
  if (fireEscape) addFireEscape(pieces, fireEscape, look.colors.iron);
  const trim = look.colors.trim;
  if (layout.cornice) {
    const bottom = height - layout.cornice[1];
    pieces.add(
      'paint',
      trim,
      box([0, height - 0.04, 0], [width, height, CORNICE_DEPTH]),
      box([0, bottom, 0], [0.02, height, CORNICE_DEPTH * 0.8]),
      box([width - 0.02, bottom, 0], [width, height, CORNICE_DEPTH * 0.8]),
      box([0, bottom, 0], [width, bottom + 0.02, CORNICE_DEPTH * 0.6])
    );
  }
  const stoop = stoopOf(layout);
  if (stoop && seenStoop) {
    const { seen, unseen } = photographedSteps(stoop, seenStoop);
    group.add(
      new Mesh(seen, litPhoto(loadTexture(front.id, 'stoop'), surroundings))
    );
    pieces.add('stucco', worn(look.colors.stone), unseen);
    addRails(pieces, stoop, look.colors.iron);
  } else if (stoop) {
    addStoop(pieces, stoop, look);
  }
  if (look.fence && front.street) {
    addFence(pieces, width, stoop, look.colors.iron);
  }
  // What stands up above the roof has a back.
  if (crown) {
    const back = new Shape([
      new Vector2(0, 0),
      new Vector2(width, 0),
      ...crown.toReversed().map(([x, y]) => new Vector2(x, y)),
    ]);
    // Doors and windows lie behind the wall, so the back is open there.
    for (const opening of openingsUnder(layout, look, crown))
      back.holes.push(outline(new Path(), { ...opening, arch: 0 }));
    pieces.add(
      'brick',
      look.colors.wall,
      new ExtrudeGeometry(back, {
        depth: CROWN_DEPTH,
        bevelEnabled: false,
      }).translate(0, 0, -CROWN_DEPTH - BEHIND)
    );
  }
  for (const sign of front.hanging ?? [])
    group.add(hangingSign(sign, pieces, surroundings));
  group.add(pieces.build());
  group.traverse((object) => {
    object.castShadow = true;
    object.receiveShadow = true;
  });
  return group;
};

/** Sheet metal on a frame. */
const SIGN_THICK = 0.1;
const SIGN_IRON = '#2c2a28';

/** A sign on its brackets, with the photo of it on both sides. */
const hangingSign = (
  sign: SceneSign,
  pieces: Pieces,
  surroundings: Surroundings
) => {
  const { x, from, to, bottom, top, outline } = sign;
  const shape = new ShapeGeometry(
    new Shape(outline.map(([out, y]) => new Vector2(out, y)))
  );
  const group = new Group();
  const texture = loadTexture(sign.id, 'photo');
  const material = litPhoto(texture, surroundings);
  for (const side of [1, -1]) {
    const face = shape.clone();
    const uv = face.getAttribute('uv');
    const position = face.getAttribute('position');
    // Seen from the front's right (side 1) the wall is on the right, and the
    // other way round. Lettering reads from left to right on both sides.
    const isWallFirst = side === -1;
    for (let index = 0; index < uv.count; index += 1) {
      const [out, y] = [position.getX(index), position.getY(index)];
      const across = (out - from) / (to - from);
      const u = isWallFirst ? across : 1 - across;
      uv.setXY(index, u, (y - bottom) / (top - bottom));
      position.setXYZ(index, x + (side * SIGN_THICK) / 2, y, out);
    }
    // The outline runs either way round; each face has to look outwards.
    const order = face.toNonIndexed();
    order.computeVertexNormals();
    const facing = Math.sign(order.getAttribute('normal').getX(0));
    const mesh = new Mesh(order, material);
    if (facing !== side) {
      const at = order.getAttribute('position');
      const map = order.getAttribute('uv');
      for (let index = 0; index < at.count; index += 3) {
        const swap = (part: typeof at) => {
          const [a, b] = [index + 1, index + 2];
          const size = part.itemSize;
          for (let axis = 0; axis < size; axis += 1) {
            const kept = part.getComponent(a, axis);
            part.setComponent(a, axis, part.getComponent(b, axis));
            part.setComponent(b, axis, kept);
          }
        };
        swap(at);
        swap(map);
      }
      order.computeVertexNormals();
    }
    group.add(mesh);
  }
  // The rim, and two brackets that hold it to the wall.
  outline.forEach(([out, y], index) => {
    const [nextOut, nextY] = outline.at(index - 1)!;
    const size = Math.hypot(nextOut - out, nextY - y);
    pieces.add(
      'paint',
      SIGN_IRON,
      new BoxGeometry(SIGN_THICK, 0.02, size)
        .rotateX(-Math.atan2(nextY - y, nextOut - out))
        .translate(x, (y + nextY) / 2, (out + nextOut) / 2)
    );
  });
  const middle = (from + to) / 2;
  for (const y of [top - (top - bottom) * 0.15, bottom + (top - bottom) * 0.15])
    pieces.add(
      'paint',
      SIGN_IRON,
      box([x - 0.02, y - 0.02, 0], [x + 0.02, y + 0.02, middle])
    );
  return group;
};

export type FrontVersion = 'kit' | 'photo';

/** Both versions of a front; each is built when it is first shown. */
export const buildFront = (front: SceneFront, look: Look, seed: number) => {
  const holder = new Group();
  holder.applyMatrix4(frontMatrix(front));
  const built = new Map<FrontVersion, Group>();
  const surroundings = surroundingsOf({
    ...front,
    height: (front.photo?.layout ?? front.layout).wall[3],
  });
  return {
    holder,
    surroundings,
    show: (wanted: FrontVersion) => {
      const version = front.photo ? wanted : 'kit';
      if (!built.has(version)) {
        const group =
          version === 'photo'
            ? wearPhoto(front, look, surroundings)
            : facade(front.layout, look, seed, front.street === null);
        built.set(version, group);
        holder.add(group);
      }
      built.forEach((group, key) => {
        group.visible = key === version;
      });
    },
  };
};
