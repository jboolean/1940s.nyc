import type { FrontLayout } from './frontLayout.ts';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';

type Building = Reading['building'];

/** Cargo doors stand in a close row, wide and high enough for a truck. */
const DOOR = { step: 5.6, width: 4.3, height: 4.8 };
const WINDOW = { width: 1.5, height: 1.3, top: 2.6 };
/** Most of the upper floor is plain panels. */
const WINDOW_SHARE = 0.4;
const SIGN = { width: 9, height: 1.5, top: 1 };
const CORNICE_METERS = 0.8;

/** Hudson piers were numbered from south to north, about one to a shed. */
const PIERS = { first: 14, meters: 28 };

/** A long two-storey shed on the bulkhead: cargo doors below, panels above. */
export const pierLayout = (
  width: number,
  height: number,
  key: string,
  /** How far south of the block's middle it stands, in metres. */
  south: number
): FrontLayout => {
  const count = Math.max(1, Math.floor(width / DOOR.step));
  const step = width / count;
  const middles = Array.from(
    { length: count },
    (_, index) => (index + 0.5) * step
  );
  const isLong = width > SIGN.width * 2;
  const number = Math.max(1, PIERS.first - Math.round(south / PIERS.meters));
  const hasWindow = (index: number) =>
    seeded(key, 'window', index) < WINDOW_SHARE &&
    Math.abs(middles[index]! - width / 2) > (isLong ? SIGN.width / 2 + 1 : 0);
  return {
    wall: [0, 0, width, height],
    columns: [],
    rows: [],
    cornice: [0, CORNICE_METERS],
    groundFloor: middles.flatMap((middle, index) => [
      {
        kind: 'garage-door' as const,
        box: [
          middle - DOOR.width / 2,
          height - DOOR.height,
          middle + DOOR.width / 2,
          height,
        ] as [number, number, number, number],
      },
      ...(hasWindow(index)
        ? [
            {
              kind: 'window' as const,
              box: [
                middle - WINDOW.width / 2,
                WINDOW.top,
                middle + WINDOW.width / 2,
                WINDOW.top + WINDOW.height,
              ] as [number, number, number, number],
            },
          ]
        : []),
    ]),
    signs: isLong
      ? [
          {
            text: `PIER ${number}`,
            box: [
              (width - SIGN.width) / 2,
              SIGN.top,
              (width + SIGN.width) / 2,
              SIGN.top + SIGN.height,
            ],
            hanging: false,
          },
        ]
      : [],
    fireEscape: null,
    stoop: null,
    obstacles: [],
  };
};

/** Sheet metal over a frame, painted long ago. */
export const pierReading = (example: Building, key: string): Building => {
  const low = 'low' as const;
  return {
    ...example,
    floors: { value: 2, confidence: low },
    bays: { value: null, confidence: 'not-visible' },
    wallMaterial: { value: 'metal', confidence: low },
    wallPainted: { value: false, confidence: low },
    wallLightness: {
      value: seeded(key, 'light') < 0.5 ? 'light' : 'mid',
      confidence: low,
    },
    trimLightness: { value: 'mid', confidence: low },
    windowHead: { value: 'flat', confidence: low },
    cornice: { value: 'simple', confidence: low },
    groundFloor: { value: 'garage', confidence: low },
    fireEscape: { value: false, confidence: low },
    stoop: { value: false, confidence: low },
    raisedBasement: { value: false, confidence: low },
    signs: [],
  };
};
