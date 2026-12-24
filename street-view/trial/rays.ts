/**
 * Tells whether anything of a model stands between a place and the
 * photographer. The triangles hang in a tree of boxes.
 */
const LEAF = 4;

export const rays = (corners: Float32Array) => {
  const count = corners.length / 9;
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  const middles = Float32Array.from({ length: count * 3 }, (_, i) => {
    const [t, axis] = [Math.floor(i / 3), i % 3];
    return (
      corners[t * 9 + axis]! +
      corners[t * 9 + 3 + axis]! +
      corners[t * 9 + 6 + axis]!
    );
  });
  /** Per box: its low and high corner, then where its triangles start and end. */
  const boxes: number[] = [];
  const next: number[] = [];
  const build = (start: number, end: number) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = start; i < end; i += 1)
      for (let k = 0; k < 9; k += 1) {
        const value = corners[order[i]! * 9 + k]!;
        const axis = k % 3;
        if (value < box[axis]!) box[axis] = value;
        if (value > box[axis + 3]!) box[axis + 3] = value;
      }
    const own = next.length;
    next.push(0);
    const isLeaf = end - start <= LEAF;
    boxes.push(...box, isLeaf ? start : -1, end);
    if (!isLeaf) {
      const sizes = [0, 1, 2].map((axis) => box[axis + 3]! - box[axis]!);
      const axis = sizes.indexOf(Math.max(...sizes));
      order
        .subarray(start, end)
        .sort((a, b) => middles[a * 3 + axis]! - middles[b * 3 + axis]!);
      const half = (start + end) >> 1;
      build(start, half);
      build(half, end);
    }
    next[own] = next.length;
  };
  build(0, count);
  const tree = Float32Array.from(boxes);
  const after = Uint32Array.from(next);
  const sorted = new Float32Array(corners.length);
  order.forEach((t, i) =>
    sorted.set(corners.subarray(t * 9, t * 9 + 9), i * 9)
  );

  /** From a place, all the way along (dx, dy, dz). */
  return (
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number
  ): boolean => {
    const [ix, iy, iz] = [1 / dx, 1 / dy, 1 / dz];
    let node = 0;
    while (node < after.length) {
      const b = node * 8;
      const ax = (tree[b]! - x) * ix;
      const bx = (tree[b + 3]! - x) * ix;
      const ay = (tree[b + 1]! - y) * iy;
      const by = (tree[b + 4]! - y) * iy;
      const az = (tree[b + 2]! - z) * iz;
      const bz = (tree[b + 5]! - z) * iz;
      const enter = Math.max(
        Math.min(ax, bx),
        Math.min(ay, by),
        Math.min(az, bz),
        0
      );
      const leave = Math.min(
        Math.max(ax, bx),
        Math.max(ay, by),
        Math.max(az, bz),
        1
      );
      if (enter > leave) {
        node = after[node]!;
        continue;
      }
      node += 1;
      const start = tree[b + 6]!;
      if (start < 0) continue;
      for (let t = start; t < tree[b + 7]!; t += 1) {
        const k = t * 9;
        const [ox, oy, oz] = [sorted[k]!, sorted[k + 1]!, sorted[k + 2]!];
        const e1x = sorted[k + 3]! - ox;
        const e1y = sorted[k + 4]! - oy;
        const e1z = sorted[k + 5]! - oz;
        const e2x = sorted[k + 6]! - ox;
        const e2y = sorted[k + 7]! - oy;
        const e2z = sorted[k + 8]! - oz;
        const px = dy * e2z - dz * e2y;
        const py = dz * e2x - dx * e2z;
        const pz = dx * e2y - dy * e2x;
        const whole = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(whole) < 1e-12) continue;
        const [sx, sy, sz] = [x - ox, y - oy, z - oz];
        const u = (sx * px + sy * py + sz * pz) / whole;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y;
        const qy = sz * e1x - sx * e1z;
        const qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) / whole;
        if (v < 0 || u + v > 1) continue;
        const along = (e2x * qx + e2y * qy + e2z * qz) / whole;
        if (along > 0 && along < 1) return true;
      }
    }
    return false;
  };
};
