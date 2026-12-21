import type { Box, FrontLayout } from './frontLayout.ts';
import type { Reading } from './schema.ts';

const TYPICAL_BAY_METERS = 2.3;
const BAY_LIMITS = { min: 1.5, max: 3.4 };
const STOREY_METERS = 3.3;
const SHOP_STOREY_METERS = 4;
const BASEMENT_METERS = 1.5;
const CORNICE_METERS = { none: 0.35, simple: 0.6, bracketed: 1.1 };
const WINDOW = { width: 1.05, height: 1.9 };
const DOOR = { width: 1.1, height: 2.5 };
const SIGN_BAND_METERS = 0.75;
const BULKHEAD_METERS = 0.55;
const SHOP_BAY_METERS = 3;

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
export const pickBays = (counted: number | null, width: number): Bays => {
  const each = counted ? width / counted : 0;
  return each >= BAY_LIMITS.min && each <= BAY_LIMITS.max
    ? { count: counted!, inferred: false }
    : {
        count: Math.max(1, Math.round(width / TYPICAL_BAY_METERS)),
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

/** Lays out a front from its record alone, where no photo was measured. */
export const kitLayout = (
  building: Building,
  width: number,
  height: number,
  bays: number,
  addressed: boolean
): FrontLayout => {
  const floors = Math.max(building.floors.value ?? 3, 1);
  const ground = building.groundFloor.value ?? 'storefront';
  const shop = ground !== 'residential';
  const basement = building.raisedBasement.value ? BASEMENT_METERS : 0;
  const cornice = CORNICE_METERS[building.cornice.value ?? 'simple'];
  const storey = (height - cornice - basement) / (floors + (shop ? 0.2 : 0));
  const groundTop = height - basement - storey * (shop ? 1.2 : 1);

  const centers = Array.from(
    { length: bays },
    (_, index) => ((index + 0.5) * width) / bays
  );
  const windowWidth = Math.min(WINDOW.width, (width / bays) * 0.6);
  const windowHeight = Math.min(WINDOW.height, storey * 0.62);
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
    const bandBottom = groundTop + SIGN_BAND_METERS;
    const doorTop = height - DOOR.height;
    const parts = Math.max(1, Math.round(width / SHOP_BAY_METERS));
    const doorAt = Math.floor(parts / 2);
    const step = width / (parts + 0.4);
    let left = 0.15;
    for (let index = 0; index < parts; index += 1) {
      if (index === doorAt) {
        layout.groundFloor.push({
          kind: 'door',
          box: [left, doorTop, left + step * 0.38, height - 0.05],
        });
        left += step * 0.4;
      }
      layout.groundFloor.push({
        kind: 'show-window',
        box: [
          left,
          bandBottom + 0.1,
          left + step * 0.94,
          height - BULKHEAD_METERS,
        ],
      });
      left += step;
    }
    const text = building.signs.find(
      ({ place }) => place === 'over-storefront'
    );
    layout.signs.push({
      text: text?.text ?? '',
      box: [0.1, groundTop + 0.05, width - 0.1, bandBottom],
      hanging: false,
    });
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
