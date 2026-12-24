const LUMA = [0.2126, 0.7152, 0.0722] as const;
/** Weathered walls are less vivid than a clean sample of their colour. */
const STRENGTH = 0.55;
/**
 * A light part of a brick wall is pale brick, white paint or stone, never
 * pink. From the first of these brightnesses to the second, every colour
 * gives way to an old, warm white.
 */
const PALE = { from: 92, to: 190 };
const OLD_WHITE = [216, 206, 184] as const;

/**
 * The shares of the three channels in a dark and in a pale part of a wall,
 * whose colour is already as it looks there: see agedColor.
 */
export const tintOf = (hex: string) => {
  const color = channelsOf(hex);
  const luma = lumaOf(color);
  return {
    dark: color.map((channel) => channel / luma),
    pale: WHITE_SHARES,
    from: PALE.from,
    to: PALE.to,
  };
};

const lumaOf = (color: ArrayLike<number>) =>
  LUMA.reduce((sum, weight, channel) => sum + weight * color[channel]!, 0) || 1;

const smooth = (value: number, from: number, to: number) => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

const whiteLuma = lumaOf(OLD_WHITE);
const WHITE_SHARES = OLD_WHITE.map((channel) => channel / whiteLuma);

/** How a colour looks on a wall, for each channel, at one brightness. */
const shareOf = (
  color: ArrayLike<number>,
  luma: number,
  pale: number,
  channel: number
) => {
  const own = 1 + (color[channel]! / luma - 1) * STRENGTH;
  return own + (WHITE_SHARES[channel]! - own) * pale;
};

/**
 * Gives a grey image colour without changing its brightness, so that the
 * scene's black-and-white mode shows the original greys.
 */
export const tint = (grey: Uint8Array, regions: Uint8Array) => {
  const tinted = new Uint8Array(grey.length * 3);
  const pale = Float32Array.from({ length: 256 }, (_, value) =>
    smooth(value, PALE.from, PALE.to)
  );
  const color = [0, 0, 0];
  grey.forEach((value, index) => {
    const at = index * 3;
    for (let channel = 0; channel < 3; channel += 1) {
      color[channel] = regions[at + channel]!;
    }
    const luma = lumaOf(color);
    for (let channel = 0; channel < 3; channel += 1) {
      tinted[at + channel] = Math.max(
        0,
        Math.min(255, value * shareOf(color, luma, pale[value]!, channel))
      );
    }
  });
  return tinted;
};

const channelsOf = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/**
 * The colour that a photo's tint gives a flat grey, so that drawn fronts are
 * of one family with the photographed ones.
 */
export const agedColor = (hex: string, light = 1, grey?: number) => {
  const color = channelsOf(hex);
  const value = Math.round((grey ?? lumaOf(color)) * light);
  return `#${[...tint(Uint8Array.of(value), Uint8Array.from(color))]
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
};
