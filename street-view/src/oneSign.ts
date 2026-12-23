import sharp from 'sharp';
import type { SceneBuilding } from './scene.ts';

/** Signs further apart than this along a street are two, however alike. */
const SAME_STREET_METERS = 10;
/** Boards closer together than this are one, whatever they show. */
const TOUCHING_METERS = 1.2;
/** Two boards of one sign are nearly as wide as each other. */
const SAME_WIDTH = 1.4;
/** Two pictures that agree this well are of one sign. */
const ALIKE = 0.3;
/** One sign is placed at much the same height by every photo. */
const SAME_HEIGHT_METERS = 1.2;
const SIZE = { width: 64, height: 32 };

/** A small picture with its light and contrast taken out. */
const printOf = async (file: string) => {
  const data = await sharp(file)
    .greyscale()
    .resize(SIZE.width, SIZE.height, { fit: 'fill' })
    .raw()
    .toBuffer();
  const mean = data.reduce((sum, value) => sum + value, 0) / data.length;
  const off = [...data].map((value) => value - mean);
  const size = Math.hypot(...off) || 1;
  return off.map((value) => value / size);
};

/**
 * The photos of the walls beside each other show one sign, and each places it
 * a few metres apart. It hangs once: at the middle one of those places, or
 * before the wall that it lies further inside of. Works in place.
 */
export const hangOnce = async (
  buildings: SceneBuilding[],
  pictureOf: (id: string) => string
) => {
  const all = [];
  for (const front of buildings.flatMap(({ fronts }) => fronts)) {
    const [dx, dz] = [0, 1].map((at) => front.right[at]! - front.left[at]!);
    const width = Math.hypot(dx!, dz!);
    for (const sign of front.hanging ?? []) {
      const out = (sign.from + sign.to) / 2;
      const at = [
        front.left[0] + (dx! / width) * sign.x + front.normal[0] * out,
        front.left[1] + (dz! / width) * sign.x + front.normal[1] * out,
      ] as const;
      all.push({
        front,
        sign,
        at,
        /** Along the street, the same way for every front of one side. */
        along: (at[0] * dx! + at[1] * dz!) / width,
        inside: Math.min(sign.x, width - sign.x),
        print: await printOf(pictureOf(sign.id)),
      });
    }
  }
  const groups: (typeof all)[] = [];
  // The largest first, and each is held against a group's first only, so that
  // signs that stand in a row are not chained into one.
  const wide = ({ sign }: { sign: { from: number; to: number } }) =>
    sign.to - sign.from;
  for (const one of all.toSorted((a, b) => wide(b) - wide(a))) {
    const group = groups.find((members) =>
      members.some(({ sign, at, print }, index) => {
        const apart = Math.hypot(at[0] - one.at[0], at[1] - one.at[1]);
        const higher =
          (one.sign.bottom + one.sign.top - sign.bottom - sign.top) / 2;
        return (
          Math.abs(higher) < SAME_HEIGHT_METERS &&
          sign.to - sign.from < (one.sign.to - one.sign.from) * SAME_WIDTH &&
          ((index === 0 && apart < TOUCHING_METERS) ||
            (apart < SAME_STREET_METERS &&
              print.reduce((sum, v, i) => sum + v * one.print[i]!, 0) > ALIKE))
        );
      })
    );
    if (group) group.push(one);
    else groups.push([one]);
  }
  for (const members of groups) {
    const ordered =
      members.length > 2
        ? members.toSorted((a, b) => a.along - b.along)
        : members.toSorted((a, b) => a.inside - b.inside);
    const kept =
      ordered[
        members.length > 2 ? Math.floor(ordered.length / 2) : ordered.length - 1
      ];
    for (const { front, sign } of members)
      if (sign !== kept!.sign)
        front.hanging = front.hanging!.filter((it) => it !== sign);
  }
};
