import sharp from 'sharp';
import { blockFromArgs } from './block.ts';
import { readBuildings, type Building, type Front } from './buildings.ts';
import { savedFrontMarks } from './frontMarks.ts';
import { GRID_HEIGHT, GRID_WIDTH } from './camera.ts';
import { fitPose } from './frontPose.ts';
import { projectToPhoto, type FrontPose } from './camera.ts';
import { photographedFront } from './measuredFront.ts';
import { photoFile } from './photoStore.ts';
import { dot } from './planMath.ts';
import { directionOf } from './planMath.ts';
import { cornersOf, matchMarks } from './secondFace.ts';
import { findWallLines } from './wallLines.ts';

/**
 * Tells which house of a row a photo marks. For the lot and its neighbours in
 * turn, the camera is solved as if the marked front were that house. The
 * city's outlines and roof heights then say where every roof on the street
 * must meet the sky. Only the right house puts them where the photo has them.
 */
const READER = { model: 'sonnet', effort: 'low' };
const FEET_TO_METERS = 0.3048;
/** The photo is compared column by column, this many grid units apart. */
const COLUMN = 8;
const EDGE = 40;
/** Sky is brighter than this share of the photo's brightest part. */
const SKY_SHARE = 0.72;
/** A roof this near its predicted place, in grid units, agrees. */
const AGREES = 22;
const NEIGHBORS = 2;
/** The best house must win by this share of the columns to overrule. */
const CLEAR_LEAD = 0.12;

const block = blockFromArgs();
const only = process.argv.slice(3).map(Number);
const { parts } = await readBuildings(block);

const heightOf = ({ outline }: Building) =>
  outline.roofHeightFeet && outline.roofHeightFeet * FEET_TO_METERS;

/** For each column, where the sky ends, or null where it never shows. */
const readSkyline = async (identifier: string) => {
  const width = GRID_WIDTH / COLUMN;
  const { data, info } = await sharp(photoFile(identifier))
    .resize({ width, height: GRID_HEIGHT, fit: 'fill' })
    .greyscale()
    .blur(1.2)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const inner = [...data].filter((_, index) => index % 97 === 0);
  const bright = inner.toSorted((a, b) => b - a)[
    Math.floor(inner.length * 0.05)
  ]!;
  const RUN = 12;
  return Array.from({ length: info.width }, (_, column) => {
    if (data[EDGE * info.width + column]! < bright * SKY_SHARE) return null;
    let dark = 0;
    for (let y = EDGE; y < GRID_HEIGHT; y += 1) {
      dark = data[y * info.width + column]! < bright * SKY_SHARE ? dark + 1 : 0;
      if (dark === RUN) return y - RUN;
    }
    return null;
  });
};

const roofline = (
  pose: FrontPose,
  target: Front,
  row: { front: Front; height: number }[]
) => {
  const along = directionOf(target);
  const tops = Array.from(
    { length: GRID_WIDTH / COLUMN },
    () => null as number | null
  );
  for (const { front, height } of row) {
    const [from, to] = [front.left, front.right].map((point) =>
      dot([point[0] - target.left[0], point[1] - target.left[1]], along)
    );
    const STEPS = 60;
    for (let step = 0; step <= STEPS; step += 1) {
      const at = from! + ((to! - from!) * step) / STEPS;
      // Points behind the camera's shoulder project to the wrong side.
      if (Math.abs(Math.atan2(at - pose.across, pose.away) - pose.yaw) > 1) {
        continue;
      }
      const [x, y] = projectToPhoto(pose, [at, height]);
      const column = Math.floor(x / COLUMN);
      if (column < 0 || column >= tops.length) continue;
      tops[column] = Math.min(tops[column] ?? Infinity, y);
    }
  }
  return tops;
};

let wrong = 0;
for (const { buildings } of parts) {
  for (const building of buildings) {
    const lot = building.lots[0]!;
    if (only.length > 0 && !only.includes(lot)) continue;
    const front = photographedFront(building);
    const { photo } = building.record.sources;
    if (!front || !photo) continue;
    const marks = await savedFrontMarks(READER, photo);
    const mark = marks && matchMarks(marks, front.street, [])?.main;
    if (!mark) continue;

    const along = directionOf(front);
    const row = buildings
      .flatMap((other) => {
        const facing = other.fronts.find(
          ({ street }) => street === front.street
        );
        const height = heightOf(other);
        return facing && height
          ? [{ lot: other.lots[0]!, front: facing, height }]
          : [];
      })
      .toSorted((a, b) => dot(a.front.left, along) - dot(b.front.left, along));
    const own = row.findIndex((entry) => entry.lot === lot);
    if (own < 0) continue;
    const skyline = await readSkyline(photo);
    const lines = await findWallLines(photo, cornersOf(mark));

    const scores = row
      .slice(Math.max(0, own - NEIGHBORS), own + NEIGHBORS + 1)
      .map((candidate) => {
        const { pose } = fitPose(
          mark,
          candidate.front.width,
          candidate.height,
          lines
        );
        const tops = roofline(pose, candidate.front, row);
        const gaps = tops.flatMap((top, column) => {
          const sky = skyline[column];
          return top === null || top < EDGE || sky === null ? [] : [sky! - top];
        });
        const shift = gaps.toSorted((a, b) => a - b)[gaps.length >> 1] ?? 0;
        const agreed = gaps.filter((gap) => Math.abs(gap - shift) < AGREES);
        if (process.env.DEBUG === String(lot)) {
          console.log(
            candidate.lot,
            'shift',
            shift,
            'pose',
            JSON.stringify(pose)
          );
          console.log(
            tops
              .map(
                (top, i) =>
                  `${top === null ? '-' : Math.round(top)}/${skyline[i] ?? '-'}`
              )
              .join(' ')
          );
        }
        return {
          lot: candidate.lot,
          shift: Math.round(shift),
          score: gaps.length > 0 ? agreed.length / gaps.length : 0,
        };
      });
    const best = scores.toSorted((a, b) => b.score - a.score)[0]!;
    const ownScore = scores.find((entry) => entry.lot === lot)!.score;
    const isWrong = best.lot !== lot && best.score - ownScore > CLEAR_LEAD;
    if (isWrong) wrong += 1;
    console.log(
      `${isWrong ? 'WRONG HOUSE ' : ''}lot ${lot}: ${scores
        .map(
          (entry) =>
            `${entry.lot} ${Math.round(entry.score * 100)}% (${entry.shift})`
        )
        .join(', ')}${isWrong ? `, looks like lot ${best.lot}` : ''}`
    );
  }
}
console.log(`${wrong} marks look like another house`);
process.exit(wrong > 0 ? 1 : 0);
