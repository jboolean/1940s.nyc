import sharp from 'sharp';
import { upscalePrintfile } from './printfileUtils';

describe('upscalePrintfile', () => {
  it.each([
    { width: 30, height: 20, expected: { width: 7200, height: 4800 } },
    { width: 20, height: 30, expected: { width: 4800, height: 7200 } },
    { width: 20, height: 20, expected: { width: 4800, height: 4800 } },
  ])(
    'fits a $width×$height image inside the box turned to its orientation',
    async ({ width, height, expected }) => {
      const image = await sharp({
        create: { width, height, channels: 3, background: '#808080' },
      })
        .jpeg()
        .toBuffer();

      const upscaled = await upscalePrintfile(image, {
        shortSidePx: 4800,
        longSidePx: 7200,
      });

      const {
        width: outWidth,
        height: outHeight,
        format,
        density,
      } = await sharp(upscaled).metadata();
      expect({ width: outWidth, height: outHeight, format, density }).toEqual({
        ...expected,
        format: 'jpeg',
        density: 300,
      });
    }
  );
});
