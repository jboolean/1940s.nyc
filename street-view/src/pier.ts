import type { FrontLayout } from './frontLayout.ts';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';

type Building = Reading['building'];

/** Cargo doors stand in a close row, wide and high enough for a truck. */
const DOOR = { step: 4.8, width: 3.4, height: 4.6 };
const WINDOW = { width: 1.9, height: 1.5, top: 3 };
/** The middle of each front rises into a head house with a wide way in. */
export const HEAD_HOUSE = 12;
const GATE = { width: 6, height: 5.4 };
const SIGN = { width: 7, height: 1.2 };
const SHED_HEAD_METERS = 0.5;

/**
 * Hudson piers were numbered from south to north, about one to a shed. The
 * numbers here are invented.
 */
const PIERS = { first: 14, meters: 40 };

/** A two-storey shed on the bulkhead, its doors below and windows above. */
export const pierLayout = (
  width: number,
  height: number,
  key: string,
  /** How far south of the block's middle it stands, in metres. */
  south: number
): FrontLayout => {
  const head = Math.min(HEAD_HOUSE, width - 4);
  const wing = (width - head) / 2;
  const count = Math.max(1, Math.floor(wing / DOOR.step));
  const step = wing / count;
  const middles = [0, width - wing].flatMap((from) =>
    Array.from({ length: count }, (_, index) => from + (index + 0.5) * step)
  );
  const number = Math.max(1, PIERS.first - Math.round(south / PIERS.meters));
  const door = Math.min(DOOR.width, step - 0.9);
  const at = (
    middle: number,
    wide: number,
    top: number,
    tall: number
  ): [number, number, number, number] => [
    middle - wide / 2,
    top,
    middle + wide / 2,
    top + tall,
  ];
  const signTop = height - GATE.height - 3.9;
  return {
    wall: [0, 0, width, height],
    columns: [],
    rows: [],
    cornice: [0, SHED_HEAD_METERS],
    groundFloor: [
      ...middles.flatMap((middle) => [
        {
          kind: 'garage-door' as const,
          box: at(middle, door, height - DOOR.height, DOOR.height),
        },
        {
          kind: 'window' as const,
          box: at(
            middle,
            Math.min(WINDOW.width, door * 0.7),
            WINDOW.top + seeded(key, 'window') * 0.4,
            WINDOW.height
          ),
        },
      ]),
      {
        kind: 'garage-door' as const,
        box: at(width / 2, GATE.width, height - GATE.height, GATE.height),
      },
    ],
    signs: [
      {
        text: `PIER ${number}`,
        box: at(width / 2, SIGN.width, signTop, SIGN.height),
        hanging: false,
      },
    ],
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
