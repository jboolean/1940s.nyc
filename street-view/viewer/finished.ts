import {
  CanvasTexture,
  DataTexture,
  FloatType,
  LinearFilter,
  RedFormat,
  Vector4,
} from 'three';
import type { PlanPoint } from '../src/planMath.ts';
import type { Scene } from '../src/scene.ts';
import type { HeightAt } from './still.ts';

/**
 * A plan of the block from above that says which buildings are modelled from
 * their photos. The film pass looks every pixel up in it and dims the rest.
 */
const PLAN_PIXELS = 2048;
const HEIGHT_PIXELS = 96;
/** Signs, stoops and fire escapes stand out this far from their wall. */
const REACH_METERS = 3;
const MARGIN_METERS = 20;

export const planOfFinished = (scene: Scene, heightAt: HeightAt) => {
  const others = [
    ...scene.buildings.filter(({ house }) => !house),
    ...scene.masses.map(({ ring }) => ({ rings: [ring] })),
  ].flatMap(({ rings }) => rings);
  const finished = scene.buildings.filter(({ house }) => house);
  const points = [...others, ...finished.flatMap(({ rings }) => rings)].flat();
  const range = (axis: 0 | 1) => {
    const values = points.map((point) => point[axis]);
    return [
      values.reduce((a, b) => Math.min(a, b)) - MARGIN_METERS,
      values.reduce((a, b) => Math.max(a, b)) + MARGIN_METERS,
    ] as const;
  };
  const [west, east] = range(0);
  const [north, south] = range(1);

  const canvas = document.createElement('canvas');
  canvas.width = PLAN_PIXELS;
  canvas.height = PLAN_PIXELS;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, PLAN_PIXELS, PLAN_PIXELS);
  pen.scale(PLAN_PIXELS / (east - west), PLAN_PIXELS / (south - north));
  pen.translate(-west, -north);
  pen.lineJoin = 'round';
  const paint = (ring: PlanPoint[], color: string, reach: number) => {
    pen.fillStyle = color;
    pen.strokeStyle = color;
    pen.lineWidth = reach * 2;
    pen.beginPath();
    ring.forEach(([x, z]) => pen.lineTo(x, z));
    pen.closePath();
    pen.fill();
    if (reach > 0) pen.stroke();
  };
  others.forEach((ring) => paint(ring, '#fff', REACH_METERS));
  for (const { rings, fronts } of finished) {
    rings.forEach((ring) => paint(ring, '#000', 0.1));
    // The strip before its own fronts belongs to it, not to its neighbours.
    for (const { left, right, normal, street } of fronts) {
      if (!street) continue;
      const out = ([x, z]: PlanPoint, by: number): PlanPoint => [
        x + normal[0] * by,
        z + normal[1] * by,
      ];
      const strip = [
        out(left, -1),
        out(right, -1),
        out(right, REACH_METERS * 2),
        out(left, REACH_METERS * 2),
      ];
      paint(strip, '#000', 0);
    }
  }
  const plan = new CanvasTexture(canvas);
  plan.flipY = false;
  plan.generateMipmaps = false;
  plan.minFilter = LinearFilter;

  const heights = new DataTexture(
    Float32Array.from({ length: HEIGHT_PIXELS ** 2 }, (_, index) => {
      const across = ((index % HEIGHT_PIXELS) + 0.5) / HEIGHT_PIXELS;
      const down = (Math.floor(index / HEIGHT_PIXELS) + 0.5) / HEIGHT_PIXELS;
      return heightAt(
        west + across * (east - west),
        north + down * (south - north)
      );
    }),
    HEIGHT_PIXELS,
    HEIGHT_PIXELS,
    RedFormat,
    FloatType
  );
  heights.minFilter = LinearFilter;
  heights.magFilter = LinearFilter;
  heights.needsUpdate = true;
  return {
    plan,
    heights,
    /** West and north edge, then the size, in metres. */
    area: new Vector4(west, north, east - west, south - north),
  };
};
