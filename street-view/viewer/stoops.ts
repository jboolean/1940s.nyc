import { CylinderGeometry, SphereGeometry, Vector3 } from 'three';
import type { Look } from '../src/scene.ts';
import { FENCE, RAIL_METERS, type Stoop } from '../src/stoop.ts';
import { bar, box, Pieces } from './pieces.ts';

const CHEEK = 0.16;

/** The solid steps of a stoop, without color or rails. */
export const stoopSteps = ({ left, right, rise, steps, tread }: Stoop) =>
  Array.from({ length: steps }, (_, index) =>
    box(
      [left, 0, index === 0 ? 0 : tread * index],
      [right, (rise * (steps - index)) / steps, tread * (index + 1.4)]
    )
  );

/** Handrails with newel posts at the foot. */
export const addRails = (pieces: Pieces, stoop: Stoop, iron: string) => {
  const { left, right, rise, steps, out } = stoop;
  for (const x of [left + 0.05, right - 0.05]) {
    const top = new Vector3(x, rise + RAIL_METERS, 0.08);
    const foot = new Vector3(x, 1.02, out - 0.12);
    pieces.add('iron', iron, bar(top, foot, 0.045));
    for (let index = 1; index < steps * 2; index += 1) {
      const share = index / (steps * 2);
      const at = top.clone().lerp(foot, share);
      pieces.add(
        'iron',
        iron,
        bar(new Vector3(x, at.y - RAIL_METERS, at.z), at, 0.018)
      );
    }
    pieces.add(
      'iron',
      iron,
      new CylinderGeometry(0.085, 0.1, 1.05, 10).translate(x, 0.525, out),
      new CylinderGeometry(0.13, 0.13, 0.06, 10).translate(x, 1.06, out),
      new CylinderGeometry(0.13, 0.15, 0.12, 10).translate(x, 0.06, out),
      new SphereGeometry(0.1, 12, 8).translate(x, 1.17, out)
    );
  }
};

/** A drawn stoop: steps with nosings, side walls and iron rails. */
export const addStoop = (pieces: Pieces, stoop: Stoop, look: Look) => {
  const { left, right, rise, steps, tread } = stoop;
  pieces.add('stucco', look.colors.stone, ...stoopSteps(stoop));
  for (let index = 0; index < steps; index += 1) {
    const top = (rise * (steps - index)) / steps;
    pieces.add(
      'stone',
      look.colors.stone,
      box(
        [left - 0.02, top - 0.045, tread * index],
        [right + 0.02, top + 0.004, tread * (index + 1.4) + 0.03]
      )
    );
  }
  pieces.add(
    'stucco',
    look.colors.stone,
    box([left - CHEEK, 0, 0], [left, rise * 0.96, tread * 1.2]),
    box([right, 0, 0], [right + CHEEK, rise * 0.96, tread * 1.2])
  );
  addRails(pieces, stoop, look.colors.iron);
};

const BAR = { apart: 0.125, thick: 0.017, post: 0.055 };

/** An iron fence along a front, open where the stoop comes through. */
export const addFence = (
  pieces: Pieces,
  width: number,
  stoop: Stoop | null,
  iron: string
) => {
  const { out, height } = FENCE;
  const gap = stoop
    ? [stoop.left - CHEEK, stoop.right + CHEEK]
    : [width * 0.62, width * 0.62 + 0.95];
  const spans = [
    [0.03, gap[0]!],
    [gap[1]!, width - 0.03],
  ].filter(([from, to]) => to! - from! > 0.4) as [number, number][];
  const at = (x: number, y: number) => new Vector3(x, y, out);
  for (const [from, to] of spans) {
    for (const y of [0.12, height * 0.86]) {
      pieces.add('iron', iron, bar(at(from, y), at(to, y), 0.03));
    }
    const count = Math.round((to - from) / BAR.apart);
    for (let index = 0; index <= count; index += 1) {
      const x = from + ((to - from) * index) / count;
      const isEnd = index === 0 || index === count;
      pieces.add(
        'iron',
        iron,
        bar(
          at(x, 0),
          at(x, height + (isEnd ? 0.12 : 0)),
          isEnd ? BAR.post : BAR.thick
        )
      );
      if (isEnd) {
        pieces.add(
          'iron',
          iron,
          new SphereGeometry(0.05, 8, 6).translate(x, height + 0.15, out)
        );
      }
    }
  }
};
