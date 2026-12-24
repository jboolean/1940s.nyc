import { likeness, type FaceTexture } from './faceTexture.ts';
import { keyOf, type Placement } from './planCamera.ts';
import type { MapFace } from './wallViews.ts';

/**
 * Chooses one place for every photo of a block at once. Neighbouring photos
 * show the same houses, so the right places are those that agree: a house is
 * as high in one photo as in the next, looks the same, and bears the same
 * names.
 */
export type Candidate = {
  identifier: string;
  places: Placement[];
  /** The words on each wall. */
  words: Map<number, Set<string>>;
  textureOf: (place: number, face: MapFace) => FaceTexture | null;
};
export type Choice = {
  place: Placement;
  /** By a wall's number, how sure its faces are, from 0 to 1. */
  sureness: Map<number, number>;
};

const HEIGHT = { usual: 0.15, most: 2 };
/** How alike two pictures of different houses are, and what more counts. */
const ALIKE = { usual: 0.24, weight: 5, least: -0.5, most: 2 };
const WORD = { same: -2, beside: 0.5, elsewhere: 2, photos: 6 };
/** Costs are not quite independent, so they count for less than they say. */
const HEAT = { first: 6, last: 1.6, rounds: 24 };
/** What the other photos say counts so much against the photo itself. */
const OTHERS = 1;
/** However much they say, they outweigh no more than this. */
const MOST_FROM_OTHERS = 10;

const areBeside = (a: MapFace, b: MapFace) =>
  a.street !== null &&
  a.street === b.street &&
  Math.min(
    Math.hypot(a.left[0] - b.right[0], a.left[1] - b.right[1]),
    Math.hypot(a.right[0] - b.left[0], a.right[1] - b.left[1])
  ) < 2;

const heightCost = (
  a: { up: number; isCut: boolean } | undefined,
  b: { up: number; isCut: boolean } | undefined
) => {
  if (!a || !b || (a.isCut && b.isCut)) return 0;
  const off = Math.log(Math.max(0.5, a.up) / Math.max(0.5, b.up));
  // A wall that is cut off is at least as high as it shows.
  if ((a.isCut && off < 0) || (b.isCut && off > 0)) return 0;
  return Math.min(HEIGHT.most, (off / HEIGHT.usual) ** 2 / 2);
};

export const chooseTogether = (photos: Candidate[]): (Choice | null)[] => {
  const counts = new Map<string, number>();
  for (const { words } of photos)
    for (const word of new Set([...words.values()].flatMap((one) => [...one])))
      counts.set(word, (counts.get(word) ?? 0) + 1);
  const isTelling = (word: string) => counts.get(word)! <= WORD.photos;
  const fronts = photos.map(({ places }) =>
    places.map(
      ({ assignment }) =>
        new Set([...assignment.values()].flat().filter(({ street }) => street))
    )
  );
  const everywhere = fronts.map(
    (places) => new Set(places.flatMap((faces) => [...faces]))
  );
  const seen = new Map<string, number | null>();
  const textures = new Map<string, FaceTexture | null>();
  const texture = (photo: number, place: number, face: MapFace) => {
    const key = `${photo} ${place} ${face.key}`;
    if (!textures.has(key))
      textures.set(key, photos[photo]!.textureOf(place, face));
    return textures.get(key)!;
  };
  const likenessOf = (
    [p, i]: [number, number],
    [q, j]: [number, number],
    face: MapFace
  ) => {
    const key = `${p} ${i} ${q} ${j} ${face.key}`;
    if (!seen.has(key)) {
      const [a, b] = [texture(p, i, face), texture(q, j, face)];
      seen.set(key, a && b ? likeness(a, b) : null);
    }
    return seen.get(key)!;
  };
  const links: { p: number; q: number; costs: number[][] }[] = [];
  for (const [p, one] of photos.entries())
    for (const [q, other] of photos.entries()) {
      if (q <= p) continue;
      const shared = [...one.words].flatMap(([a, words]) =>
        [...other.words].flatMap(([b, others]) =>
          [...words].some((word) => isTelling(word) && others.has(word))
            ? [[a, b] as const]
            : []
        )
      );
      const mayShare = [...everywhere[p]!].some((face) =>
        everywhere[q]!.has(face)
      );
      if (!mayShare && shared.length === 0) continue;
      const costs = one.places.map((a, i) =>
        other.places.map((b, j) => {
          let cost = 0;
          let alike = 0;
          for (const face of fronts[p]![i]!) {
            if (!fronts[q]![j]!.has(face)) continue;
            cost += heightCost(a.tops.get(face), b.tops.get(face));
            const found = likenessOf([p, i], [q, j], face);
            if (found !== null)
              alike += Math.max(
                ALIKE.least,
                Math.min(ALIKE.most, ALIKE.weight * (found - ALIKE.usual))
              );
          }
          for (const [wall, wallThere] of shared) {
            const [here, there] = [
              a.assignment.get(wall) ?? [],
              b.assignment.get(wallThere) ?? [],
            ];
            if (here.length === 0 || there.length === 0) continue;
            cost += here.some((face) => there.includes(face))
              ? WORD.same
              : here.some((face) => there.some((to) => areBeside(face, to)))
                ? WORD.beside
                : WORD.elsewhere;
          }
          return cost - alike;
        })
      );
      links.push({ p, q, costs });
    }
  const degree = photos.map(
    (_, at) => links.filter(({ p, q }) => p === at || q === at).length
  );
  // Each photo's places start as likely as their own costs make them, and
  // then hear from the neighbours again and again, ever more decided.
  const shares = (costs: number[], heat: number) => {
    const least = Math.min(...costs);
    const raw = costs.map((cost) => Math.exp((least - cost) / heat));
    const sum = raw.reduce((a, b) => a + b, 0);
    return raw.map((value) => value / sum);
  };
  const own = photos.map(({ places }) => places.map(({ cost }) => cost));
  const likely = own.map((costs) => shares(costs, HEAT.first));
  for (let round = 0; round < HEAT.rounds; round += 1) {
    const heat =
      HEAT.first *
      (HEAT.last / HEAT.first) ** (round / Math.max(1, HEAT.rounds - 1));
    for (const [at, costs] of own.entries()) {
      if (costs.length === 0) continue;
      const heard = costs.map((_, place) => {
        let sum = 0;
        for (const { p, q, costs: table } of links) {
          if (p === at)
            sum +=
              (OTHERS *
                likely[q]!.reduce(
                  (all, share, j) => all + share * table[place]![j]!,
                  0
                )) /
              Math.sqrt(Math.max(1, degree[at]! / 8));
          else if (q === at)
            sum +=
              (OTHERS *
                likely[p]!.reduce(
                  (all, share, i) => all + share * table[i]![place]!,
                  0
                )) /
              Math.sqrt(Math.max(1, degree[at]! / 8));
        }
        return sum;
      });
      const least = Math.min(...heard);
      likely[at] = shares(
        costs.map(
          (cost, place) =>
            cost +
            MOST_FROM_OTHERS *
              (1 - Math.exp((least - heard[place]!) / MOST_FROM_OTHERS))
        ),
        heat
      );
    }
  }
  return photos.map(({ places }, at) => {
    if (places.length === 0) return null;
    const chances = likely[at]!;
    const place = places[chances.indexOf(Math.max(...chances))]!;
    const facesOf = (one: Placement, wall: number) =>
      keyOf(new Map([[wall, one.assignment.get(wall) ?? []]]));
    const sureness = new Map(
      [...place.assignment.keys()].map((wall) => [
        wall,
        places.reduce(
          (sum, other, index) =>
            sum +
            (facesOf(other, wall) === facesOf(place, wall)
              ? chances[index]!
              : 0),
          0
        ),
      ])
    );
    return { place, sureness };
  });
};
