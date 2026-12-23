import { ConeGeometry, CylinderGeometry, Vector3 } from 'three';
import { inside, type PlanPoint } from '../src/planMath.ts';
import type { SceneMass } from '../src/scene.ts';
import { seeded } from '../src/seed.ts';
import { bar, box, Pieces } from './pieces.ts';

/** Houses at least this tall often had a water tank on the roof. */
const TANK = { over: 17, share: 0.6, radius: 1.8, high: 3.2, legs: 2.4 };

/**
 * What stands on the roofs of the houses across the streets: chimneys, stair
 * heads and water tanks, so that no skyline is one straight line. All invented.
 */
export const roofThings = (masses: SceneMass[]) => {
  const pieces = new Pieces();
  for (const { ring, height, look } of masses) {
    if (look.isPier) continue;
    const corners = ring.slice(1);
    const centre = [0, 1].map(
      (axis) =>
        corners.reduce((sum, point) => sum + point[axis]!, 0) / corners.length
    ) as PlanPoint;
    const key = `roof ${centre.map(Math.round).join()}`;
    const roof = height - 0.5;
    /** A spot between the middle of the roof and one of its corners. */
    const spot = (detail: string, share: number): PlanPoint | null => {
      const corner = corners[Math.floor(seeded(key, detail) * corners.length)]!;
      const at = centre.map(
        (value, axis) => value + (corner[axis]! - value) * share
      ) as PlanPoint;
      return inside(at, ring) ? at : null;
    };
    for (const index of [1, 2, 3]) {
      const at = spot(`chimney ${index}`, 0.8);
      if (!at) continue;
      const [x, z] = at;
      const top = height + 0.6 + seeded(key, 'tall', index) * 1.2;
      pieces.add(
        'brick',
        '#5d4033',
        box([x - 0.35, roof, z - 0.35], [x + 0.35, top, z + 0.35])
      );
    }
    const head = spot('stair head', 0.35);
    if (head && seeded(key, 'has head') < 0.6) {
      const [x, z] = head;
      pieces.add(
        'brick',
        '#6b5a50',
        box([x - 1.5, roof, z - 1.2], [x + 1.5, height + 2.1, z + 1.2])
      );
    }
    const tank = spot('tank', 0.45);
    if (tank && height > TANK.over && seeded(key, 'has tank') < TANK.share) {
      const [x, z] = tank;
      const { radius, high, legs } = TANK;
      const base = roof + legs;
      pieces.add(
        'paint',
        '#56483a',
        new CylinderGeometry(radius, radius * 1.05, high, 12).translate(
          x,
          base + high / 2,
          z
        ),
        new ConeGeometry(radius * 1.12, 1.1, 12).translate(
          x,
          base + high + 0.55,
          z
        )
      );
      for (const [dx, dz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pieces.add(
          'iron',
          '#2f2c28',
          bar(
            new Vector3(x + dx! * 1.4, roof, z + dz! * 1.4),
            new Vector3(x + dx! * 1.1, base, z + dz! * 1.1),
            0.16
          )
        );
      }
    }
  }
  return pieces.build();
};
