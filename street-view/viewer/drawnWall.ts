import { BufferGeometry, Float32BufferAttribute, Mesh, Shape } from 'three';
import type { Group } from 'three';
import { ShapeGeometry } from 'three';
import type { Opening } from './facade.ts';
import { kitMaterials, type KitMaterial } from './materials.ts';

/** The wall is built in squares no bigger than this, so that dirt can vary. */
const PATCH = 1.6;
const NEAR = 0.1;
/** Rain washes soot off the sills, down and a little to the sides. */
const STREAK = { side: 0.22, down: 0.9, strength: 0.42 };
const FOOT = { height: 0.7, strength: 0.22 };
const EAVES = { height: 0.9, strength: 0.2 };
const BROAD = { size: 3.2, strength: 0.44 };
const RUN = { size: 0.9, strength: 0.24 };

const smooth = (t: number) => t * t * (3 - 2 * t);
/** A smooth random value from -0.5 to 0.5 that depends only on the place. */
const noise = (seed: number, x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - i), smooth(y - j)];
  // A hash of text is far too slow for every corner of every wall.
  const at = (a: number, b: number) => {
    const wave =
      Math.sin((i + a) * 127.1 + (j + b) * 311.7 + (seed % 97) * 74.7) *
      43758.5;
    return wave - Math.floor(wave);
  };
  const low = at(0, 0) * (1 - u) + at(1, 0) * u;
  const high = at(0, 1) * (1 - u) + at(1, 1) * u;
  return low * (1 - v) + high * v - 0.5;
};

/** Lines to cut the wall along: the needed ones, and others for the dirt. */
const cuts = (size: number, needed: number[], extra: number[]) => {
  const lines = [0, size, ...needed].filter((at) => at >= 0 && at <= size);
  for (const at of extra) {
    if (
      at > 0 &&
      at < size &&
      lines.every((line) => Math.abs(line - at) > NEAR)
    )
      lines.push(at);
  }
  const sorted = [...new Set(lines)].toSorted((a, b) => a - b);
  return sorted.flatMap((at, index) => {
    const next = sorted[index + 1];
    if (next === undefined) return [at];
    const parts = Math.ceil((next - at) / PATCH);
    return Array.from(
      { length: parts },
      (_, part) => at + ((next - at) * part) / parts
    );
  });
};

/** A flat wall with holes, in patches. */
export const patchedWall = (
  width: number,
  height: number,
  openings: Opening[]
): BufferGeometry[] => {
  const xs = cuts(
    width,
    openings.flatMap(({ left, right }) => [left, right]),
    openings.flatMap(({ left, right }) => [
      left - STREAK.side,
      right + STREAK.side,
    ])
  );
  const ys = cuts(
    height,
    openings.flatMap(({ bottom, top }) => [bottom, top]),
    [
      FOOT.height,
      height - EAVES.height,
      ...openings.map(({ bottom }) => bottom - STREAK.down),
    ]
  );
  const positions: number[] = [];
  for (const [column, left] of xs.slice(0, -1).entries()) {
    for (const [row, bottom] of ys.slice(0, -1).entries()) {
      const [right, top] = [xs[column + 1]!, ys[row + 1]!];
      const [x, y] = [(left + right) / 2, (bottom + top) / 2];
      if (
        openings.some(
          (hole) =>
            x > hole.left && x < hole.right && y > hole.bottom && y < hole.top
        )
      )
        continue;
      positions.push(left, bottom, 0, right, bottom, 0, right, top, 0);
      positions.push(left, bottom, 0, right, top, 0, left, top, 0);
    }
  }
  const wall = new BufferGeometry();
  wall.setAttribute('position', new Float32BufferAttribute(positions, 3));
  wall.computeVertexNormals();
  // The corners that an arch leaves in its square hole.
  const corners = openings
    .filter(({ arch }) => arch > 0)
    .map(({ left, right, top, arch }) =>
      new ShapeGeometry(
        new Shape()
          .moveTo(left, top - arch)
          .quadraticCurveTo((left + right) / 2, top + arch, right, top - arch)
          .lineTo(right, top)
          .lineTo(left, top)
          .closePath(),
        6
      ).toNonIndexed()
    );
  for (const corner of corners) corner.deleteAttribute('uv');
  return [wall, ...corners];
};

/** Soot under the sills and the cornice, splashes at the foot, damp all over. */
export const weatherWall = (
  group: Group,
  material: KitMaterial,
  height: number,
  openings: Opening[],
  seed: number
) => {
  const windows = openings.filter(({ kind }) => kind === 'window');
  for (const mesh of group.children) {
    if (!(mesh instanceof Mesh) || mesh.material !== kitMaterials[material])
      continue;
    const geometry = mesh.geometry as BufferGeometry;
    const position = geometry.getAttribute('position');
    const color = geometry.getAttribute('color');
    for (let index = 0; index < position.count; index += 1) {
      const [x, y] = [position.getX(index), position.getY(index)];
      const streak = Math.max(
        0,
        ...windows.map(({ left, right, bottom }) =>
          x > left - 0.03 &&
          x < right + 0.03 &&
          y <= bottom &&
          y > bottom - STREAK.down
            ? 1 - (bottom - y) / STREAK.down
            : 0
        )
      );
      const shade =
        1 +
        noise(seed, x / BROAD.size, y / BROAD.size) * BROAD.strength +
        noise(seed + 7, x / RUN.size, y / 6) * RUN.strength -
        streak * STREAK.strength -
        Math.max(0, 1 - y / FOOT.height) * FOOT.strength -
        Math.max(0, 1 - (height - y) / EAVES.height) * EAVES.strength;
      color.setXYZ(
        index,
        color.getX(index) * shade,
        color.getY(index) * shade,
        color.getZ(index) * shade
      );
    }
  }
};
