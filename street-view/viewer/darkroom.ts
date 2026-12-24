/**
 * The look of the picture, as a photographer would set it in a darkroom: the
 * mix of colours into greys, the tones, the grain and the corners. Only the
 * maths, which the film pass reads from a small table; see darkroomPanel.ts.
 */
export const BANDS = [
  { key: 'reds', label: 'Reds', hue: 0 },
  { key: 'oranges', label: 'Oranges', hue: 30 },
  { key: 'yellows', label: 'Yellows', hue: 60 },
  { key: 'greens', label: 'Greens', hue: 120 },
  { key: 'aquas', label: 'Aquas', hue: 180 },
  { key: 'blues', label: 'Blues', hue: 225 },
  { key: 'purples', label: 'Purples', hue: 270 },
  { key: 'magentas', label: 'Magentas', hue: 315 },
] as const;

type Control = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  /** Where the slider changes nothing. */
  value: number;
};
const control = (
  key: string,
  label: string,
  [min, max, value]: [number, number, number],
  step = 1
) => ({ key, label, min, max, step, value }) satisfies Control;
const percent = (key: string, label: string) =>
  control(key, label, [-100, 100, 0]);

export const GROUPS = [
  {
    title: 'Black and white mix',
    controls: BANDS.map(({ key, label }) => percent(key, label)),
  },
  {
    title: 'Tone',
    controls: [
      control('exposure', 'Exposure (stops)', [-3, 3, 0], 0.05),
      percent('contrast', 'Contrast'),
      percent('highlights', 'Highlights'),
      percent('shadows', 'Shadows'),
      percent('whites', 'Whites'),
      percent('blacks', 'Blacks'),
    ],
  },
  {
    title: 'Levels',
    controls: [
      control('blackPoint', 'Black point', [0, 254, 0]),
      control('whitePoint', 'White point', [1, 255, 255]),
      control('gamma', 'Midtone gamma', [0.2, 3, 1], 0.01),
      control('outputBlack', 'Output black', [0, 255, 0]),
      control('outputWhite', 'Output white', [0, 255, 255]),
    ],
  },
  {
    title: 'Grain and vignette',
    controls: [
      control('grain', 'Grain (%)', [0, 300, 100]),
      control('vignette', 'Vignette (%)', [0, 300, 100]),
    ],
  },
];

export const CONTROLS: Control[] = GROUPS.flatMap(({ controls }) => controls);

export type Settings = Record<string, number>;

/** The picture as it comes, with nothing changed. */
export const neutral = (): Settings =>
  Object.fromEntries(CONTROLS.map(({ key, value }) => [key, value]));

/** The owner's own setting of 24 December 2026, for black and white. */
export const defaults = (): Settings => ({
  ...neutral(),
  reds: -6,
  oranges: -2,
  blues: 71,
  exposure: 1,
  contrast: -8,
  shadows: -18,
  whites: -6,
  blacks: -13,
  grain: 85,
  vignette: 0,
});

/** Takes what is known and in range from anything, such as stored text. */
export const settingsFrom = (stored: unknown): Settings => {
  const given = (stored ?? {}) as Record<string, unknown>;
  const usual = defaults();
  return Object.fromEntries(
    CONTROLS.map(({ key, min, max }) => {
      const found = given[key];
      return [
        key,
        typeof found === 'number' && Number.isFinite(found)
          ? Math.min(max, Math.max(min, found))
          : usual[key]!,
      ];
    })
  );
};

const mixed = (...values: number[]) =>
  Object.fromEntries(BANDS.map(({ key }, index) => [key, values[index]!]));

/** Each starts from the default. */
export const PRESETS: { name: string; set: Settings }[] = [
  { name: 'Default', set: {} },
  { name: 'Nothing changed', set: neutral() },
  { name: 'Red filter', set: mixed(60, 45, 20, -35, -65, -80, -35, 20) },
  { name: 'Orange filter', set: mixed(35, 40, 20, -15, -40, -55, -20, 10) },
  {
    name: 'Blue-sensitive plate',
    set: mixed(-75, -55, -30, 0, 40, 65, 40, -20),
  },
  {
    name: 'High contrast',
    set: { contrast: 55, blackPoint: 12, whitePoint: 242, blacks: -15 },
  },
];

const smooth = (share: number) => share * share * (3 - 2 * share);

/** The mix for one hue, -1 to 1: the two bands beside it, smoothly shared. */
export const mixAt = (hue: number, settings: Settings) => {
  const turned = ((hue % 360) + 360) % 360;
  const next = BANDS.findIndex((band) => band.hue > turned);
  const above = BANDS.at(next === -1 ? 0 : next)!;
  const below = BANDS.at(next === -1 ? -1 : next - 1)!;
  const width = (above.hue - below.hue + 360) % 360;
  const share = smooth((turned - below.hue) / width);
  return (
    (settings[below.key]! * (1 - share) + settings[above.key]! * share) / 100
  );
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

/**
 * What one brightness of the screen becomes, 0 to 1. The strengths keep every
 * step of it rising, so that no tones change places.
 */
export const toneAt = (value: number, settings: Settings) => {
  const share = (key: string) => settings[key]! / 100;
  let out = value;
  if (settings.exposure !== 0) {
    out = clamp(fromLinear(toLinear(out) * 2 ** settings.exposure!));
  }
  out += share('highlights') * 0.6 * out * out * (1 - out);
  out += share('shadows') * 0.9 * out * (1 - out) * (1 - out);
  out += share('whites') * 0.25 * out ** 3;
  out += share('blacks') * 0.25 * (1 - clamp(out)) ** 3;
  out = clamp(out);
  out += share('contrast') * 0.85 * (smooth(out) - out);
  const black = settings.blackPoint! / 255;
  const white = Math.max(black + 1 / 255, settings.whitePoint! / 255);
  out = clamp((out - black) / (white - black)) ** (1 / settings.gamma!);
  const low = settings.outputBlack! / 255;
  return low + out * (settings.outputWhite! / 255 - low);
};

export const TABLE_SIZE = 1024;

/**
 * Red holds the tone curve, green the mix around the colour circle, half grey
 * standing for none. The flags let the pass skip what is not set.
 */
export const tableOf = (settings: Settings, table: Uint8Array) => {
  for (let at = 0; at < TABLE_SIZE; at += 1) {
    const share = at / (TABLE_SIZE - 1);
    table[at * 4] = Math.round(clamp(toneAt(share, settings)) * 255);
    table[at * 4 + 1] = Math.round(
      ((mixAt(share * 360, settings) + 1) / 2) * 255
    );
  }
  const isSet = (group: number) =>
    GROUPS[group]!.controls.some(({ key, value }) => settings[key] !== value);
  return { hasMix: isSet(0), hasTone: isSet(1) || isSet(2) };
};
