const RED = 0.2126;
const GREEN = 0.7152;
const BLUE = 0.0722;
/** Above this brightness a colour fades to white, as it does on film. */
const FADE_FROM = 130;
/** All color is gone at this many times that brightness. */
const WHITE_AT = 1.9;
/** Weathered walls are less vivid than a clean sample of their colour. */
const STRENGTH = 0.5;

/**
 * Gives a grey image colour without changing its brightness, so that the
 * scene's black-and-white mode shows the original greys.
 */
export const tint = (
  grey: Uint8Array,
  regions: Uint8Array,
  /** Brighter parts than this lose their color: white paint on a wall. */
  fadeFrom = FADE_FROM
) => {
  const white = Math.min(255, fadeFrom * WHITE_AT);
  const tinted = new Uint8Array(grey.length * 3);
  grey.forEach((value, index) => {
    const at = index * 3;
    const [red, green, blue] = [
      regions[at]!,
      regions[at + 1]!,
      regions[at + 2]!,
    ];
    const brightness = red * RED + green * GREEN + blue * BLUE || 1;
    const strength =
      STRENGTH *
      (1 - Math.min(1, Math.max(0, (value - fadeFrom) / (white - fadeFrom))));
    [red, green, blue].forEach((channel, offset) => {
      tinted[at + offset] = Math.max(
        0,
        Math.min(255, value + value * (channel / brightness - 1) * strength)
      );
    });
  });
  return tinted;
};
