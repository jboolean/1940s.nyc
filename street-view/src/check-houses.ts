/**
 * Says how the models of a block fit the map: what each was stretched by, and
 * whether its steps had to be drawn together. Fails for a model that is not
 * baked, names a front that does not exist, or is stretched too far.
 * Usage: node src/check-houses.ts <block>
 */
import { blockFromArgs } from './block.ts';
import { readHouseList, readScene } from './houseStore.ts';

/** More than this shows, or means that a wrong front was named. */
const MOST = 0.08;

const block = blockFromArgs();
const { buildings } = await readScene(block);
for (const { model, fronts } of await readHouseList(block)) {
  const house = buildings.find(
    (each) => each.house?.facts.name === model
  )?.house;
  const missing = fronts.filter(
    (id) => !buildings.some((each) => each.fronts.some((one) => one.id === id))
  );
  if (!house || missing.length > 0) {
    console.error(`${model}: not baked, or no front ${missing.join(', ')}`);
    process.exitCode = 1;
    continue;
  }
  const { facts, fit, steps } = house;
  const said = [
    `width ${facts.width.toFixed(2)} to ${(facts.width * fit.across).toFixed(2)} m`,
    `height ${facts.roof.toFixed(2)} to ${(facts.roof * fit.up).toFixed(2)} m`,
    `steps x ${steps.share.toFixed(2)}`,
  ];
  const isFar = [fit.across, fit.up].some((by) => Math.abs(by - 1) > MOST);
  if (isFar) process.exitCode = 1;
  console.log(`${model}: ${said.join(', ')}${isFar ? '  TOO FAR' : ''}`);
}
