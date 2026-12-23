import { Color, Vector3 } from 'three';
import type { FrontLayout } from '../src/frontLayout.ts';
import type { Look } from '../src/scene.ts';
import { tradeOf } from '../src/shopNames.ts';
import type { Opening } from './facade.ts';
import type { Glazing } from './glazing.ts';
import { bar, box, boxSides, run, type Pieces } from './pieces.ts';

const BACK = -0.12;
const SHARE = {
  shut: 0.09,
  /** Awnings are rolled up for the winter, but for a few. */
  rolled: 0.45,
  open: 0.1,
  transom: 0.75,
};
const TRANSOM_METERS = 0.55;
/** Goods in a taller pane than this would look like a giant's. */
const MAX_PANE_METERS = 2.6;
/** A pane of plate glass is seldom wider than this share of its height. */
const PANE_SHAPE_USUAL = 1.3;
const BAND_METERS = 0.72;
const AWNING = {
  out: 1.35,
  drop: 0.95,
  stripe: 0.34,
  colors: ['#3e4a3c', '#4f4438', '#4e3630', '#645d4b', '#3a4045'],
  pale: '#8b836e',
};
/** How narrow a shop's panes are cut: wide plate, the usual, small old panes. */
const PANE_SHAPES = [1.9, PANE_SHAPE_USUAL, 0.62];
/** Some shopkeepers draw the blinds part of the way, each his own height. */
const BLIND = {
  share: 0.3,
  colors: ['#8d8268', '#6f7464', '#9a9484', '#5f4a3c'],
};
const SHUTTER = { rib: 0.11, colors: ['#5a5d58', '#4c4a45', '#5f5344'] };

const pick = <T>(choices: T[], share: number) =>
  choices[Math.min(choices.length - 1, Math.floor(share * choices.length))]!;

const lighter = (color: string, by: number) =>
  `#${new Color(color).multiplyScalar(by).getHexString()}`;

type Shop = {
  left: number;
  right: number;
  /** The foot and the head of its sign band. */
  low: number;
  high: number;
  text: string;
  openings: Opening[];
};

/** The shops of a front, one for each sign over a shop window. */
const shopsOf = (layout: FrontLayout, openings: Opening[]): Shop[] => {
  const [, , width, height] = layout.wall;
  const street = openings.filter(
    ({ kind, bottom }) =>
      kind !== 'window' && kind !== 'basement-window' && bottom < 1.5
  );
  const fronts = street.filter(({ kind }) => kind !== 'door');
  if (fronts.length === 0) return [];
  const head = Math.max(...fronts.map(({ top }) => top));
  const bands = layout.signs
    .map(({ box: [left, top, right, bottom], text, hanging }) => ({
      left: left - 0.1,
      right: right + 0.1,
      low: height - bottom,
      high: height - top,
      text,
      hanging,
    }))
    .filter(
      ({ low, hanging, left, right }) =>
        !hanging && low > head - 0.3 && low < head + 1.4 && right - left > 2
    );
  const shops =
    bands.length > 0
      ? bands
      : [
          {
            left: 0,
            right: width,
            low: head + 0.05,
            high: head + 0.05 + BAND_METERS,
            text: '',
          },
        ];
  return shops.map((shop) => ({
    ...shop,
    openings: street
      .filter(
        ({ left, right }) =>
          (left + right) / 2 > shop.left && (left + right) / 2 < shop.right
      )
      .toSorted((a, b) => a.left - b.left),
  }));
};

const addShutter = (pieces: Pieces, opening: Opening, color: string) => {
  const { left, right, bottom, top } = opening;
  const ribs = Math.round((top - bottom) / SHUTTER.rib);
  const profile: [number, number][] = [[-0.3, bottom]];
  for (let rib = 0; rib <= ribs; rib += 1) {
    const y = bottom + ((top - bottom) * rib) / ribs;
    profile.push([rib % 2 ? -0.05 : -0.09, y]);
  }
  profile.push([-0.3, top]);
  pieces.add('paint', color, run(profile, left, right));
};

const addAwning = (
  pieces: Pieces,
  { left, right, low }: Shop,
  isOpen: boolean,
  random: () => number
) => {
  const color = pick(AWNING.colors, random());
  const isStriped = random() < 0.4;
  const [from, to] = [left + 0.15, right - 0.15];
  const y = low - 0.05;
  const at = (x: number, up: number, out: number) => new Vector3(x, up, out);
  if (!isOpen) {
    pieces.add(
      'cloth',
      color,
      run(
        [
          [0.08, y - 0.02],
          [0.2, y - 0.05],
          [0.28, y + 0.02],
          [0.28, y + 0.12],
          [0.19, y + 0.19],
          [0.08, y + 0.17],
        ],
        from,
        to
      )
    );
    for (const x of [from, to]) {
      pieces.add(
        'iron',
        '#3a3a38',
        bar(at(x, y, 0.16), at(x, y - 0.95, 0.1), 0.025)
      );
    }
    return;
  }
  const stripes = isStriped ? Math.round((to - from) / AWNING.stripe) : 1;
  const edge = y - AWNING.drop;
  for (let stripe = 0; stripe < stripes; stripe += 1) {
    const x1 = from + ((to - from) * stripe) / stripes;
    const x2 = from + ((to - from) * (stripe + 1)) / stripes;
    pieces.add(
      'cloth',
      stripe % 2 ? AWNING.pale : color,
      run(
        [
          [0.08, y + 0.12],
          [AWNING.out, edge],
          [AWNING.out, edge - 0.22],
          [AWNING.out - 0.015, edge - 0.22],
          [AWNING.out - 0.015, edge - 0.01],
          [0.08, y + 0.1],
        ],
        x1,
        x2
      )
    );
  }
  for (const x of [from + 0.03, to - 0.03]) {
    pieces.add(
      'iron',
      '#3a3a38',
      bar(at(x, edge, AWNING.out - 0.03), at(x, edge + 0.1, 0.02), 0.025)
    );
  }
};

/** Everything of a shopfront but its doors: windows, woodwork, awning. */
export const addShopfronts = (
  pieces: Pieces,
  glazing: Glazing,
  layout: FrontLayout,
  openings: Opening[],
  look: Look,
  random: () => number
) => {
  for (const shop of shopsOf(layout, openings)) {
    const { left, right, low, high, text } = shop;
    const wood = lighter(look.colors.storefront, 0.8 + random() * 0.7);
    const trade = tradeOf(text || pick(['', 'HARDWARE', 'RADIO'], random()));
    const isShut = random() < SHARE.shut;
    const shutter = pick(SHUTTER.colors, random());
    const hasTransom = random() < SHARE.transom;
    let turn = Math.floor(random() * 100);
    const shape = pick(PANE_SHAPES, random());
    const blind = random() < BLIND.share ? pick(BLIND.colors, random()) : '';
    const drawn = 0.14 + random() * 0.3;
    const windows = shop.openings.filter(({ kind }) => kind === 'show-window');

    for (const window of windows) {
      const { left: a, right: b, bottom, top } = window;
      if (isShut) {
        addShutter(pieces, window, shutter);
        continue;
      }
      const tall = top - bottom;
      const bar =
        tall > MAX_PANE_METERS || (hasTransom && tall > 1.7)
          ? top - Math.max(TRANSOM_METERS, tall - MAX_PANE_METERS)
          : top;
      const panes = Math.max(1, Math.round((b - a) / ((bar - bottom) * shape)));
      for (let pane = 0; pane < panes; pane += 1) {
        const at = (share: number) => a + ((b - a) * share) / panes;
        glazing.add(
          trade,
          { left: at(pane), right: at(pane + 1), bottom, top: bar },
          BACK,
          (turn += 1)
        );
        if (pane > 0) {
          pieces.add(
            'paint',
            wood,
            box(
              [at(pane) - 0.03, bottom, BACK],
              [at(pane) + 0.03, bar, BACK + 0.05]
            )
          );
        }
      }
      if (blind) {
        const low = bar - (bar - bottom) * drawn;
        pieces.add(
          'cloth',
          blind,
          box([a + 0.08, low, BACK + 0.012], [b - 0.08, bar, BACK + 0.022]),
          box(
            [a + 0.08, low - 0.03, BACK + 0.012],
            [b - 0.08, low, BACK + 0.04]
          )
        );
      }
      if (bar < top) {
        const lights = Math.max(2, Math.round((b - a) / 0.55));
        pieces.add(
          'transom',
          pick(['#59605e', '#6d6f66', '#4a5254'], random()),
          box([a, bar, BACK - 0.02], [b, top, BACK])
        );
        pieces.add(
          'paint',
          wood,
          box([a, bar - 0.04, BACK], [b, bar + 0.04, BACK + 0.08]),
          ...Array.from({ length: lights - 1 }, (_, index) => {
            const x = a + ((b - a) * (index + 1)) / lights;
            return box([x - 0.015, bar, BACK], [x + 0.015, top, BACK + 0.03]);
          })
        );
      }
      pieces.add(
        'paint',
        wood,
        box([a, bottom, BACK], [a + 0.06, top, BACK + 0.07]),
        box([b - 0.06, bottom, BACK], [b, top, BACK + 0.07]),
        box([a, bottom, BACK], [b, bottom + 0.07, BACK + 0.09]),
        box([a - 0.02, 0, 0], [b + 0.02, bottom, 0.07]),
        box([a + 0.12, 0.12, 0.05], [b - 0.12, bottom - 0.1, 0.085])
      );
    }
    if (windows.length === 0) {
      // A warehouse has no shopfront: loading doors in the bare wall.
      pieces.add(
        'stone',
        look.colors.trim,
        box([left, low - 0.05, 0], [right, low + 0.22, 0.07])
      );
      continue;
    }
    // The sides of a doorway are woodwork too, not the brick of the house.
    for (const { left: a, right: b, bottom, top } of shop.openings.filter(
      ({ kind }) => kind === 'door'
    )) {
      pieces.add(
        'paint',
        wood,
        boxSides([a - 0.01, bottom, -0.35], [a + 0.012, top, 0.06], 'right'),
        boxSides([b - 0.012, bottom, -0.35], [b + 0.01, top, 0.06], 'left')
      );
    }
    // Woodwork covers the wall between one opening and the next.
    let from = left + 0.02;
    for (const { left: a, right: b, top, kind } of [
      ...shop.openings,
      { left: right - 0.02, right, top: low, kind: 'end' },
    ]) {
      if (a - from > 0.03) {
        pieces.add('paint', wood, box([from, 0, 0], [a, low, 0.08]));
      }
      if (kind !== 'end' && low - top > 0.03) {
        pieces.add('paint', wood, box([a, top, 0], [b, low, 0.06]));
      }
      from = b;
    }
    const lip = 0.12 + random() * 0.2;
    pieces.add(
      'paint',
      wood,
      box([left, low, 0], [right, high, 0.1]),
      run(
        [
          [0, high],
          [0.12, high],
          [lip, high + 0.08],
          [lip, high + 0.14],
          [0, high + 0.2],
        ],
        left,
        right
      )
    );
    const awning = random();
    if (windows.length > 0 && awning < SHARE.rolled + SHARE.open) {
      addAwning(pieces, shop, awning < SHARE.open && !isShut, random);
    }
  }
};
