/** Puts the pictures of trial/look.ts on one small sheet. */
import path from 'node:path';
import sharp from 'sharp';

const [name] = process.argv.slice(2);
const views = process.env.STREET_VIEW_VIEWS!;
const file = (end: string) => path.join(views, `${name}${end}.jpg`);
const TALL = 640;
const three = await sharp(file('-photo0')).resize({ height: TALL }).toBuffer();
const street = await sharp(file('-street'))
  .resize({ width: 1280 })
  .toBuffer({ resolveWithObject: true });
await sharp({
  create: {
    width: 1280,
    height: TALL + street.info.height,
    channels: 3,
    background: '#000',
  },
})
  .composite([
    { input: three, left: 0, top: 0 },
    { input: street.data, left: 0, top: TALL },
  ])
  .jpeg({ quality: 82 })
  .toFile(file(''));
console.log(file(''));
