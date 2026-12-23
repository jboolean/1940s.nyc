import {
  EquirectangularReflectionMapping,
  Fog,
  HalfFloatType,
  HemisphereLight,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  DataUtils,
  type DataTexture,
  type Scene as World,
} from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { SKY_RANGE } from '../src/skyRange.ts';
import { StillShadow } from './stillShadow.ts';

/**
 * The weather, as one setting. The sky is a photographed one from
 * data/materials.json; its own sun gives the height of the scene's sun, and
 * the sky is turned until the two stand in the same place.
 */
export const WEATHER = {
  sky: 'kloofendal_38d_partly_cloudy_puresky',
  /**
   * Degrees clockwise from north. The sky's sun stands at 38 degrees, which is
   * higher than in January: at the true height the side streets lie in shade
   * all day.
   */
  sunAzimuth: 247,
  sunColor: 0xffecd2,
  sunStrength: 5.4,
  skyStrength: 0.9,
  /**
   * Light thrown back up by the street and the walls opposite. The sky picture
   * is empty below the horizon, so without it shaded walls turn black and blue.
   */
  bounce: { sky: 0xdfe6ea, ground: 0xb0a596, strength: 1.7 },
  backgroundStrength: 0.66,
  haze: { color: 0xc3ccd3, near: 40, far: 400 },
};
/**
 * The same weather with more colour in it: a warm, low sun against blue shade.
 * What it does to photographed walls is in litPhoto.ts.
 */
const RICH = {
  sunColor: 0xffd3a1,
  sunStrength: 6.2,
  bounce: { sky: 0xa9c6f2, ground: 0xc09a72, strength: 1.35 },
  haze: 0xb9c6dc,
};
const SHADOW = { mapSize: 4096, bias: -0.0004, normalBias: 0.04 };

const DEGREES = Math.PI / 180;

/** Finds the sun in a sky picture: where it is brightest. */
const findSun = ({ image, type }: DataTexture) => {
  const { data, width, height } = image as unknown as {
    data: Uint16Array | Float32Array;
    width: number;
    height: number;
  };
  const read = (value: number) =>
    type === HalfFloatType ? DataUtils.fromHalfFloat(value) : value;
  let [best, bestAt] = [0, 0];
  const STEP = 1;
  for (let at = 0; at < width * height; at += STEP) {
    const light = read(data[at * 4]!) + read(data[at * 4 + 1]!);
    if (light > best) [best, bestAt] = [light, at];
  }
  const [x, y] = [bestAt % width, Math.floor(bestAt / width)];
  // As three.js reads an equirectangular picture, stored top row first.
  const around = ((x + 0.5) / width - 0.5) * 2 * Math.PI;
  const up = (0.5 - (y + 0.5) / height) * Math.PI;
  return { around, up };
};

/** The direction to the sun, set once the sky has loaded. */
export const sunDirection = new Vector3(0, 1, 0);

export const lightWorld = async (world: World) => {
  // Made by src/10-make-surfaces.ts: one picture for light, one to look at.
  const [sky, view] = await Promise.all([
    new HDRLoader().loadAsync(
      `${import.meta.env.BASE_URL}materials/${WEATHER.sky}-light.hdr`
    ),
    new TextureLoader().loadAsync(
      `${import.meta.env.BASE_URL}materials/${WEATHER.sky}-view.jpg`
    ),
  ]);
  sky.mapping = EquirectangularReflectionMapping;
  view.mapping = EquirectangularReflectionMapping;
  view.colorSpace = SRGBColorSpace;
  const { around, up } = findSun(sky);
  const azimuth = WEATHER.sunAzimuth * DEGREES;
  sunDirection.set(
    Math.sin(azimuth) * Math.cos(up),
    Math.sin(up),
    -Math.cos(azimuth) * Math.cos(up)
  );
  // The picture's middle column looks along +x and turns towards +z.
  const wanted = Math.atan2(sunDirection.z, sunDirection.x);
  const turn = around - wanted;
  world.background = view;
  world.environment = sky;
  world.backgroundRotation.y = turn;
  world.environmentRotation.y = turn;
  world.backgroundIntensity = WEATHER.backgroundStrength * SKY_RANGE;
  world.environmentIntensity = WEATHER.skyStrength;
  const { color, near, far } = WEATHER.haze;
  const fog = new Fog(color, near, far);
  world.fog = fog;

  const { sky: above, ground, strength } = WEATHER.bounce;
  const bounce = new HemisphereLight(above, ground, strength);
  world.add(bounce);

  const sun = new SunLight(WEATHER.sunColor, WEATHER.sunStrength);
  sun.position.copy(sunDirection);
  sun.castShadow = true;
  const shadow = new StillShadow();
  sun.shadow = shadow;
  shadow.mapSize.setScalar(SHADOW.mapSize);
  shadow.bias = SHADOW.bias;
  shadow.normalBias = SHADOW.normalBias;
  world.add(sun);
  /** Changes between the rich light and the plain one. */
  const setRich = (isRich: boolean) => {
    const { sunColor, sunStrength, bounce: thrown } = isRich ? RICH : WEATHER;
    sun.color.set(sunColor);
    sun.intensity = sunStrength;
    bounce.color.set(thrown.sky);
    bounce.groundColor.set(thrown.ground);
    bounce.intensity = thrown.strength;
    fog.color.set(isRich ? RICH.haze : color);
  };
  return { shadow, setRich };
};
