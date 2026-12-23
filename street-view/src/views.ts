import { readJson } from './block.ts';
import { viewsFile } from './paths.ts';
import type { Scene } from './scene.ts';
import { streetAxes } from './streetPlan.ts';

export type View = { name: string; query: string };

const EYE = 1.65;
/** How far in from each end of a street its two long views stand. */
const FROM_END = 6;
/** The long views look this far ahead, a little toward the fronts. */
const AHEAD = 30;

/** The fixed views of a block: the chosen ones, and both ways along every street. */
export const viewsOf = async (
  block: number,
  { streets }: Scene
): Promise<View[]> => {
  // From the middle of the road.
  const streetViews = streets.flatMap((street, index): View[] => {
    const { length, at } = streetAxes(street);
    const middle = street.width / 2;
    const spot = (along: number, out: number, height: number) => {
      const [x, z] = at(along, out);
      return [x, height, z].map((value) => value.toFixed(1)).join(',');
    };
    const slug = street.name.toLowerCase().replaceAll(' ', '-');
    return [
      { way: 'right', from: FROM_END, to: FROM_END + AHEAD },
      { way: 'left', from: length - FROM_END, to: length - FROM_END - AHEAD },
    ].map(({ way, from, to }) => ({
      name: `${block}-${index}-${slug}-${way}`,
      query: `block=${block}&eye=${spot(from, middle, EYE)}&toward=${spot(to, middle * 0.6, 3)}&fov=62`,
    }));
  });
  const { views: chosen } = await readJson<{ views: View[] }>(viewsFile);
  return [
    ...chosen.filter(({ name }) => name.startsWith(`${block}-`)),
    ...streetViews,
  ];
};
