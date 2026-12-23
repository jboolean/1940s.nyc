import sharp from 'sharp';
import { PIXELS_PER_METER } from './flattenFront.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import type { FrontColors } from './palette.ts';
import type { Reading } from './schema.ts';
import { seeded } from './seed.ts';

type Region = keyof FrontColors;
type Building = Reading['building'];

export type DrawnFront = {
  width: number;
  height: number;
  /** Brightness, 0 to 255. */
  grey: Uint8Array;
  /** The flat colour of whatever is at each pixel, as RGB. */
  regions: Uint8Array;
};

const COURSE_METERS = 0.068;
const BRICK_METERS = 0.21;
const PIER_METERS = 0.18;

/** Brightness that a surface has under an overcast sky, 0 to 255. */
const GREY = {
  wall: { dark: 80, mid: 108, light: 158 },
  trim: { dark: 62, mid: 118, light: 168 },
  storefront: { dark: 44, mid: 86, light: 150 },
  glass: 46,
  shade: 168,
  sash: 128,
  iron: 34,
  door: 52,
  sign: 48,
  letters: 205,
};

const hex = (grey: number) => {
  const value = Math.round(Math.max(0, Math.min(255, grey)))
    .toString(16)
    .padStart(2, '0');
  return `#${value}${value}${value}`;
};

const escapeXml = (text: string) =>
  text.replace(/[<>&"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** The lightness a wall should have, for toning a photo to match. */
export const wallGrey = (building: Building) =>
  GREY.wall[building.wallLightness.value ?? 'mid'];

/** Draws a front from its layout, for wherever no photo can be used. */
export const drawFront = async (
  layout: FrontLayout,
  building: Building,
  colors: FrontColors,
  key: string,
  /**
   * A backing only fills the holes in a photo. It stays plain, because small
   * drawn things stand out between photographed ones.
   */
  isBacking = false
): Promise<DrawnFront> => {
  const [, , widthMeters, heightMeters] = layout.wall;
  const width = Math.round(widthMeters * PIXELS_PER_METER);
  const height = Math.round(heightMeters * PIXELS_PER_METER);
  const greyShapes: string[] = [];
  const regionShapes: string[] = [];
  const px = (meters: number) => (meters * PIXELS_PER_METER).toFixed(1);

  const rect = (region: Region, grey: number, [a, b, c, d]: Box) => {
    const at = `x="${px(a)}" y="${px(b)}" width="${px(Math.max(0, c - a))}" height="${px(Math.max(0, d - b))}"`;
    greyShapes.push(`<rect ${at} fill="${hex(grey)}"/>`);
    regionShapes.push(`<rect ${at} fill="${colors[region]}"/>`);
  };
  /** A darkening or lightening that keeps the colour below it. */
  const shade = ([a, b, c, d]: Box, opacity: number, light = false) =>
    greyShapes.push(
      `<rect x="${px(a)}" y="${px(b)}" width="${px(c - a)}" height="${px(d - b)}" fill="${light ? 'white' : 'black'}" opacity="${opacity}"/>`
    );

  const wall = wallGrey(building);
  const trim = isBacking
    ? wall
    : GREY.trim[building.trimLightness.value ?? 'mid'];
  const shop = GREY.storefront[building.storefrontLightness.value ?? 'dark'];
  rect('wall', wall, layout.wall);
  if ((building.wallMaterial.value ?? 'brick') === 'brick') {
    greyShapes.push(
      `<rect width="${width}" height="${height}" fill="url(#brick)"/>`
    );
  }

  const sash =
    !isBacking && seeded(key, 'sash') < 0.6 ? GREY.sash + 60 : GREY.sash - 70;
  const panes = Number(building.windowPanes.value?.[0]) || 1;
  const window = (box: Box, id: string) => {
    const [left, top, right, bottom] = box;
    const head = building.windowHead.value;
    rect('trim', trim, [left - 0.1, bottom, right + 0.1, bottom + 0.12]);
    shade([left - 0.1, bottom + 0.12, right + 0.1, bottom + 0.2], 0.35);
    if (head === 'hooded') {
      rect('trim', trim, [left - 0.16, top - 0.28, right + 0.16, top - 0.08]);
      shade([left - 0.12, top - 0.08, right + 0.12, top], 0.45);
    } else {
      rect('trim', trim, [left - 0.08, top - 0.2, right + 0.08, top]);
    }
    rect('sash', sash, box);
    const middle = (top + bottom) / 2;
    for (const [from, to] of [
      [top + 0.06, middle - 0.03],
      [middle + 0.03, bottom - 0.08],
    ] as const) {
      rect('glass', GREY.glass + seeded(key, id, from) * 26, [
        left + 0.07,
        from,
        right - 0.07,
        to,
      ]);
      for (let pane = 1; pane < Math.min(panes, 3); pane += 1) {
        const at = left + ((right - left) * pane) / Math.min(panes, 3);
        rect('sash', sash, [at - 0.015, from, at + 0.015, to]);
      }
    }
    const drawn = seeded(key, id, 'shade') * 1.1 - 0.25;
    if (drawn > 0 && !isBacking) {
      const end = top + 0.06 + (bottom - top) * Math.min(drawn, 0.7);
      rect('blind', GREY.shade, [left + 0.08, top + 0.06, right - 0.08, end]);
      if (end > middle)
        rect('sash', sash, [left, middle - 0.03, right, middle + 0.03]);
    }
    shade([left, top, right, top + 0.1], 0.55);
    shade([left, top, left + 0.05, bottom], 0.4);
  };

  const street = layout.groundFloor.filter(({ kind }) =>
    ['show-window', 'garage-door'].includes(kind)
  );
  if (building.groundFloor.value === 'storefront' && street.length > 0) {
    const top = Math.min(...street.map(({ box }) => box[1])) - 0.12;
    rect('storefront', shop, [0, top, widthMeters, heightMeters]);
    shade([0, heightMeters - 0.1, widthMeters, heightMeters], 0.4);
  }

  layout.rows.forEach(([top, bottom], row) =>
    layout.columns.forEach(([left, right], column) =>
      window([left, top, right, bottom], `${row}-${column}`)
    )
  );
  for (const [index, { kind, box }] of layout.groundFloor.entries()) {
    const [left, top, right, bottom] = box;
    if (kind === 'window' || kind === 'basement-window') {
      window(box, `ground-${index}`);
    } else if (kind === 'show-window') {
      rect('storefront', isBacking ? GREY.glass : shop + 26, box);
      rect('glass', GREY.glass, [
        left + 0.06,
        top + 0.06,
        right - 0.06,
        bottom - 0.05,
      ]);
      if (isBacking) continue;
      shade(
        [left + 0.06, bottom - 0.6, right - 0.06, bottom - 0.05],
        0.12,
        true
      );
      for (let item = left + 0.15; item < right - 0.3; item += 0.32) {
        const size = 0.14 + seeded(key, index, item) * 0.35;
        rect('sash', 70 + seeded(key, item, 'goods') * 90, [
          item,
          bottom - 0.08 - size,
          item + 0.2,
          bottom - 0.08,
        ]);
      }
      shade([left, top, right, top + 0.25], 0.45);
    } else if (kind === 'door') {
      if (!isBacking)
        rect('trim', trim, [left - 0.12, top - 0.15, right + 0.12, bottom]);
      rect('door', GREY.door, box);
      const glassBottom = top + (bottom - top) * 0.62;
      rect('glass', GREY.glass - 10, [
        left + 0.16,
        top + 0.45,
        right - 0.16,
        glassBottom,
      ]);
      shade([left, top, right, top + 0.18], 0.6);
      shade([left, top, left + 0.08, bottom], 0.4);
    } else if (kind === 'garage-door') {
      rect('door', GREY.door + 18, box);
      for (let at = top + 0.4; at < bottom; at += 0.4) {
        shade([left, at, right, at + 0.03], 0.5);
      }
      shade([left, top, right, top + 0.25], 0.6);
    }
  }

  for (const { text, box, hanging } of layout.signs) {
    if (hanging) continue;
    const [left, top, right, bottom] = box;
    rect('sign', GREY.sign, box);
    shade([left, bottom, right, bottom + 0.08], 0.4);
    if (!text) continue;
    const size = Math.min(
      (bottom - top) * 0.62,
      ((right - left) / text.length) * 1.5
    );
    const attributes = `x="${px((left + right) / 2)}" y="${px((top + bottom) / 2 + size * 0.36)}" font-size="${px(size)}" textLength="${px(Math.min((right - left) * 0.9, text.length * size * 0.66))}" lengthAdjust="spacingAndGlyphs" text-anchor="middle" font-family="Futura, Gill Sans, sans-serif" font-weight="bold"`;
    greyShapes.push(
      `<text ${attributes} fill="${hex(GREY.letters)}">${escapeXml(text)}</text>`
    );
    regionShapes.push(
      `<text ${attributes} fill="${colors.sash}">${escapeXml(text)}</text>`
    );
  }

  if (layout.cornice) {
    const [top, bottom] = layout.cornice;
    rect('trim', trim, [0, top, widthMeters, bottom]);
    shade([0, bottom, widthMeters, bottom + 0.3], 0.4);
    shade(
      [0, top + (bottom - top) * 0.3, widthMeters, top + (bottom - top) * 0.36],
      0.4
    );
    if (building.cornice.value === 'bracketed') {
      const step = widthMeters / Math.max(2, Math.round(widthMeters / 0.8));
      for (let at = 0; at <= widthMeters; at += step) {
        shade(
          [at - 0.09, top + (bottom - top) * 0.36, at + 0.09, bottom],
          0.35
        );
      }
    }
  }
  shade([0, 0, 0.03, heightMeters], 0.4);
  shade([widthMeters - 0.03, 0, widthMeters, heightMeters], 0.4);
  shade([0, heightMeters - PIER_METERS, widthMeters, heightMeters], 0.25);

  const course = COURSE_METERS * PIXELS_PER_METER;
  const brick = BRICK_METERS * PIXELS_PER_METER;
  const svg = (shapes: string[]) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><pattern id="brick" width="${brick}" height="${course * 2}" patternUnits="userSpaceOnUse"><path d="M0 .5H${brick}M0 ${course + 0.5}H${brick}M.5 0V${course}M${brick / 2} ${course}V${course * 2}" stroke="#d8d0c0" stroke-width="1" opacity=".22" fill="none"/></pattern></defs>${shapes.join('')}</svg>`
    );
  const [grey, regions] = await Promise.all([
    sharp(svg(greyShapes)).flatten().greyscale().raw().toBuffer(),
    sharp(svg(regionShapes)).flatten().removeAlpha().raw().toBuffer(),
  ]);
  const grain = await makeGrain(width, height);
  return {
    width,
    height,
    grey: new Uint8Array(
      Uint8ClampedArray.from(
        grey,
        (value, index) => value * (1 + grain[index]!)
      )
    ),
    regions: new Uint8Array(regions),
  };
};

const GRAIN = [
  { scale: 1, strength: 0.035 },
  { scale: 4, strength: 0.03 },
  { scale: 60, strength: 0.012 },
];

/** Wear and film grain: soft noise at a few sizes, as a share of brightness. */
const makeGrain = async (width: number, height: number) => {
  const total = new Float32Array(width * height);
  for (const { scale, strength } of GRAIN) {
    const noise = await sharp({
      create: {
        width: Math.ceil(width / scale) + 1,
        height: Math.ceil(height / scale) + 1,
        channels: 3,
        background: 'black',
        noise: { type: 'gaussian', mean: 128, sigma: 42 },
      },
    })
      .extractChannel(0)
      .toBuffer({ resolveWithObject: true })
      .then(({ data, info }) =>
        sharp(data, {
          raw: { width: info.width, height: info.height, channels: 1 },
        })
          .resize({ width, height, fit: 'fill', kernel: 'cubic' })
          .greyscale()
          .raw()
          .toBuffer()
      );
    for (let index = 0; index < total.length; index += 1) {
      total[index]! += ((noise[index]! - 128) / 42) * strength;
    }
  }
  return total;
};
