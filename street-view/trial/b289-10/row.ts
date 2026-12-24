/**
 * What the houses 23 to 29 Bowery (block 289, lots 10 to 13) share: the
 * cameras of their photos, solved together along the whole row, and windows,
 * iron and hanging signs. Along the row x = 0 is the corner of Bayard Street;
 * the lots begin at 0, 8, 15.69 and 24.8. The lens was checked against the
 * brick courses of the side wall of lot 9, which come out at 67 mm.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  type Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  ShapeGeometry,
  Shape,
  SRGBColorSpace,
  Vector3,
  Vector4,
} from 'three';
import type { Kit } from '../page.ts';
import { block, type Look, maker, points, type Spot } from '../parts.ts';
import type { Pair, Photo } from '../projector.ts';

export type House = ReturnType<typeof maker>;
type Outline = [number, number][];

/**
 * A flat part with one side only, its corners in order round it, that looks
 * the way `out`. For walls and roofs that nobody sees from behind: the second
 * side of a slab costs as much of the picture as the first.
 */
export const plane = (
  h: House,
  corners: [number, number, number][],
  out: [number, number, number],
  look: Look
) => {
  const at = corners.map((corner) => new Vector3(...corner));
  const normal = new Vector3();
  const [first] = at;
  at.slice(1).forEach((p, i) => {
    const q = at[i + 2];
    if (q) normal.add(p.clone().sub(first!).cross(q.clone().sub(first!)));
  });
  if (normal.normalize().dot(new Vector3(...out)) < 0) {
    normal.negate();
    at.reverse();
  }
  const list = at
    .slice(1, -1)
    .flatMap((p, i) => [at[0]!, p, at[i + 2]!].flatMap((v) => v.toArray()));
  const part = new BufferGeometry();
  part.setAttribute('position', new Float32BufferAttribute(list, 3));
  part.setAttribute(
    'normal',
    new Float32BufferAttribute(
      list.map((_, i) => normal.getComponent(i % 3)),
      3
    )
  );
  h.add(part, look);
};

/** Where the photographer stood, how the camera was turned, what hid the row. */
const SHOTS: Record<string, { from: number[]; masks: Outline[] }> = {
  '0008': {
    from: [17.00172, 1.18662, 4.34124, -1.39832, 0.14294, -0.00236],
    masks: [
      [
        [370, 1003],
        [700, 1003],
        [700, 1500],
        [370, 1500],
      ],
    ],
  },
  '0009': {
    from: [9.33186, 1.19713, 4.20674, -1.42385, 0.09172, -0.02457],
    masks: [
      [
        [372, 933],
        [640, 925],
        [640, 1100],
        [372, 1100],
      ],
      [
        [0, 0],
        [15, 0],
        [15, 1500],
        [0, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 17],
        [0, 17],
      ],
    ],
  },
  '0010': {
    from: [11.97451, 0.93472, 6.83397, -1.13748, 0.08303, -0.01268],
    masks: [
      // A pillar of the elevated railway and the edge of the negative.
      [
        [0, 0],
        [101, 0],
        [99, 500],
        [97, 1500],
        [0, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 28],
        [0, 28],
      ],
      // The railway above, and its cables across the front.
      [
        [298, 20],
        [1000, 20],
        [1000, 700],
        [640, 420],
        [448, 192],
        [400, 137],
      ],
      [
        [250, 25],
        [272, 25],
        [303, 58],
        [345, 102],
        [402, 160],
        [470, 232],
        [470, 268],
        [428, 236],
        [378, 190],
        [318, 125],
        [262, 55],
      ],
      [
        [418, 936],
        [720, 930],
        [720, 1100],
        [418, 1100],
      ],
    ],
  },
  '0011': {
    from: [-15.30211, 0.88744, 4.3257, -1.4691, 0.13967, 0.00601],
    masks: [
      [
        [0, 0],
        [14, 0],
        [14, 1500],
        [0, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 23],
        [0, 23],
      ],
      // The man at the corner, and one who walked by.
      [
        [252, 1040],
        [256, 900],
        [272, 848],
        [285, 838],
        [302, 846],
        [312, 880],
        [324, 925],
        [334, 1045],
      ],
      [
        [66, 838],
        [122, 838],
        [122, 1015],
        [90, 1015],
        [66, 915],
      ],
      [
        [418, 870],
        [448, 870],
        [448, 970],
        [418, 970],
      ],
      [
        [298, 945],
        [700, 945],
        [700, 1100],
        [298, 1100],
      ],
      // The lamp of the railway.
      [
        [480, 690],
        [500, 690],
        [500, 734],
        [480, 734],
      ],
    ],
  },
  '0012': {
    from: [-17.85118, 0.93717, 4.6396, -1.40872, 0.11524, -0.00459],
    masks: [
      [
        [0, 0],
        [11, 0],
        [11, 1500],
        [0, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 17],
        [0, 17],
      ],
      [
        [338, 90],
        [400, 90],
        [400, 132],
        [345, 132],
      ],
      // The man at the corner, posts with a rope, somebody walking.
      [
        [384, 990],
        [388, 890],
        [400, 850],
        [410, 826],
        [440, 826],
        [446, 870],
        [448, 985],
      ],
      [
        [376, 876],
        [394, 876],
        [408, 990],
        [360, 990],
      ],
      [
        [48, 874],
        [66, 874],
        [78, 990],
        [30, 990],
      ],
      [
        [0, 815],
        [75, 815],
        [75, 990],
        [0, 990],
      ],
      [
        [545, 830],
        [640, 830],
        [640, 940],
        [545, 940],
      ],
      [
        [552, 695],
        [576, 695],
        [576, 735],
        [552, 735],
      ],
    ],
  },
  '0013': {
    from: [-17.74638, 0.88163, 4.91723, -1.3664, 0.11751, -0.00925],
    masks: [
      [
        [0, 0],
        [9, 0],
        [9, 1500],
        [0, 1500],
      ],
      [
        [0, 0],
        [1000, 0],
        [1000, 27],
        [0, 27],
      ],
      [
        [340, 90],
        [402, 90],
        [402, 136],
        [348, 136],
      ],
      // People in front of the shops.
      [
        [438, 950],
        [440, 865],
        [452, 834],
        [470, 826],
        [492, 830],
        [500, 900],
        [500, 950],
      ],
      [
        [516, 935],
        [516, 862],
        [528, 838],
        [546, 838],
        [546, 935],
      ],
      [
        [550, 858],
        [590, 858],
        [590, 930],
        [550, 930],
      ],
      [
        [600, 820],
        [640, 820],
        [640, 960],
        [600, 960],
      ],
      // Posts with a rope.
      [
        [82, 874],
        [98, 874],
        [114, 985],
        [66, 985],
      ],
      [
        [396, 876],
        [411, 876],
        [413, 958],
        [394, 958],
      ],
      // The surveyor's board.
      [
        [470, 935],
        [520, 915],
        [520, 950],
        [700, 950],
        [700, 1100],
        [340, 1100],
        [340, 950],
      ],
      [
        [588, 690],
        [604, 690],
        [604, 726],
        [588, 726],
      ],
    ],
  },
  // From far down Bayard Street.
  '0015': {
    from: [-24.641, 2.341, -69.737, 3.797, 0.07, 0.003],
    masks: [
      [
        [783, 478],
        [808, 478],
        [808, 820],
        [816, 850],
        [816, 900],
        [776, 900],
        [776, 850],
        [786, 820],
      ],
      [
        [853, 846],
        [1000, 840],
        [1000, 900],
        [853, 900],
      ],
      [
        [700, 850],
        [780, 850],
        [780, 900],
        [700, 900],
      ],
    ],
  },
};

const poseOf = ([x, y, z, yaw, pitch, roll]: number[]) => {
  const fov = (2 * Math.atan(750 / 1200) * 180) / Math.PI;
  const camera = new PerspectiveCamera(fov, 1000 / 1500, 0.3, 500);
  camera.position.set(x!, y!, z!);
  camera.rotation.set(pitch!, yaw!, roll!, 'YXZ');
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
};

/**
 * A photo for the house that begins at `left` along the row. The camera is
 * known, so its pairs are a cloud of places that it sees; `extra` masks hide
 * what the neighbours put before this house.
 */
export const shot = (
  name: keyof typeof SHOTS,
  left: number,
  extra: Outline[] = []
): Photo => {
  const { from, masks } = SHOTS[name]!;
  const camera = poseOf(from);
  const pairs: Pair[] = [];
  for (const far of [5, 11, 24])
    for (const u of [80, 360, 640, 920])
      for (const v of [80, 520, 980, 1420]) {
        const way = new Vector3(u / 500 - 1, 1 - v / 750, 0.5)
          .unproject(camera)
          .sub(camera.position);
        const at = way.normalize().multiplyScalar(far).add(camera.position);
        pairs.push({ at: [at.x - left, at.y, at.z], seen: [u, v] });
      }
  return {
    id: `nynyma_rec0040_1_00289_${name}`,
    pairs,
    start: [from[0]! - left, from[1]!, from[2]!],
    masks: [...masks, ...extra],
  };
};

/** Moves all parts of a front drawn at the origin to its place. */
export const place = (to: House, front: House, matrix: Matrix4) => {
  for (const { geometry, look } of front.parts)
    to.add(geometry.applyMatrix4(matrix), look);
};

export type Pane = {
  x: Spot;
  y: Spot;
  /** Where the sashes meet; none for a fixed pane. */
  rail?: number;
  bars?: number;
  look?: Look;
  sill?: boolean;
  outline?: Spot[];
};
/** A sash window set back in the wall, with its sill. Gives its opening. */
export const sash = (
  h: House,
  { x, y, rail = (y[0] + y[1]) / 2, bars = 1, look, sill = true }: Pane
) => {
  const hole = block(x, y).reverse();
  const wood = { tint: 120, ...look };
  // Glass that no photo shows gives back the sky.
  const glass = look?.hidden ? 168 : 58;
  h.reveal(hole, [-0.24, 0], { tint: 62, ...look });
  h.face(block(x, y), -0.23, { ...look, tint: glass });
  const frame = (
    [x0, x1]: Spot,
    [y0, y1]: Spot,
    [z0, z1]: Spot,
    thick: number
  ) =>
    h.slab(block([x0, x1], [y0, y1]), [z0, z1], wood, [
      block([x0 + thick, x1 - thick], [y0 + thick, y1 - thick]),
    ]);
  frame(x, y, [-0.23, -0.12], 0.06);
  frame(
    [x[0] + 0.06, x[1] - 0.06],
    [rail - 0.03, y[1] - 0.05],
    [-0.22, -0.15],
    0.05
  );
  frame(
    [x[0] + 0.06, x[1] - 0.06],
    [y[0] + 0.05, rail + 0.03],
    [-0.225, -0.19],
    0.05
  );
  for (let i = 1; i <= bars; i += 1) {
    const at = x[0] + ((x[1] - x[0]) * i) / (bars + 1);
    h.box([at - 0.014, at + 0.014], [rail, y[1] - 0.08], [-0.225, -0.18], wood);
    h.box([at - 0.014, at + 0.014], [y[0] + 0.08, rail], [-0.228, -0.2], wood);
  }
  if (sill)
    h.box([x[0] - 0.1, x[1] + 0.1], [y[0] - 0.13, y[0]], [-0.2, 0.08], {
      tint: 96,
      ...look,
    });
  return hole;
};

const IRON: Look = { hidden: true, tint: 46 };
/** A bar between two places, square in section. */
export const bar = (
  h: House,
  from: [number, number, number],
  to: [number, number, number],
  thick = 0.03,
  look = IRON
) => {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.clone().sub(a);
  const part = new BoxGeometry(thick, thick, way.length());
  part.applyMatrix4(
    new Matrix4()
      .lookAt(
        b,
        a,
        Math.abs(way.y) > way.length() * 0.99
          ? new Vector3(1, 0, 0)
          : new Vector3(0, 1, 0)
      )
      .setPosition(a.clone().add(b).multiplyScalar(0.5))
  );
  h.add(part, look);
};

/** One balcony of a fire escape: slats, rails with crossed bars, brackets. */
export const balcony = (
  h: House,
  {
    x: [x0, x1],
    y,
    out = 0.95,
    rail = 0.85,
    gap,
  }: {
    x: Spot;
    y: number;
    out?: number;
    rail?: number;
    /** Part of the floor left open for the stair. */
    gap?: Spot;
  }
) => {
  const slats = 8;
  const spans: [Spot, boolean][] = gap
    ? [
        [[x0, gap[0]], true],
        [gap, false],
        [[gap[1], x1], true],
      ]
    : [[[x0, x1], true]];
  for (const [[a, b], isWhole] of spans)
    for (let i = 0; i < slats; i += 1) {
      const z = 0.06 + ((out - 0.1) * i) / (slats - 1);
      if (!isWhole && z > 0.4) continue;
      if (b - a > 0.05) h.box([a, b], [y - 0.012, y], [z, z + 0.045], IRON);
    }
  const panels = Math.max(2, Math.round((x1 - x0) / 1.5));
  for (const z of [0.02, out])
    h.box([x0, x1], [y - 0.07, y - 0.012], [z - 0.012, z + 0.012], IRON);
  for (const up of [rail, 0.42])
    h.box([x0, x1], [y + up, y + up + 0.03], [out - 0.012, out + 0.012], IRON);
  for (const x of [x0, x1])
    for (const up of [rail, 0.42])
      h.box([x - 0.012, x + 0.012], [y + up, y + up + 0.03], [0, out], IRON);
  for (let i = 0; i <= panels; i += 1) {
    const x = x0 + ((x1 - x0) * i) / panels;
    h.box(
      [x - 0.014, x + 0.014],
      [y - 0.07, y + rail],
      [out - 0.014, out + 0.014],
      IRON
    );
    h.box([x - 0.016, x + 0.016], [y - 0.075, y - 0.012], [0, out], IRON);
    bar(h, [x, y - 0.62, 0.01], [x, y - 0.06, out * 0.8], 0.024);
    if (i === panels) continue;
    const next = x0 + ((x1 - x0) * (i + 1)) / panels;
    bar(h, [x, y + 0.02, out], [next, y + rail, out], 0.014);
    bar(h, [x, y + rail, out], [next, y + 0.02, out], 0.014);
  }
};

/** A steep iron stair from one balcony to the next. */
export const stair = (
  h: House,
  [fromX, fromY]: Spot,
  [toX, toY]: Spot,
  z: Spot = [0.48, 0.88]
) => {
  for (const at of z) {
    bar(h, [fromX, fromY, at], [toX, toY, at], 0.045);
    bar(h, [fromX, fromY + 0.75, at], [toX, toY + 0.75, at], 0.018);
  }
  const steps = Math.round(Math.abs(toY - fromY) / 0.23);
  for (let i = 1; i < steps; i += 1) {
    const share = i / steps;
    const x = fromX + (toX - fromX) * share;
    const y = fromY + (toY - fromY) * share;
    h.box([x - 0.09, x + 0.09], [y - 0.012, y + 0.006], z, IRON);
  }
};

export type Board = {
  /** The side that the photos show looks along the row to the left. */
  x: number;
  thick: number;
  /** Outline: out from the wall, up. */
  outline: Spot[];
  /** Number of the photo that shows its lettering best. */
  photo: number;
};
/** A sign that hangs square to the wall. Its lettering is laid on later. */
export const sign = (h: House, { x, thick, outline }: Board) =>
  h.run(outline, [x, x + thick], { hidden: true, tint: 40 });

/**
 * The lettering of such a sign, taken from the photo even where that is masked
 * to keep the sign off the wall behind. The far side reads the right way too.
 */
export const letter = (
  kit: Kit,
  group: Group,
  { x, thick, outline, photo }: Board
) => {
  const { uniforms } = kit.photo(photo);
  const image = uniforms.photo!.value.image as HTMLImageElement;
  const toPhoto = uniforms.toPhoto!.value as Matrix4;
  const [z0, z1] = [0, 1].map((k) =>
    outline.reduce(
      (all, [z]) => (k ? Math.max(all, z) : Math.min(all, z)),
      outline[0]![0]
    )
  ) as Spot;
  const [y0, y1] = [0, 1].map((k) =>
    outline.reduce(
      (all, [, y]) => (k ? Math.max(all, y) : Math.min(all, y)),
      outline[0]![1]
    )
  ) as Spot;
  const FINE = 260;
  const from = document.createElement('canvas');
  [from.width, from.height] = [image.naturalWidth, image.naturalHeight];
  const reader = from.getContext('2d', { willReadFrequently: true })!;
  reader.drawImage(image, 0, 0);
  const source = reader.getImageData(0, 0, from.width, from.height).data;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((z1 - z0) * FINE);
  canvas.height = Math.round((y1 - y0) * FINE);
  const pen = canvas.getContext('2d')!;
  const picture = pen.createImageData(canvas.width, canvas.height);
  for (let v = 0; v < canvas.height; v += 1)
    for (let u = 0; u < canvas.width; u += 1) {
      const seen = new Vector4(
        x,
        y1 - (v + 0.5) / FINE,
        z0 + (u + 0.5) / FINE,
        1
      ).applyMatrix4(toPhoto);
      const px = Math.round((seen.x / seen.w / 2 + 0.5) * from.width);
      const py = Math.round((0.5 - seen.y / seen.w / 2) * from.height);
      const grey = source[(py * from.width + px) * 4 + 1]!;
      picture.data.set([grey, grey, grey, 255], (v * canvas.width + u) * 4);
    }
  pen.putImageData(picture, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new MeshBasicMaterial({ map: texture });
  for (const side of [-1, 1]) {
    // Laid in its own plane first, as somebody sees it who stands before it.
    const shape = new ShapeGeometry(
      new Shape(points(outline.map(([z, y]): Spot => [-side * z, y])))
    );
    const { position, uv } = shape.attributes;
    const start = side < 0 ? -z0 : z1;
    for (let i = 0; i < position!.count; i += 1)
      uv!.setXY(
        i,
        (position!.getX(i) + start) / (z1 - z0),
        (position!.getY(i) - y0) / (y1 - y0)
      );
    shape.rotateY((side * Math.PI) / 2);
    shape.translate(side < 0 ? x - 0.003 : x + thick + 0.003, 0, 0);
    group.add(new Mesh(shape, material));
  }
};

/** What stands before the photos for `lot` alone: side walls, back and roof. */
export const shell = (
  h: House,
  width: number,
  [low, high]: Spot,
  deep = 10,
  look: Look = { hidden: true, tint: 104 }
) => {
  for (const x of [0, width]) {
    const part = new ShapeGeometry(
      new Shape(points(block([0, deep], [low, high])))
    );
    part.rotateY(x ? Math.PI / 2 : -Math.PI / 2);
    part.translate(x, 0, x ? 0 : -deep);
    h.add(part, look);
  }
  h.box([0, width], [high - 0.45, high - 0.4], [-deep, 0], {
    hidden: true,
    tint: 60,
  });
  h.box([0, width], [0, high], [-deep, 0.01 - deep], {
    hidden: true,
    tint: 90,
  });
};
