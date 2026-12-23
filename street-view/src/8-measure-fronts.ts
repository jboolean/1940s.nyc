import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { blockFromArgs, writeJson } from './block.ts';
import { readBuildings, type Front } from './buildings.ts';
import { layOutFront, type Box } from './frontLayout.ts';
import { markFronts, type FrontMark } from './frontMarks.ts';
import { fitPose, fitSecondPose } from './frontPose.ts';
import { projectToPhoto, type FrontPose } from './camera.ts';
import {
  measuredFrontFile,
  normalizeLayout,
  photographedFront,
  settledPose,
  settleHeight,
  settleWall,
  type MeasuredFront,
} from './measuredFront.ts';
import { estimateHeight } from './kitLayout.ts';
import { mapFloors, photoContext, readLots } from './photoContext.ts';
import {
  cornersOf,
  describeSecondFaces,
  matchMarks,
  secondFaces,
  turnPose,
  type MeasuredSecondFace,
  type SecondFace,
} from './secondFace.ts';
import { findWallLines } from './wallLines.ts';

const FEET_TO_METERS = 0.3048;
/** The cheapest model that passed on the 8 trial fronts. */
const READER = { model: 'sonnet', effort: 'low' };

/** Window columns closer than this mean that several houses were marked. */
const MIN_COLUMN_METERS = 1;

/** Closer to a wall's own plane than this, its picture is a smear. */
const MIN_AWAY_METERS = 1;

const block = blockFromArgs();

/** Places a second face from the front's camera; needs no further answer. */
const measureSecond = async (
  identifier: string,
  pose: FrontPose,
  front: Front,
  { mark, face }: { mark: FrontMark; face: SecondFace },
  obstacles: Box[]
): Promise<MeasuredSecondFace | null> => {
  const start = turnPose(pose, front, face);
  if (start.away < MIN_AWAY_METERS) return null;
  const at = face.end === 'left' ? 0 : front.width;
  const corners = cornersOf(mark);
  const settled = fitSecondPose(
    start,
    face.width,
    {
      end: face.end === 'left' ? 'right' : 'left',
      top: projectToPhoto(pose, [at, pose.height]),
      bottom: projectToPhoto(pose, [at, 0]),
    },
    face.street ? corners[face.end === 'left' ? 0 : 1] : null,
    await findWallLines(identifier, corners)
  );
  return {
    end: face.end,
    street: face.street,
    pose: settled,
    corners,
    obstacles,
  };
};

const only = process.argv.slice(3).map(Number);
const { parts } = await readBuildings(block);
const lots = await readLots(block);
const failed: string[] = [];
let measured = 0;

const all = parts.flatMap(({ buildings }) => buildings);
for (const building of all) {
  const lot = building.lots[0]!;
  const { record, outline } = building;
  const front = photographedFront(building);
  if (only.length > 0 && !only.includes(lot)) continue;
  if (record.status !== 'observed' || !front) continue;
  const identifier = record.sources.photo!;
  const index = lots.findIndex(({ photo }) => photo.lot === lot);
  const context = photoContext(lots, index);
  const { house } = lots[index]!;
  const isChecked = house?.wrong.includes('front') ?? false;

  const faces = secondFaces(building, front, all);
  const marks = await markFronts(
    identifier,
    [
      context,
      describeSecondFaces(faces),
      house ? '' : `Found earlier: ${record.reading.target.why}`,
    ]
      .filter(Boolean)
      .join('\n'),
    READER,
    'mark fronts',
    isChecked
  );
  const matched = marks && matchMarks(marks, front.street, faces);
  if (!matched) {
    failed.push(`lot ${lot}: no front could be marked`);
    continue;
  }
  const { main: mark, second } = matched;
  const lines = await findWallLines(identifier, cornersOf(mark));
  const knownHeight =
    outline.roofHeightFeet && outline.roofHeightFeet * FEET_TO_METERS;
  const fitted = fitPose(mark, front.width, knownHeight, lines);
  const answer = await layOutFront(
    identifier,
    fitted.pose,
    front.width,
    `Building: ${record.address}${house ? ` (${house.which})` : ''}, front about ${front.width.toFixed(1)} metres wide, ${mapFloors(outline) ?? 'unknown'} floors`,
    READER,
    'lay out fronts',
    isChecked
  );
  if (!answer) {
    failed.push(`lot ${lot}: no valid layout`);
    continue;
  }
  const { pose, layout } = answer;
  const wall = settleWall(
    layout,
    pose,
    front.width,
    knownHeight ?? estimateHeight(record.reading.building)
  );
  const [left, top, right, bottom] = wall;
  const height = settleHeight(
    ((bottom - top) * front.width) / (right - left),
    knownHeight
  );
  const normal = normalizeLayout(layout, wall, front.width, height);
  const file = measuredFrontFile(block, lot);
  await mkdir(path.dirname(file), { recursive: true });
  const settled = settledPose({ pose, wall, width: front.width, height });
  await writeJson(file, {
    lot,
    identifier,
    street: front.street,
    width: front.width,
    height,
    pose,
    wall,
    layout: normal,
    second:
      second &&
      (await measureSecond(
        identifier,
        settled,
        front,
        second,
        marks.obstacles
      )),
  } satisfies MeasuredFront);
  measured += 1;
  const { columns } = normal;
  if (
    columns.length > 1 &&
    (columns.at(-1)![0] - columns[0]![0]) / (columns.length - 1) <
      MIN_COLUMN_METERS
  ) {
    console.warn(
      `CHECK lot ${lot}: its windows are too close together; the marks may cover several houses or another street's front`
    );
  }
  console.log(
    `lot ${lot}: ${normal.columns.length} columns, ${normal.rows.length} rows, ${height.toFixed(1)} m high, ${lines.length} lines`
  );
}
console.log(`${measured} fronts measured`);
if (failed.length > 0) {
  console.error(failed.join('\n'));
  process.exitCode = 1;
}
// OpenCV keeps the process alive.
process.exit();
