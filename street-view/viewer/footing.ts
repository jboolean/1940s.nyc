import { ExtrudeGeometry, Shape, Vector2 } from 'three';
import { stepAreas, type House } from '../src/houses.ts';
import type { PlanPoint } from '../src/planMath.ts';
import { Pieces } from './pieces.ts';

/**
 * A house stands level on a street that slopes, so the ground falls away from
 * its foot at one end. This is the masonry that shows there, under a model and
 * its steps.
 */
const DEEP = 1.6;
const COLOR = '#5b554e';

export const footing = (house: House, rings: PlanPoint[][]) => {
  const walls = new Pieces();
  for (const ring of [...rings, ...stepAreas(house)]) {
    const shape = new Shape(ring.map(([x, z]) => new Vector2(x, -z)));
    walls.add(
      'stone',
      COLOR,
      new ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, -DEEP - 0.005, 0)
    );
  }
  return walls.build();
};
