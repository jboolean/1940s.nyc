/**
 * Straightens the front of a building out of a photo, to a ruler in metres.
 * Usage: node factory/flat.ts <name> <photo id> <width in metres> <ax,ay bx,by cx,cy dx,dy> [height]
 * The corners of the wall in the photo's grid (1000 by 1500): left foot, left
 * top, right top, right foot. The height comes out of the photo itself, since
 * the photographer's eye was about 1.7 m above the street.
 * A name that ends in +2 is a second photo of that building: its corners are
 * moved until it lines up with the first, and it is refused if it does not.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { Vector3 } from 'three';
import { STORE_DIR } from '../src/paths.ts';
import { findCamera, GRID, type Pair } from '../trial/projector.ts';
import { lineUp } from './lineUp.ts';

const [name, id, wide, corners, given] = process.argv.slice(2);
const width = Number(wide);
let seen = corners!
  .trim()
  .split(/\s+/)
  .map((one) => one.split(',').map(Number) as [number, number]);
if (seen.length !== 4) throw new Error('Pass four corners');
const flats = path.join(STORE_DIR, 'factory/flat');
if (name!.endsWith('+2')) {
  const first = JSON.parse(
    await readFile(path.join(flats, `${name!.slice(0, -2)}.json`), 'utf8')
  ) as { id: string; corners: [number, number][]; height: number };
  const met = await lineUp(
    first,
    { id: id!, corners: seen },
    width,
    Number(given ?? first.height)
  );
  if (!met || met.apart > 0.07 || met.share < 0.6) {
    await rm(path.join(flats, `${name}.json`), { force: true });
    console.log(
      `REFUSED: this photo does not line up with the first (${met ? `${met.apart} m apart` : 'too little in common'}). It may show the neighbour. Mark it again once, or go without it.`
    );
    process.exit(0);
  }
  console.log(`Lined up with the first photo: ${JSON.stringify(met)}`);
  seen = met.corners;
}
const pairsFor = (height: number): Pair[] =>
  (
    [
      [0, 0, 0],
      [0, height, 0],
      [width, height, 0],
      [width, 0, 0],
    ] as Pair['at'][]
  ).map((at, i) => ({ at, seen: seen[i]! }));

/** Where the photographer stood for a height, and how unlikely that is. */
const solveFor = (height: number) =>
  [-35, -15, width / 2, width + 15, width + 35]
    .map((x) => {
      const start: Pair['at'] = [x, 1.7, 15];
      const found = findCamera({ id: id!, pairs: pairsFor(height), start });
      const { position, rotation } = found.camera;
      const miss =
        Math.hypot(...found.off) +
        Math.abs(position.y - 1.7) * 4 +
        Math.abs(rotation.z) * 40 +
        (position.z < 3 ? 1000 : 0);
      return { ...found, height, miss: Number.isFinite(miss) ? miss : 1e9 };
    })
    .reduce((a, b) => (b.miss < a.miss ? b : a));
const best = (heights: number[]) =>
  heights.map(solveFor).reduce((a, b) => (b.miss < a.miss ? b : a));
const rough = given
  ? solveFor(Number(given))
  : best(Array.from({ length: 24 }, (_, i) => 5 + i));
const solved = given
  ? rough
  : best(Array.from({ length: 19 }, (_, i) => rough.height - 0.9 + i * 0.1));
const { camera, height } = solved;

const photo = await sharp(path.join(STORE_DIR, 'photos/full', `${id}.jpg`))
  .greyscale()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width: across, height: down } = photo.info;
const SCALE = 80;
const [SIDE, OVER, UNDER] = [1, 1.5, 1];
const columns = Math.round((width + 2 * SIDE) * SCALE);
const rows = Math.round((height + OVER + UNDER) * SCALE);
const spot = (x: number, y: number, z = 0) => {
  const point = new Vector3(x, y, z).project(camera);
  return [((point.x + 1) / 2) * across, ((1 - point.y) / 2) * down] as const;
};
const straighten = (
  wide: number,
  tall: number,
  from: (column: number, row: number) => readonly [number, number]
) => {
  const flat = Buffer.alloc(wide * tall);
  for (let row = 0; row < tall; row += 1)
    for (let column = 0; column < wide; column += 1) {
      const [u, v] = from(column, row);
      const [i, j] = [Math.floor(u), Math.floor(v)];
      if (i < 0 || j < 0 || i >= across - 1 || j >= down - 1) continue;
      const grey = (a: number, b: number) =>
        photo.data[(j + b) * across + i + a]!;
      const [s, t] = [u - i, v - j];
      flat[row * wide + column] =
        (grey(0, 0) * (1 - s) + grey(1, 0) * s) * (1 - t) +
        (grey(0, 1) * (1 - s) + grey(1, 1) * s) * t;
    }
  return flat;
};
const flat = straighten(columns, rows, (column, row) =>
  spot(column / SCALE - SIDE, height + OVER - row / SCALE)
);
/** Lines every metre, bold at the wall's own edges. */
const ruler = () => {
  const lines: string[] = [];
  const line = (a: number[], b: number[], bold: boolean) =>
    lines.push(
      `<path d="M${a.join()}L${b.join()}" stroke="${bold ? '#ff0' : '#0ff'}" stroke-width="${bold ? 2 : 1}" opacity="${bold ? 0.9 : 0.35}"/>`
    );
  const label = (x: number, y: number, value: number) =>
    lines.push(
      `<text x="${x}" y="${y}" font-size="20" fill="#ff0" stroke="#000" stroke-width="4" paint-order="stroke">${value}</text>`
    );
  for (let x = 0; x <= width; x += 1) {
    const at = (x + SIDE) * SCALE;
    line([at, 0], [at, rows], x === 0);
    for (let y = 60; y < rows; y += 640) label(at + 3, y, x);
  }
  line([(width + SIDE) * SCALE, 0], [(width + SIDE) * SCALE, rows], true);
  for (let y = 0; y <= height; y += 1) {
    const at = (height + OVER - y) * SCALE;
    line([0, at], [columns, at], y === 0);
    label(4, at - 4, y);
  }
  line([0, OVER * SCALE], [columns, OVER * SCALE], true);
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns}" height="${rows}">${lines.join('')}</svg>`
  );
};
const out = flats;
await mkdir(out, { recursive: true });
const whole = await sharp(flat, {
  raw: { width: columns, height: rows, channels: 1 },
})
  .toColourspace('srgb')
  .composite([{ input: ruler() }])
  .png()
  .toBuffer();
const half = Math.ceil(rows / 2 / SCALE) * SCALE;
const cut = async (end: string, top: number, tall: number) =>
  sharp(whole)
    .extract({ left: 0, top, width: columns, height: tall })
    .jpeg({ quality: 88 })
    .toFile(path.join(out, `${name}-${end}.jpg`));
await cut('upper', 0, half);
await cut('lower', half, rows - half);

// For the surveyor: the corners in the photo beside the straightened front.
const [us, vs] = [seen.map(([u]) => u), seen.map(([, v]) => v)];
const box = {
  left: Math.max(0, Math.min(...us) - 40),
  top: Math.max(0, Math.min(...vs) - 40),
  right: Math.min(GRID[0], Math.max(...us) + 40),
  bottom: Math.min(GRID[1], Math.max(...vs) + 40),
};
const TALL = 1400;
const k = across / GRID[0];
const zoom = TALL / (box.bottom - box.top);
const marks = seen
  .map(([u, v]) => [(u - box.left) * zoom, (v - box.top) * zoom])
  .map((at) => at.join())
  .join(' ');
const crop = await sharp(
  await sharp(path.join(STORE_DIR, 'photos/full', `${id}.jpg`))
    .extract({
      left: Math.round(box.left * k),
      top: Math.round(box.top * k),
      width: Math.round((box.right - box.left) * k),
      height: Math.round((box.bottom - box.top) * k),
    })
    .resize(Math.round((box.right - box.left) * zoom), TALL, { fit: 'fill' })
    .toColourspace('srgb')
    .toBuffer()
)
  .composite([
    {
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round((box.right - box.left) * zoom)}" height="${TALL}"><polygon points="${marks}" fill="none" stroke="#ff0" stroke-width="2"/></svg>`
      ),
    },
  ])
  .png()
  .toBuffer({ resolveWithObject: true });
const straight = await sharp(whole)
  .resize({ height: TALL })
  .toBuffer({ resolveWithObject: true });
await sharp({
  create: {
    width: crop.info.width + 20 + straight.info.width,
    height: TALL,
    channels: 3,
    background: '#000',
  },
})
  .composite([
    { input: crop.data, left: 0, top: 0 },
    { input: straight.data, left: crop.info.width + 20, top: 0 },
  ])
  .jpeg({ quality: 85 })
  .toFile(path.join(out, `${name}.jpg`));

/** The side wall turned to the photographer, on a ruler of its own. */
const FAR = 24;
const GREW = 50;
const eye = camera.position.x;
const which = eye < -1 ? 'left' : eye > width + 1 ? 'right' : null;
const sideWall = await (async () => {
  if (!which) return null;
  const at = which === 'left' ? 0 : width;
  const inside = (back: number) => {
    const [u] = spot(at, height / 2, -back);
    return u > 0.02 * across && u < 0.98 * across;
  };
  let reach = 0;
  while (reach < FAR && inside(reach + 1)) reach += 1;
  if (reach < 2) return null;
  const [wide, tall] = [reach * GREW, Math.round((height + 2) * GREW)];
  const pixels = straighten(wide, tall, (column, row) =>
    spot(
      at,
      height + 1 - row / GREW,
      which === 'left' ? column / GREW - reach : -column / GREW
    )
  );
  const lines = Array.from({ length: reach + 1 }, (_, i) => {
    const x = which === 'left' ? i - reach : i;
    return `<path d="M${i * GREW},0V${tall}" stroke="#0ff" opacity="0.35"/><text x="${i * GREW + 2}" y="${tall - 6}" font-size="16" fill="#ff0" stroke="#000" stroke-width="3" paint-order="stroke">${x}</text>`;
  });
  for (let y = 0; y <= height; y += 1) {
    const v = (height + 1 - y) * GREW;
    lines.push(
      `<path d="M0,${v}H${wide}" stroke="${y ? '#0ff' : '#ff0'}" opacity="${y ? 0.35 : 0.9}"/><text x="2" y="${v - 3}" font-size="16" fill="#ff0" stroke="#000" stroke-width="3" paint-order="stroke">${y}</text>`
    );
  }
  await sharp(pixels, { raw: { width: wide, height: tall, channels: 1 } })
    .toColourspace('srgb')
    .composite([
      {
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${tall}">${lines.join('')}</svg>`
        ),
      },
    ])
    .jpeg({ quality: 88 })
    .toFile(path.join(out, `${name}-side.jpg`));
  return { which, reach, scale: GREW };
})();

const stands = camera.position.toArray().map((v) => +v.toFixed(1));
const aslant = Math.round(
  (Math.atan2(Math.abs(stands[0]! - width / 2), stands[2]!) * 180) / Math.PI
);
const facts = {
  name,
  id,
  width,
  height: +height.toFixed(2),
  stands,
  aslant,
  corners: seen,
  scale: SCALE,
  side: SIDE,
  over: OVER,
  half,
  sideWall,
  crop: { left: box.left, top: box.top, zoom: +zoom.toFixed(4) },
};
await writeFile(path.join(out, `${name}.json`), JSON.stringify(facts));
console.log(
  JSON.stringify({
    height: facts.height,
    stands,
    degreesAslant: aslant,
    picture: path.join(out, `${name}.jpg`),
    crop: `u = ${box.left} + px / ${zoom.toFixed(3)}, v = ${box.top} + py / ${zoom.toFixed(3)}`,
  })
);
