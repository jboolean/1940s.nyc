/**
 * What a part is made of, for places no photo shows. The textures come from
 * factory/textures.ts: 128 is their mean, 40 their spread.
 */
import list from '../data/textures.json' with { type: 'json' };

export type Material = keyof typeof list | 'glass';
type Grain = (x: number, y: number) => number;
const grains = new Map<string, Grain>([
  // Still panes: a faint slanting shine, no grain.
  ['glass', (x, y) => 1 + 0.1 * Math.sin(1.9 * x + 1.1 * y)],
]);

/** Must have run before a model is built. */
export const loadTextures = () =>
  Promise.all(
    Object.entries(list).map(async ([name, { metres, contrast }]) => {
      const picture = new Image();
      picture.src = `/texture/${name}.png`;
      await picture.decode();
      const { width, height } = picture;
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [width, height];
      const pen = canvas.getContext('2d')!;
      pen.drawImage(picture, 0, 0);
      const { data } = pen.getImageData(0, 0, width, height);
      const round = (at: number, size: number) =>
        ((Math.floor((at / metres) * size) % size) + size) % size;
      grains.set(name, (x, y) => {
        const grey = data[4 * (round(y, height) * width + round(x, width))]!;
        return 1 + (contrast * (grey - 128)) / 40;
      });
    })
  );

/** How much lighter or darker the material is, so far along a face. */
export const grainOf = (name: string): Grain => {
  const grain = grains.get(name);
  if (!grain)
    throw new Error(
      `No texture "${name}": use ${[...grains.keys()].join(', ')}`
    );
  return grain;
};
