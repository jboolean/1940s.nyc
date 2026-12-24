import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';
import { readHouse, type HouseShape } from '../src/houseFile.ts';
import {
  placed,
  withHouses,
  type House,
  type HouseEntry,
} from '../src/houses.ts';
import type { Scene } from '../src/scene.ts';
import { litPhoto } from './litPhoto.ts';
import { surroundingsOf } from './surroundings.ts';

const lists = import.meta.glob<{ default: HouseEntry[] }>(
  '../data/block-*/houses.json'
);
const ANISOTROPY = 12;
const loader = new TextureLoader();

const load = async ({ model }: HouseEntry) => {
  const file = `${import.meta.env.BASE_URL}houses/${model}.house`;
  try {
    const answer = await fetch(file);
    if (!answer.ok) throw new Error(`status ${answer.status}`);
    return [await readHouse(new Uint8Array(await answer.arrayBuffer()))];
  } catch (error) {
    console.error(`${file} was not baked on this machine`, error);
    return [];
  }
};

/** The block with its modelled buildings in place, and their shapes. */
export const loadHouses = async (block: number, scene: Scene) => {
  const list = await lists[`../data/block-${block}/houses.json`]?.();
  const entries = list?.default ?? [];
  const found = (await Promise.all(entries.map(load))).flat();
  return {
    scene: withHouses(
      scene,
      entries,
      new Map(found.map(({ facts }) => [facts.name, facts]))
    ),
    shapes: new Map(found.map(({ facts, shape }) => [facts.name, shape])),
  };
};

const toLight = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** One mesh for the whole building, in the world's own axes. */
export const buildHouse = (house: House, shape: HouseShape, color: string) => {
  const { facts, left, along, normal, fit } = house;
  const geometry = new BufferGeometry();
  const at = Array.from({ length: facts.corners }, (_, index) => index);
  const three = (list: ArrayLike<number>, index: number) =>
    [0, 1, 2].map((axis) => list[index * 3 + axis]!) as [
      number,
      number,
      number,
    ];
  const way = new Vector3();
  const put = (name: string, size: number, values: number[]) =>
    geometry.setAttribute(name, new Float32BufferAttribute(values, size));
  put(
    'position',
    3,
    at.flatMap((index) => placed(house, three(shape.position, index)))
  );
  put(
    'normal',
    3,
    at.flatMap((index) => {
      const [x, y, z] = three(shape.normal, index);
      return way
        .set(along[0] * x + normal[0] * z, y, along[1] * x + normal[1] * z)
        .normalize()
        .toArray();
    })
  );
  put(
    'uv',
    2,
    Array.from(shape.uv, (value) => value / 65535)
  );
  put(
    'color',
    3,
    at.flatMap((index) =>
      Array<number>(3).fill(toLight(shape.tone[index]! / 255))
    )
  );
  geometry.setIndex([...shape.index]);
  const map = loader.load(
    `${import.meta.env.BASE_URL}houses/${facts.name}.webp`
  );
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = ANISOTROPY;
  const width = facts.width * fit.across;
  const surroundings = surroundingsOf({
    left,
    right: [left[0] + along[0] * width, left[1] + along[1] * width],
    height: facts.top * fit.up,
  });
  const photo = litPhoto(map, surroundings, undefined, {
    color,
    light: facts.light,
  });
  const bare = new MeshLambertMaterial({ color: '#c9c4ba' });
  const mesh = new Mesh(geometry, photo);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return {
    object: mesh,
    wall: { surroundings, normal },
    /** Without its photo a model shows its bare shape. */
    show: (version: 'photo' | 'kit') => {
      mesh.material = version === 'photo' ? photo : bare;
    },
  };
};
