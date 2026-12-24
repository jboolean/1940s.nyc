/**
 * The file of a building that was modelled from its photo (trial/bake.ts): one
 * joined shape, packed small. Its picture lies beside it. Read by the viewer,
 * and by the scripts that need to know where nobody can walk.
 */
export type HouseFacts = {
  /** The model's name, a folder of trial/. */
  name: string;
  /** Of its front, foot left to right, in metres. */
  width: number;
  /** The highest point, and the roof, without chimneys. */
  top: number;
  roof: number;
  /** How far behind the front the model ends; the map's body goes on there. */
  deep: number;
  /** Or it has all its sides, as at a corner. */
  isWhole: boolean;
  /** What stands on the ground before the front: left, right, out. */
  steps: [left: number, right: number, out: number][];
  /** Share of the front's surface that no photo supplied. */
  drawn: number;
  /** How light its lightest walls are, of 255. */
  light: number;
  /** Photos that it was made from. */
  photos: string[];
  /** The corner of the box that the places count from, and metres a unit. */
  from: [number, number, number];
  unit: number;
  corners: number;
  triangles: number;
  picture: [width: number, height: number];
};

export type HouseShape = {
  /** Metres: right along the front, up, and out to the street. */
  position: Float32Array;
  normal: Int8Array;
  uv: Uint16Array;
  /** Grey, 0 to 255 as in a picture. The picture is white where it counts. */
  tone: Uint8Array;
  index: Uint32Array;
};

/** Every list starts at a multiple of this many bytes. */
const ALIGN = 4;
const aligned = (size: number) => Math.ceil(size / ALIGN) * ALIGN;

/** The places of a shape, in the least whole numbers. */
const packed = (
  { from, unit, corners }: HouseFacts,
  { position }: HouseShape
) =>
  Uint16Array.from({ length: corners * 3 }, (_, at) =>
    Math.round((position[at]! - from[at % 3]!) / unit)
  );

const pipe = async (
  bytes: Uint8Array<ArrayBuffer>,
  through: CompressionStream | DecompressionStream
) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(through)
    ).arrayBuffer()
  );

export const writeHouse = async (facts: HouseFacts, shape: HouseShape) => {
  const lists = [
    new TextEncoder().encode(JSON.stringify(facts)),
    packed(facts, shape),
    shape.uv,
    shape.index,
    shape.normal,
    shape.tone,
  ].map(
    ({ buffer, byteOffset, byteLength }) =>
      new Uint8Array(buffer as ArrayBuffer, byteOffset, byteLength)
  );
  const whole = new Uint8Array(
    lists.reduce((sum, { length }) => sum + aligned(length), ALIGN)
  );
  new DataView(whole.buffer).setUint32(0, lists[0]!.length, true);
  let at = ALIGN;
  for (const list of lists) {
    whole.set(list, at);
    at += aligned(list.length);
  }
  return pipe(whole, new CompressionStream('gzip'));
};

export const readHouse = async (
  file: Uint8Array<ArrayBuffer>
): Promise<{ facts: HouseFacts; shape: HouseShape }> => {
  const { buffer } = await pipe(file, new DecompressionStream('gzip'));
  const size = new DataView(buffer).getUint32(0, true);
  const facts = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, ALIGN, size))
  ) as HouseFacts;
  const { corners, triangles, from, unit } = facts;
  let at = ALIGN + aligned(size);
  const next = <T>(
    List: new (buffer: ArrayBuffer, from: number, length: number) => T,
    length: number,
    bytes: number
  ) => {
    const list = new List(buffer, at, length);
    at += aligned(length * bytes);
    return list;
  };
  const places = next(Uint16Array, corners * 3, 2);
  return {
    facts,
    shape: {
      position: Float32Array.from(
        places,
        (value, index) => from[index % 3]! + value * unit
      ),
      uv: next(Uint16Array, corners * 2, 2),
      index: next(Uint32Array, triangles * 3, 4),
      normal: next(Int8Array, corners * 3, 1),
      tone: next(Uint8Array, corners, 1),
    },
  };
};
