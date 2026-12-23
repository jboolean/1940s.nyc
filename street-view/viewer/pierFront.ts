import { Shape } from 'three';
import type { FrontLayout } from '../src/frontLayout.ts';
import type { Look } from '../src/scene.ts';
import { slab, type Opening } from './facade.ts';
import { box, type Pieces } from './pieces.ts';

const BATTEN = { step: 0.7, width: 0.05, out: 0.012 };
const POST = { width: 0.34, out: 0.14 };
/** Half of the sheds carry a low gable over their middle. */
const GABLE = { share: 0.5, half: 6.5, shoulder: 0.5, rise: 1.9, out: 0.2 };

/** The gable starts behind the cornice, so that no light shows under it. */
const FOOT = 0.4;

/** The frame and the sheet metal of a pier shed. */
export const addPierFront = (
  pieces: Pieces,
  layout: FrontLayout,
  openings: Opening[],
  look: Look,
  random: () => number
) => {
  const [, , width, height] = layout.wall;
  const { wall, trim } = look.colors;
  const doors = openings.filter(({ kind }) => kind === 'garage-door');
  const head = Math.max(...doors.map(({ top }) => top)) + 0.35;
  const eaves = height - (layout.cornice?.[1] ?? 0);
  pieces.add(
    'paint',
    trim,
    box([0, head, 0], [width, head + 0.35, 0.1]),
    box([0, 0, 0], [width, 0.3, 0.02])
  );
  const posts = [
    0,
    ...doors
      .slice(1)
      .map((door, index) => (doors[index]!.right + door.left) / 2),
    width,
  ];
  for (const middle of posts) {
    const from = Math.min(
      width - POST.width,
      Math.max(0, middle - POST.width / 2)
    );
    pieces.add(
      'paint',
      trim,
      box([from, 0, 0], [from + POST.width, eaves, POST.out])
    );
  }
  for (let x = BATTEN.step; x < width; x += BATTEN.step) {
    const hits = openings.some(
      ({ left, right, bottom }) =>
        bottom > head && x > left - BATTEN.width && x < right + BATTEN.width
    );
    if (hits) continue;
    pieces.add(
      'paint',
      wall,
      box([x, head + 0.35, 0], [x + BATTEN.width, eaves, BATTEN.out])
    );
  }
  if (width < 3 * GABLE.half || random() > GABLE.share) return;
  const middle = width / 2;
  const gable = new Shape()
    .moveTo(middle - GABLE.half, height - FOOT)
    .lineTo(middle + GABLE.half, height - FOOT)
    .lineTo(middle + GABLE.half, height + GABLE.shoulder)
    .lineTo(middle, height + GABLE.rise)
    .lineTo(middle - GABLE.half, height + GABLE.shoulder)
    .closePath();
  pieces.add('paint', wall, slab(gable, GABLE.out));
};
