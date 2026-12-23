import {
  CanvasTexture,
  Color,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { seeded } from '../src/seed.ts';

/**
 * Wear painted over the ground materials: lanes, patches, tar seams, oil and
 * gutter dirt on roads, joints and stains on sidewalks. Drawn once for
 * each width and shared by every stretch of that width.
 */
export const STRETCH = 36;
const SHARPNESS = 56;
/** A very wide road is painted coarser, to keep its picture small. */
const WIDE_ROAD = { meters: 30, sharpness: 36 };
/** A lane of traffic. */
const LANE = 3.3;
const ANISOTROPY = 12;
/**
 * Everything thin is painted in plain grey, and this warms it all afterwards.
 * A canvas keeps whole numbers of each color times its strength, so a faint
 * warm grey came out green or pink.
 */
const WARMTH = new Color(1, 0.965, 0.91);

const painter = (
  meters: [number, number],
  seed: string,
  PIXELS = SHARPNESS
) => {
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
      color: WARMTH,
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
  /** A ragged shape with soft edges: nothing on a road is round. */
  const patch = (
    x: number,
    y: number,
    [long, wide]: [number, number],
    color: string,
    strength: number,
    soft = 0.12
  ) => {
    const CORNERS = 14;
    const corners = Array.from({ length: CORNERS }, (_, index) => {
      const angle = (index / CORNERS) * Math.PI * 2;
      const reach = random(0.55, 1.15);
      return [
        x + (Math.cos(angle) * long * reach) / 2,
        y + (Math.sin(angle) * wide * reach) / 2,
      ] as const;
    });
    // Soft edges come from a few layers of one shape, each a little smaller.
    // The canvas's blur filter stalls the page when used this often.
    const layers = soft > 0.1 ? 5 : 2;
    wrapped(() => {
      context.fillStyle = `rgba(${color},${strength / (layers - 0.5)})`;
      for (let layer = 0; layer < layers; layer += 1) {
        const grow = (soft * (layers - 2 * layer)) / layers;
        const [wider, taller] = [1, wide / long].map(
          (share) => 1 + (2 * grow * share) / long
        );
        context.beginPath();
        corners.forEach(([px, py], index) => {
          const [dx, dy] = [(px - x) * wider!, (py - y) * taller!];
          if (index === 0) context.moveTo(x + dx, y + dy);
          else context.lineTo(x + dx, y + dy);
        });
        context.closePath();
        context.fill();
      }
    });
  };
  return { context, random, finish, wrapped, blotch, crack, patch };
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
    const isWide = width > WIDE_ROAD.meters;
    const { context, random, finish, wrapped, crack, patch } = painter(
      [STRETCH, width],
      `road-${width.toFixed(1)}-${kind}`,
      isWide ? WIDE_ROAD.sharpness : SHARPNESS
    );
    /** How many times what a side street gets, for the area of this road. */
    const share = Math.max(1, width / 8);
    const times = (count: number) => Math.round(count * share);
    const DARK = '13,13,13';
    const PALE = '143,143,143';

    // Uneven tone over the whole road.
    for (let index = 0; index < times(26); index += 1) {
      patch(
        random(0, STRETCH),
        random(0, width),
        [random(2, 9), random(0.8, 2.6)],
        random() > 0.6 ? PALE : DARK,
        random(0.05, 0.16),
        0.35
      );
    }
    // Lanes: oil down the middle of each, two polished wheel tracks beside it.
    const lanes = Math.max(1, Math.floor((width - (isWide ? 7 : 1.5)) / LANE));
    const margin = (width - lanes * LANE) / 2;
    const band = (y: number, half: number, color: string, strength: number) => {
      // In lengths of uneven strength, since no lane is worn evenly.
      for (let x = 0; x < STRETCH; x += 3) {
        patch(
          x + 1.5,
          y + random(-0.08, 0.08),
          [random(4, 6), half * 2],
          color,
          strength * random(0.5, 1.3),
          0.18
        );
      }
    };
    for (let lane = 0; lane < lanes; lane += 1) {
      const middle = margin + (lane + 0.5) * LANE;
      const busy = random(0.5, 1.2);
      band(middle, 0.5, DARK, 0.26 * busy);
      band(middle - 0.85, 0.3, DARK, 0.15 * busy);
      band(middle + 0.85, 0.3, DARK, 0.15 * busy);
      for (let index = 0; index < 34; index += 1) {
        patch(
          random(0, STRETCH),
          middle + random(-0.3, 0.3),
          [random(0.08, 0.5), random(0.06, 0.25)],
          DARK,
          random(0.25, 0.6),
          0.03
        );
      }
    }
    // Repairs: new ground let into old, its edge sealed with tar.
    for (let index = 0; index < times(5); index += 1) {
      const [x, y] = [random(0, STRETCH), random(0.4, width - 2)];
      const [long, wide] = [random(0.6, 2.8), random(0.4, 1.3)];
      const isNew = random() > 0.45;
      const bend = () => random(-0.09, 0.09);
      const corners = [
        [x, y],
        [x + long / 2, y + bend()],
        [x + long, y + bend()],
        [x + long + bend(), y + wide],
        [x + long / 3, y + wide + bend()],
        [x + bend(), y + wide + bend()],
      ] as const;
      const shade = isNew ? '18,18,18' : PALE;
      // A pale repair soon greys over; a strong one looked like card.
      const strength = isNew ? random(0.14, 0.3) : random(0.05, 0.12);
      wrapped(() => {
        context.beginPath();
        corners.forEach(([px, py], at) =>
          at === 0 ? context.moveTo(px, py) : context.lineTo(px, py)
        );
        context.closePath();
        context.fillStyle = `rgba(${shade},${strength})`;
        context.fill();
        context.strokeStyle = `rgba(9,9,9,${isBlock ? 0.18 : 0.4})`;
        context.lineWidth = 0.035;
        context.stroke();
      });
    }
    if (!isBlock) {
      // Tar poured into the cracks, mostly across the road.
      for (let index = 0; index < times(7); index += 1) {
        const isAcross = random() > 0.35;
        crack(
          random(0, STRETCH),
          random(0.2, width * (isAcross ? 0.55 : 1) - 0.2),
          (isAcross ? Math.PI / 2 : 0) + random(-0.35, 0.35),
          random(1, isAcross ? 5 : 3.5),
          random(0.018, 0.045),
          `rgba(11,11,11,${random(0.35, 0.65)})`
        );
      }
      // Iron plates over valves, as beside the curb in the photos.
      for (let index = 0; index < times(2); index += 1) {
        const [x, y] = [random(0, STRETCH), random(0.7, width - 1.2)];
        const size = random(0.25, 0.55);
        context.fillStyle = 'rgba(26,26,26,0.75)';
        context.fillRect(x, y, size, size);
        context.strokeStyle = 'rgba(123,123,123,0.45)';
        context.lineWidth = 0.025;
        context.strokeRect(x + 0.04, y + 0.04, size - 0.08, size - 0.08);
      }
    }
    // Grit and droppings, thicker towards the curbs.
    for (let index = 0; index < times(420); index += 1) {
      context.fillStyle =
        random() > 0.6 ? 'rgba(156,156,156,0.45)' : 'rgba(15,15,15,0.5)';
      context.fillRect(
        random(0, STRETCH),
        random(0, width),
        random(0.015, 0.08),
        random(0.01, 0.035)
      );
    }
    // Black, damp gutters, with what the sweepers missed: paper and leaves.
    for (const [edge, way] of [
      [0, 1],
      [width, -1],
    ] as const) {
      const fade = context.createLinearGradient(0, edge, 0, edge + way * 1.4);
      fade.addColorStop(0, 'rgba(15,15,15,0.82)');
      fade.addColorStop(0.3, 'rgba(26,26,26,0.45)');
      fade.addColorStop(1, 'rgba(26,26,26,0)');
      context.fillStyle = fade;
      context.fillRect(0, Math.min(edge, edge + way * 1.4), STRETCH, 1.4);
      for (let index = 0; index < 40; index += 1) {
        patch(
          random(0, STRETCH),
          edge + way * random(0.05, 0.6),
          [random(0.3, 1.8), random(0.12, 0.5)],
          random() > 0.7 ? '98,98,98' : DARK,
          random(0.25, 0.55),
          0.04
        );
      }
      // By January the leaves are swept or rotted, but for a few brown ones.
      for (let heap = 0; heap < 2; heap += 1) {
        const [x, long] = [random(0, STRETCH), random(0.6, 3)];
        for (let index = 0; index < 22; index += 1) {
          const tone = random();
          context.fillStyle =
            tone > 0.96
              ? 'rgba(198,198,198,0.8)'
              : tone > 0.5
                ? 'rgba(82,66,50,0.7)'
                : 'rgba(50,41,33,0.8)';
          context.beginPath();
          context.ellipse(
            x + random(-long, long) / 2,
            edge + way * (0.03 + random() ** 2 * 0.4),
            random(0.02, 0.07),
            random(0.012, 0.035),
            random(0, 3),
            0,
            Math.PI * 2
          );
          context.fill();
        }
      }
    }
    return finish();
  });

export const sidewalkWear = (width: number) =>
  once(`sidewalk-${width.toFixed(1)}`, () => {
    const { context, random, finish, blotch, crack, patch } = painter(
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
            ? `rgba(183,183,183,${tone * 0.22})`
            : `rgba(28,28,28,${-tone * 0.42})`;
        context.fillRect(x, top, long, tall);
        context.strokeStyle = 'rgba(20,20,20,0.72)';
        context.lineWidth = 0.022;
        context.strokeRect(x, top, long, tall);
        context.strokeStyle = 'rgba(218,218,218,0.16)';
        context.lineWidth = 0.014;
        context.strokeRect(x + 0.022, top + 0.022, long, tall);
        if (random() > 0.74) {
          crack(
            x + random(0.2, long - 0.2),
            top,
            Math.PI / 2 + random(-0.5, 0.5),
            tall * random(0.6, 1),
            0.012,
            'rgba(18,18,18,0.7)'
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
        random() > 0.25 ? '24,24,24' : '184,184,184',
        random(0.08, 0.34)
      );
    }
    // Ground-in dirt over several flags, spilt water, and black gum spots.
    for (let index = 0; index < 34; index += 1) {
      patch(
        random(0, STRETCH),
        random(0, width),
        [random(0.6, 4), random(0.3, 1.6)],
        '38,38,38',
        random(0.1, 0.3),
        0.2
      );
    }
    for (let index = 0; index < 420; index += 1) {
      context.fillStyle = `rgba(17,17,17,${random(0.25, 0.6)})`;
      context.beginPath();
      context.arc(
        random(0, STRETCH),
        random(0, width),
        random(0.01, 0.035),
        0,
        Math.PI * 2
      );
      context.fill();
    }
    // Grime along the curb, where the street splashes up.
    const curb = context.createLinearGradient(0, width, 0, width - 0.8);
    curb.addColorStop(0, 'rgba(24,24,24,0.4)');
    curb.addColorStop(1, 'rgba(24,24,24,0)');
    context.fillStyle = curb;
    context.fillRect(0, width - 0.8, STRETCH, 0.8);
    // Soot gathers along the walls.
    const fade = context.createLinearGradient(0, 0, 0, 0.7);
    fade.addColorStop(0, 'rgba(20,20,20,0.5)');
    fade.addColorStop(1, 'rgba(20,20,20,0)');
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
    disc(122, '#57534d');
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
        context.fillStyle = '#55514b';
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
      roughness: 0.95,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  });
