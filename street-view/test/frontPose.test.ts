import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitPose, projectFront } from '../src/frontPose.ts';
import { type FrontPose } from '../src/camera.ts';

const WIDTH = 12;
const truth: FrontPose = {
  across: -2,
  away: 18,
  yaw: 0.45,
  pitch: 0.12,
  roll: 0,
  height: 15,
  eyeHeight: 1.5,
};

for (const [name, footError] of [
  ['exact corners', 0],
  ['a foot marked at the roof of a parked car', 60],
] as const) {
  test(`finds the camera from ${name}`, () => {
    const [topLeft, topRight, bottomRight, bottomLeft] = projectFront(
      truth,
      WIDTH
    );
    // Level and upright edges on the wall, as the line finder returns them.
    const lines = [0.2, 0.5, 0.8].flatMap((share) => {
      const mix = (a: number[], b: number[], at: number): [number, number] => [
        a[0]! + (b[0]! - a[0]!) * at,
        a[1]! + (b[1]! - a[1]!) * at,
      ];
      return [
        {
          from: mix(topLeft, bottomLeft, share),
          to: mix(topRight, bottomRight, share),
        },
      ];
    });
    const { pose } = fitPose(
      {
        street: '',
        kind: 'street',
        confidence: 'high',
        topLeft,
        topRight,
        bottomRight: [bottomRight[0], bottomRight[1] - footError],
        bottomLeft: [bottomLeft[0], bottomLeft[1] - footError],
      },
      WIDTH,
      truth.height,
      footError > 0 ? lines.slice(0, 1) : []
    );
    assert.ok(Math.abs(pose.height - truth.height) < 0.6, `${pose.height}`);
    assert.ok(Math.abs(pose.away - truth.away) < 1.5, `${pose.away}`);
  });
}
