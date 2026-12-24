import { ExtrudeGeometry, Group, Shape, Vector2 } from 'three';
import type { PlanPoint } from '../src/planMath.ts';
import type { SceneBuilding, SceneFront } from '../src/scene.ts';
import { stepAreas } from '../src/houses.ts';
import { stoopOf } from '../src/stoop.ts';
import { frontMatrix } from './fronts.ts';
import { box, Pieces } from './pieces.ts';

/**
 * A house stands level on a street that slopes, so the ground falls away from
 * its foot at one end. This is the masonry that shows there.
 */
const DEEP = 1.6;
const THICK = 0.3;
const COLOR = '#5b554e';

type Stands = Pick<SceneBuilding, 'fronts' | 'house'> & {
  rings: PlanPoint[][];
};

export const footing = ({ rings, fronts, house }: Stands) => {
  const group = new Group();
  const walls = new Pieces();
  const steps = house ? stepAreas(house) : [];
  for (const ring of [...rings, ...steps]) {
    const shape = new Shape(ring.map(([x, z]) => new Vector2(x, -z)));
    walls.add(
      'stone',
      COLOR,
      new ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, -DEEP - 0.005, 0)
    );
  }
  group.add(walls.build());
  for (const front of fronts)
    if (!house?.fronts.includes(front.id)) group.add(underFront(front));
  return group;
};

const underFront = (front: SceneFront) => {
  const layout = (front.photo ?? front).layout;
  const pieces = new Pieces();
  const width = layout.wall[2];
  pieces.add('stone', COLOR, box([0, -DEEP, -THICK], [width, 0, 0]));
  const stoop = stoopOf(layout);
  if (stoop) {
    pieces.add(
      'stone',
      COLOR,
      box([stoop.left, -DEEP, 0], [stoop.right, 0, stoop.out])
    );
  }
  return pieces.build(frontMatrix(front));
};
