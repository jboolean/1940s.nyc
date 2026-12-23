import {
  EquirectangularReflectionMapping,
  Fog,
  HalfFloatType,
  HemisphereLight,
  Vector3,
  DataUtils,
  type DataTexture,
  type Scene as World,
} from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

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
  backgroundStrength: 0.85,
  haze: { color: 0xc3ccd3, near: 45, far: 520 },
};
const SHADOW = { mapSize: 4096, reach: 170, bias: -0.0004, normalBias: 0.04 };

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
  const STEP = 4;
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
  const sky = await new HDRLoader().loadAsync(`/materials/${WEATHER.sky}.hdr`);
  sky.mapping = EquirectangularReflectionMapping;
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
  world.background = sky;
  world.environment = sky;
  world.backgroundRotation.y = turn;
  world.environmentRotation.y = turn;
  world.backgroundIntensity = WEATHER.backgroundStrength;
  world.environmentIntensity = WEATHER.skyStrength;
  const { color, near, far } = WEATHER.haze;
  world.fog = new Fog(color, near, far);

  const { sky: above, ground, strength } = WEATHER.bounce;
  world.add(new HemisphereLight(above, ground, strength));

  const sun = new SunLight(WEATHER.sunColor, WEATHER.sunStrength);
  sun.position.copy(sunDirection);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(SHADOW.mapSize);
  sun.shadow.camera.far = SHADOW.reach;
  sun.shadow.bias = SHADOW.bias;
  sun.shadow.normalBias = SHADOW.normalBias;
  world.add(sun);
};
