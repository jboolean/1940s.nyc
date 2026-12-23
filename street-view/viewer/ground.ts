import {
  CanvasTexture,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { seeded } from '../src/seed.ts';

/**
 * Wear painted over the ground materials: patches, tar seams, cracks, stains
 * and gutter dirt on roads, joints and stains on sidewalks. Drawn once for
 * each width and shared by every stretch of that width.
 */
export const STRETCH = 36;
const PIXELS = 56;
const ANISOTROPY = 12;

const painter = (meters: [number, number], seed: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(meters[0] * PIXELS);
  canvas.height = Math.round(meters[1] * PIXELS);
  const context = canvas.getContext('2d')!;
  context.scale(PIXELS, PIXELS);
  let count = 0;
  const random = (from = 0, to = 1) =>
    from + seeded(`${seed}-${(count += 1)}`) * (to - from);
  const finish = () => {
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = RepeatWrapping;
    map.anisotropy = ANISOTROPY;
    return new MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      depthWrite: false,
    });
  };
  /** Draws something again on the other side, so that stretches join. */
  const wrapped = (draw: () => void) => {
    for (const shift of [-meters[0], 0, meters[0]]) {
      context.save();
      context.translate(shift, 0);
      draw();
      context.restore();
    }
  };
  const blotch = (
    x: number,
    y: number,
    radius: number,
    color: string,
    strength: number
  ) =>
    wrapped(() => {
      const fade = context.createRadialGradient(x, y, 0, x, y, radius);
      fade.addColorStop(0, `rgba(${color},${strength})`);
      fade.addColorStop(0.55, `rgba(${color},${strength * 0.6})`);
      fade.addColorStop(1, `rgba(${color},0)`);
      context.fillStyle = fade;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    });
  const crack = (
    x: number,
    y: number,
    angle: number,
    length: number,
    width: number,
    color: string
  ) => {
    const points: [number, number][] = [[x, y]];
    let way = angle;
    for (let gone = 0; gone < length; gone += 0.18) {
      way += random(-0.5, 0.5);
      way += (angle - way) * 0.25;
      const [px, py] = points.at(-1)!;
      points.push([px + Math.cos(way) * 0.18, py + Math.sin(way) * 0.18]);
    }
    wrapped(() => {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.beginPath();
      points.forEach(([px, py], index) =>
        index === 0 ? context.moveTo(px, py) : context.lineTo(px, py)
      );
      context.stroke();
    });
    return points;
  };
  return { context, random, finish, wrapped, blotch, crack };
};

const made = new Map<string, MeshStandardMaterial>();
const once = (key: string, make: () => MeshStandardMaterial) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key)!;
};

/** Roads of one width are painted this many ways, so that none shows twice. */
export const ROAD_KINDS = 4;

export const roadWear = (width: number, isBlock: boolean, kind = 0) =>
  once(`road-${width.toFixed(1)}-${isBlock}-${kind}`, () => {
    const { context, random, finish, wrapped, blotch, crack } = painter(
      [STRETCH, width],
      `road-${width.toFixed(1)}-${kind}`
    );
    // Darker where wheels run, paler dust between and towards the curbs.
    for (const track of [0.3, 0.42, 0.58, 0.7]) {
      const y = width * track;
      const fade = context.createLinearGradient(0, y - 0.7, 0, y + 0.7);
      fade.addColorStop(0, 'rgba(20,19,18,0)');
      fade.addColorStop(0.5, 'rgba(20,19,18,0.16)');
      fade.addColorStop(1, 'rgba(20,19,18,0)');
      context.fillStyle = fade;
      context.fillRect(0, y - 0.7, STRETCH, 1.4);
    }
    if (!isBlock) {
      // Old repairs, worn almost to the colour of the rest.
      for (let index = 0; index < 8; index += 1) {
        const [x, y] = [random(0, STRETCH), random(0.3, width - 1.6)];
        const [long, wide] = [random(0.8, 3.5), random(0.6, 1.6)];
        const shade = random() > 0.3 ? '30,30,31' : '140,137,130';
        const strength = random(0.1, 0.24);
        const slants = Array.from({ length: 8 }, () => random(-0.16, 0.16));
        wrapped(() => {
          context.filter = 'blur(2px)';
          context.fillStyle = `rgba(${shade},${strength})`;
          context.beginPath();
          context.moveTo(x + slants[0]!, y + slants[1]!);
          context.lineTo(x + long / 2, y + slants[2]!);
          context.lineTo(x + long + slants[3]!, y + slants[3]!);
          context.lineTo(x + long + slants[4]!, y + wide + slants[5]!);
          context.lineTo(x + slants[6]!, y + wide + slants[7]!);
          context.closePath();
          context.fill();
          context.filter = 'none';
        });
      }
      // A few fine cracks, most of them across the road.
      for (let index = 0; index < 4; index += 1) {
        crack(
          random(0, STRETCH),
          random(0, width * 0.5),
          Math.PI / 2 + random(-0.6, 0.6),
          random(1.5, width * 0.5),
          random(0.008, 0.018),
          'rgba(20,19,18,0.45)'
        );
      }
      for (let index = 0; index < 7; index += 1) {
        crack(
          random(0, STRETCH),
          random(0.2, width - 0.2),
          random(-0.3, 0.3),
          random(0.4, 2),
          0.008,
          'rgba(20,19,18,0.28)'
        );
      }
    }
    for (let index = 0; index < 46; index += 1) {
      const isOil = random() > 0.45;
      blotch(
        random(0, STRETCH),
        isOil
          ? random(0.8, 2.4) + (random() > 0.5 ? width - 3.2 : 0)
          : random(0, width),
        random(0.15, isOil ? 0.6 : 1.8),
        isOil ? '10,10,10' : random() > 0.5 ? '176,168,152' : '30,28,26',
        random(0.08, 0.32)
      );
    }
    // Dirt and a damp line in the gutters.
    for (const [edge, way] of [
      [0, 1],
      [width, -1],
    ] as const) {
      const fade = context.createLinearGradient(0, edge, 0, edge + way * 0.75);
      fade.addColorStop(0, 'rgba(24,21,18,0.75)');
      fade.addColorStop(0.35, 'rgba(38,33,27,0.42)');
      fade.addColorStop(1, 'rgba(40,36,30,0)');
      context.fillStyle = fade;
      context.fillRect(0, Math.min(edge, edge + way * 0.75), STRETCH, 0.75);
      for (let index = 0; index < 260; index += 1) {
        const [x, away] = [random(0, STRETCH), random(0, 1) ** 2 * 0.6];
        context.fillStyle =
          random() > 0.5 ? 'rgba(150,135,110,0.5)' : 'rgba(30,24,18,0.6)';
        context.beginPath();
        context.ellipse(
          x,
          edge + way * away,
          random(0.01, 0.05),
          random(0.006, 0.02),
          random(0, 3),
          0,
          Math.PI * 2
        );
        context.fill();
      }
    }
    return finish();
  });

export const sidewalkWear = (width: number) =>
  once(`sidewalk-${width.toFixed(1)}`, () => {
    const { context, random, finish, blotch, crack } = painter(
      [STRETCH, width],
      `sidewalk-${width.toFixed(1)}`
    );
    // Flags of uneven length in two or three rows, each of its own tone.
    const rows = Math.max(2, Math.round(width / 1.5));
    for (let row = 0; row < rows; row += 1) {
      const [top, tall] = [(row * width) / rows, width / rows];
      let x = 0;
      while (x < STRETCH) {
        let long = random(1.2, 2.1);
        if (STRETCH - x - long < 1) long = STRETCH - x;
        const tone = random(-1, 1);
        context.fillStyle =
          tone > 0
            ? `rgba(205,198,184,${tone * 0.24})`
            : `rgba(34,34,36,${-tone * 0.26})`;
        context.fillRect(x, top, long, tall);
        context.strokeStyle = 'rgba(22,20,18,0.72)';
        context.lineWidth = 0.022;
        context.strokeRect(x, top, long, tall);
        context.strokeStyle = 'rgba(225,218,203,0.16)';
        context.lineWidth = 0.014;
        context.strokeRect(x + 0.022, top + 0.022, long, tall);
        if (random() > 0.74) {
          crack(
            x + random(0.2, long - 0.2),
            top,
            Math.PI / 2 + random(-0.5, 0.5),
            tall * random(0.6, 1),
            0.012,
            'rgba(20,18,17,0.7)'
          );
        }
        x += long;
      }
    }
    for (let index = 0; index < 60; index += 1) {
      blotch(
        random(0, STRETCH),
        random(0, width),
        random(0.05, 0.9) * random(0.3, 1),
        random() > 0.25 ? '26,24,22' : '190,184,170',
        random(0.08, 0.34)
      );
    }
    // Soot gathers along the walls.
    const fade = context.createLinearGradient(0, 0, 0, 0.7);
    fade.addColorStop(0, 'rgba(22,20,18,0.5)');
    fade.addColorStop(1, 'rgba(22,20,18,0)');
    context.fillStyle = fade;
    context.fillRect(0, 0, STRETCH, 0.7);
    return finish();
  });

/** A cast-iron cover: a plain rim round a chequer of raised studs. */
export const manholeCover = () =>
  once('manhole', () => {
    const SIZE = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d')!;
    const disc = (radius: number, color: string) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(SIZE / 2, SIZE / 2, radius, 0, Math.PI * 2);
      context.fill();
    };
    disc(128, '#4a4743');
    disc(122, '#706b63');
    disc(108, '#33312e');
    disc(102, '#4f4b46');
    context.save();
    context.beginPath();
    context.arc(SIZE / 2, SIZE / 2, 92, 0, Math.PI * 2);
    context.clip();
    for (let y = 30; y < 230; y += 18) {
      for (let x = 30; x < 230; x += 18) {
        context.fillStyle = '#2d2b29';
        context.fillRect(x + 2, y + 2, 12, 12);
        context.fillStyle = '#76716a';
        context.fillRect(x, y, 11, 11);
      }
    }
    context.restore();
    disc(30, '#33312e');
    disc(26, '#5e5952');
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = ANISOTROPY;
    return new MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.6,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  });
