import type { Box, FrontLayout } from './frontLayout.ts';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';

const TYPICAL_BAY_METERS = 2.3;
const BAY_LIMITS = { min: 1.5, max: 3.4 };
const STOREY_METERS = 3.3;
const SHOP_STOREY_METERS = 4;
const BASEMENT_METERS = 1.5;
const CORNICE_METERS = { none: 0.35, simple: 0.6, bracketed: 1.1 };
const WINDOW = { width: 1.05, height: 1.9 };
const DOOR = { width: 1.1, height: 2.5 };
/** A shop wider than this is laid out as two. */
const SHOP_METERS = 9;
/** Shops differ within these limits, which the measured ones show. */
const SHOP = {
  band: [0.55, 0.95],
  bulkhead: [0.35, 0.85],
  bay: [1.7, 3.6],
  door: [1, 1.5],
  /** Ground floor height in upper storeys. */
  storey: [1.12, 1.32],
} as const;
/** The narrow door to the stairs, at one end of the shop. */
const STAIR_DOOR = { width: 0.95, share: 0.7, minShop: 5 };
/** Shops without a sign that are warehouses with loading doors. */
const LOADING_SHARE = 0.45;
const LOADING_DOOR = { width: 2.6, height: 3.1 };
/** Rooms behind wide loft windows, narrow ones and tall ones. */
const WINDOW_SPREAD = { width: [0.88, 1.3], height: [0.88, 1.1] } as const;
const BAY_SPREAD = [1.9, 3] as const;

const between = ([low, high]: readonly [number, number], share: number) =>
  low + (high - low) * share;

type Building = Reading['building'];
export type Bays = { count: number; inferred: boolean };

export const estimateHeight = ({
  floors,
  raisedBasement,
  cornice,
  groundFloor,
}: Building) => {
  const count = Math.max(floors.value ?? 3, 1);
  const shop =
    groundFloor.value === 'residential' ? STOREY_METERS : SHOP_STOREY_METERS;
  return (
    shop +
    (count - 1) * STOREY_METERS +
    (raisedBasement.value ? BASEMENT_METERS : 0) +
    CORNICE_METERS[cornice.value ?? 'simple']
  );
};

/** Trusts a counted number of windows only if the front has room for it. */
export const pickBays = (
  counted: number | null,
  width: number,
  /** Set for an invented house, which may have wide or narrow bays. */
  key?: string
): Bays => {
  const typical = key
    ? between(BAY_SPREAD, seeded(key, 'bays'))
    : TYPICAL_BAY_METERS;
  const each = counted ? width / counted : 0;
  return each >= BAY_LIMITS.min && each <= BAY_LIMITS.max
    ? { count: counted!, inferred: false }
    : {
        count: Math.max(1, Math.round(width / typical)),
        inferred: true,
      };
};

const PAINTED_SIGN = { height: 1.1, gap: 0.3, margin: 0.8, top: 0.3 };

/** A side wall without windows, with the signs painted on it. */
export const blankLayout = (
  width: number,
  height: number,
  signs: Building['signs']
): FrontLayout => ({
  wall: [0, 0, width, height],
  columns: [],
  rows: [],
  cornice: null,
  groundFloor: [],
  signs: signs.map(({ text }, index) => {
    const top =
      height * PAINTED_SIGN.top +
      index * (PAINTED_SIGN.height + PAINTED_SIGN.gap);
    return {
      text,
      box: [
        PAINTED_SIGN.margin,
        top,
        width - PAINTED_SIGN.margin,
        top + PAINTED_SIGN.height,
      ],
      hanging: top + PAINTED_SIGN.height > height,
    };
  }),
  fireEscape: null,
  stoop: null,
  obstacles: [],
});

type Shop = {
  /** The shop's place along the front and its height, in metres. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  text: string;
};

/**
 * One shop: windows on either side of a door, or beside it, a sign band, and
 * often a door to the stairs. A shop without a sign may be a warehouse.
 */
const layOutShop = (
  layout: FrontLayout,
  { left, right, top, bottom, text }: Shop,
  key: string
) => {
  const vary = (detail: string, range: readonly [number, number]) =>
    between(range, seeded(key, detail));
  const EDGE = 0.22;
  let [from, to] = [left + EDGE, right - EDGE];
  const doorTop = bottom - DOOR.height;
  const add = (kind: 'door' | 'show-window' | 'garage-door', box: Box) =>
    layout.groundFloor.push({ kind, box });
  const bandBottom = top + vary('band', SHOP.band);

  if (
    right - left > STAIR_DOOR.minShop &&
    seeded(key, 'stairs') < STAIR_DOOR.share
  ) {
    const isLeft = seeded(key, 'stairs side') < 0.5;
    const at = isLeft ? from : to - STAIR_DOOR.width;
    add('door', [at, doorTop + 0.1, at + STAIR_DOOR.width, bottom - 0.05]);
    if (isLeft) from += STAIR_DOOR.width + 0.3;
    else to -= STAIR_DOOR.width + 0.3;
  }
  if (text === '' && seeded(key, 'loading') < LOADING_SHARE) {
    const count = Math.max(1, Math.floor((to - from) / 3.4));
    const step = (to - from) / count;
    const half = Math.min(LOADING_DOOR.width, step - 0.4) / 2;
    for (let index = 0; index < count; index += 1) {
      const middle = from + (index + 0.5) * step;
      add('garage-door', [
        middle - half,
        Math.max(bandBottom, bottom - LOADING_DOOR.height),
        middle + half,
        bottom,
      ]);
    }
  } else {
    const doorWidth = vary('door', SHOP.door);
    const windows = Math.max(
      1,
      Math.round((to - from - doorWidth) / vary('bay', SHOP.bay))
    );
    const step = (to - from - doorWidth) / windows;
    // At the left, in the middle or at the right.
    const doorAt = Math.round(
      (Math.floor(seeded(key, 'place') * 3) / 2) * windows
    );
    const sill = bottom - vary('bulkhead', SHOP.bulkhead);
    let at = from;
    for (let index = 0; index <= windows; index += 1) {
      if (index === doorAt) {
        add('door', [at + 0.08, doorTop, at + doorWidth - 0.08, bottom - 0.05]);
        at += doorWidth;
      }
      if (index === windows) break;
      add('show-window', [at + 0.06, bandBottom + 0.1, at + step - 0.06, sill]);
      at += step;
    }
  }
  layout.signs.push({
    text,
    box: [left + 0.1, top + 0.05, right - 0.1, bandBottom],
    hanging: false,
  });
};

/** Lays out a front from its record alone, where no photo was measured. */
export const kitLayout = (
  building: Building,
  width: number,
  height: number,
  bays: number,
  addressed: boolean,
  /** The same key always gives the same shops. */
  key: string
): FrontLayout => {
  const floors = Math.max(building.floors.value ?? 3, 1);
  const ground = building.groundFloor.value ?? 'storefront';
  const shop = ground !== 'residential';
  const basement = building.raisedBasement.value ? BASEMENT_METERS : 0;
  const cornice = CORNICE_METERS[building.cornice.value ?? 'simple'];
  const tall = shop ? between(SHOP.storey, seeded(key, 'storey')) : 1;
  const storey = (height - cornice - basement) / (floors - 1 + tall);
  const groundTop = height - basement - storey * tall;

  const centers = Array.from(
    { length: bays },
    (_, index) => ((index + 0.5) * width) / bays
  );
  const windowWidth = Math.min(
    WINDOW.width * between(WINDOW_SPREAD.width, seeded(key, 'wide')),
    (width / bays) * 0.6
  );
  const windowHeight = Math.min(
    WINDOW.height * between(WINDOW_SPREAD.height, seeded(key, 'high')),
    storey * 0.64
  );
  const rowIn = (top: number): [number, number] => {
    const start = top + (storey - windowHeight) * 0.45;
    return [start, start + windowHeight];
  };
  const layout: FrontLayout = {
    wall: [0, 0, width, height],
    columns: centers.map((center) => [
      center - windowWidth / 2,
      center + windowWidth / 2,
    ]),
    rows: Array.from({ length: floors - 1 }, (_, index) =>
      rowIn(cornice + index * storey)
    ),
    cornice: building.cornice.value === 'none' ? null : [0, cornice],
    groundFloor: [],
    signs: [],
    fireEscape: null,
    stoop: null,
    obstacles: [],
  };

  if (!shop) {
    const sill = height - basement;
    const [top, bottom] = rowIn(groundTop);
    for (const [index, center] of centers.entries()) {
      const isDoor = addressed && index === 0;
      const half = (isDoor ? DOOR.width : windowWidth) / 2;
      const box: Box = isDoor
        ? [center - half, sill - DOOR.height, center + half, sill]
        : [center - half, top, center + half, bottom];
      layout.groundFloor.push({ kind: isDoor ? 'door' : 'window', box });
      if (basement && !isDoor) {
        layout.groundFloor.push({
          kind: 'basement-window',
          box: [center - half, height - 1.1, center + half, height - 0.35],
        });
      }
    }
    if (addressed && building.stoop.value && basement) {
      const center = centers[0]!;
      layout.stoop = {
        box: [Math.max(0, center - 0.95), sill - 0.9, center + 0.95, height],
      };
    }
  } else if (ground === 'storefront') {
    const texts = building.signs.flatMap(({ place, text }) =>
      place === 'over-storefront' ? [text] : []
    );
    const shops = Math.max(1, Math.round(width / SHOP_METERS));
    for (let index = 0; index < shops; index += 1) {
      layOutShop(
        layout,
        {
          left: (index * width) / shops,
          right: ((index + 1) * width) / shops,
          top: groundTop,
          bottom: height,
          text: texts[index] ?? '',
        },
        `${key}-shop-${index}`
      );
    }
  } else {
    const doorWidth = Math.min(3.4, width * 0.5);
    layout.groundFloor.push(
      {
        kind: 'garage-door',
        box: [
          width * 0.55 - doorWidth / 2,
          height - 3.2,
          width * 0.55 + doorWidth / 2,
          height,
        ],
      },
      {
        kind: 'window',
        box: [width * 0.06, height - 2.6, width * 0.2, height - 1.1],
      }
    );
    const text = building.signs[0]?.text;
    if (text) {
      const top = Math.max(cornice + 0.1, height - 4.3);
      layout.signs.push({
        text,
        box: [width * 0.12, top, width * 0.88, top + 0.8],
        hanging: false,
      });
    }
  }

  const upperSigns = building.signs.filter(
    ({ place }) => place === 'painted-on-wall'
  );
  if (shop) {
    for (const [index, { text }] of upperSigns.entries()) {
      const above = layout.rows[layout.rows.length - 1 - index];
      const next = layout.rows[layout.rows.length - index];
      if (!above) break;
      const bottom = next ? next[0] : groundTop;
      layout.signs.push({
        text,
        box: [0.3, above[1] + 0.25, width - 0.3, bottom - 0.1],
        hanging: false,
      });
    }
  }
  if (addressed && building.fireEscape.value && layout.rows.length > 0) {
    const first = centers[Math.max(0, bays - 2)]! - windowWidth * 0.8;
    const last = centers[bays - 1]! + windowWidth * 0.8;
    layout.fireEscape = {
      box: [first, layout.rows[0]![0], last, layout.rows.at(-1)![1] + 0.2],
      platforms: layout.rows.map(([, bottom]) => bottom + 0.1),
    };
  }
  return layout;
};
