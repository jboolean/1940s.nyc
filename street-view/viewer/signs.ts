import '@fontsource/goudy-bookletter-1911/400.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/league-gothic/400.css';
import '@fontsource/libre-caslon-text/700.css';
import '@fontsource/libre-franklin/800.css';
import '@fontsource/limelight/400.css';
import '@fontsource/grand-hotel/400.css';
import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import type { FrontLayout } from '../src/frontLayout.ts';
import type { Look } from '../src/scene.ts';

const PIXELS_PER_METER = 160;
/** Invented signs are many and small, and share their pictures. */
const PLAIN_PIXELS_PER_METER = 90;
const MAX_PIXELS = 2048;
const ANISOTROPY = 8;
const OUT = { board: 0.13, painted: 0.012 };

/** Open-license faces drawn from lettering of 1940 or earlier. */
const FACES = {
  serif: ['700 1px "Libre Caslon Text"', '400 1px "Goudy Bookletter 1911"'],
  sans: [
    '400 1px "League Gothic"',
    '800 1px "Libre Franklin"',
    '700 1px "Josefin Sans"',
  ],
  script: ['400 1px "Grand Hotel"'],
  'raised letters': ['700 1px "Josefin Sans"', '400 1px "Limelight"'],
  other: ['400 1px "League Gothic"', '700 1px "Libre Caslon Text"'],
};
/** Ink on dark and on light boards. */
const INKS = {
  dark: ['#d8cfb6', '#d2c5a0', '#c2a564', '#d6d2c4'],
  light: ['#26282b', '#5a2f28', '#2f3a4a', '#2f3d33'],
};
const BOARDS = {
  dark: ['#26292c', '#46302a', '#2b352c', '#2a2624', '#2b303a'],
  light: ['#c9c0a9', '#bfb8a4', '#c4b78f'],
};

export const loadLettering = () =>
  Promise.all(
    Object.values(FACES)
      .flat()
      .map((face) => document.fonts.load(face.replace('1px', '40px')))
  );

/** Signs that no photo shows are lettered in any of these ways. */
const PLAIN_FACES = [...FACES.sans, ...FACES.serif, ...FACES['raised letters']];
const LIGHT_BOARDS = 0.3;
const STREAKS = 9;

/**
 * All signs are painted on a few big sheets, so that they need only a few
 * materials and join into a few meshes.
 */
const SHEET = { width: 4096, height: 2048 };
/** Around each sign, or its neighbour shows at its edges from afar. */
const GUTTER = 6;
type Sheet = {
  context: CanvasRenderingContext2D;
  map: CanvasTexture;
  materials: Map<boolean, MeshStandardMaterial>;
  /** Where the next sign goes, and how tall this row of them is. */
  x: number;
  y: number;
  row: number;
};
type Picture = { sheet: Sheet; uv: [number, number, number, number] };
let sheet: Sheet | undefined;
const pictures = new Map<string, Picture>();

const newSheet = (): Sheet => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, SHEET);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = ANISOTROPY;
  const context = canvas.getContext('2d')!;
  return { context, map, materials: new Map(), x: 0, y: 0, row: 0 };
};

const putOnSheet = (canvas: HTMLCanvasElement): Picture => {
  const [wide, tall] = [canvas.width + 2 * GUTTER, canvas.height + 2 * GUTTER];
  sheet ??= newSheet();
  if (sheet.x + wide > SHEET.width) {
    Object.assign(sheet, { x: 0, y: sheet.y + sheet.row, row: 0 });
  }
  if (sheet.y + tall > SHEET.height) sheet = newSheet();
  const { context, map, x, y } = sheet;
  // Stretched a little first, so that the gutter has the sign's own edge.
  context.drawImage(canvas, x, y, wide, tall);
  context.clearRect(x + GUTTER, y + GUTTER, canvas.width, canvas.height);
  context.drawImage(canvas, x + GUTTER, y + GUTTER);
  map.needsUpdate = true;
  sheet.x += wide;
  sheet.row = Math.max(sheet.row, tall);
  return {
    sheet,
    uv: [
      (x + GUTTER) / SHEET.width,
      1 - (y + GUTTER + canvas.height) / SHEET.height,
      (x + GUTTER + canvas.width) / SHEET.width,
      1 - (y + GUTTER) / SHEET.height,
    ],
  };
};

const sheetMaterial = ({ map, materials }: Sheet, isPainted: boolean) => {
  let material = materials.get(isPainted);
  if (!material) {
    material = new MeshStandardMaterial({
      map,
      transparent: isPainted,
      opacity: isPainted ? 0.8 : 1,
      roughness: 0.7,
    });
    materials.set(isPainted, material);
  }
  return material;
};

const pick = <T>(choices: T[], seed: number) =>
  choices[Math.abs(Math.floor(seed)) % choices.length]!;

type Sign = FrontLayout['signs'][number];

/** A lettered board, or letters painted straight on the wall. */
export const addSign = (
  { text, box: [left, top, right, bottom] }: Sign,
  layout: FrontLayout,
  look: Look,
  seed: number
) => {
  const [wide, tall] = [right - left, bottom - top];
  const turn = seed + text.length * 3;
  const lettering = look.lettering.find((entry) =>
    entry.text.toUpperCase().includes(text.toUpperCase().slice(0, 8))
  );
  const isPainted =
    lettering?.place === 'painted wall' ||
    (!lettering && layout.columns.length === 0 && !look.isPier);
  const isLight = look.isPier || ((turn * 7) % 10) / 10 < LIGHT_BOARDS;
  const ground = lettering?.ground ?? (isLight ? 'light' : 'dark');
  const style = lettering
    ? pick(FACES[lettering.style], turn)
    : pick(look.isPier ? FACES.sans : PLAIN_FACES, turn);
  const key = [
    text,
    ground,
    style,
    turn % 5,
    (wide / tall).toFixed(),
    isPainted,
  ];
  const known = lettering ? undefined : pictures.get(key.join());
  const picture =
    known ??
    drawSign(text, [wide, tall], {
      ground,
      style,
      seed: turn % 5,
      isPainted,
      lettering,
    });
  if (!lettering) pictures.set(key.join(), picture);

  const board = new PlaneGeometry(wide, tall);
  const [u1, v1, u2, v2] = picture.uv;
  const uv = board.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(
      index,
      u1 + (u2 - u1) * uv.getX(index),
      v1 + (v2 - v1) * uv.getY(index)
    );
  }
  const mesh = new Mesh(board, sheetMaterial(picture.sheet, isPainted));
  mesh.position.set(
    (left + right) / 2,
    layout.wall[3] - (top + bottom) / 2,
    isPainted ? OUT.painted : OUT.board
  );
  mesh.receiveShadow = true;
  return mesh;
};

/** Paints the board and its letters. */
const drawSign = (
  text: string,
  [wide, tall]: [number, number],
  {
    ground,
    style,
    seed,
    isPainted,
    lettering,
  }: {
    ground: 'dark' | 'light';
    style: string;
    seed: number;
    isPainted: boolean;
    lettering: Look['lettering'][number] | undefined;
  }
) => {
  const scale = Math.min(
    lettering ? PIXELS_PER_METER : PLAIN_PIXELS_PER_METER,
    MAX_PIXELS / wide
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * scale);
  canvas.height = Math.round(tall * scale);
  const context = canvas.getContext('2d')!;
  const ink = pick(INKS[ground], seed);
  if (!isPainted) {
    context.fillStyle = pick(BOARDS[ground], seed * 3);
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = ink;
    context.globalAlpha = 0.55;
    context.lineWidth = 0.025 * scale;
    const inset = 0.05 * scale;
    context.strokeRect(
      inset,
      inset,
      canvas.width - 2 * inset,
      canvas.height - 2 * inset
    );
    context.globalAlpha = 1;
  }
  const size = canvas.height * 0.62;
  context.font = style.replace('1px', `${size}px`);
  const natural = context.measureText(text).width || 1;
  const fit = Math.min(1.25, (canvas.width * 0.88) / natural);
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.translate(canvas.width / 2, canvas.height * 0.53);
  context.scale(fit, Math.min(1, fit * 1.6));
  if (lettering?.style === 'raised letters') {
    context.shadowColor = 'rgba(0,0,0,0.7)';
    context.shadowOffsetX = 0.03 * scale;
    context.shadowOffsetY = 0.03 * scale;
  }
  context.fillText(text, 0, 0);

  // Rain and soot run down a board, and letters fade under them.
  context.setTransform(1, 0, 0, 1, 0, 0);
  if (!lettering) {
    for (let streak = 0; streak < STREAKS; streak += 1) {
      const share = (Math.sin((seed + 1) * (streak + 3) * 12.9) + 1) / 2;
      context.fillStyle =
        streak % 3 ? 'rgba(20,18,15,0.10)' : 'rgba(190,180,160,0.07)';
      if (!isPainted)
        context.fillRect(
          share * canvas.width,
          0,
          4 + share * 0.5 * scale,
          canvas.height
        );
    }
  }
  return putOnSheet(canvas);
};
