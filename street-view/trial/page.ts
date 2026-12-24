/** Shows one model of the trial. Driven by trial/look.ts. */
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  type Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import {
  depthTarget,
  findCamera,
  GRID,
  type Photo,
  projected,
} from './projector.ts';

export type Kit = {
  /** The same for a thing before the house, which the house has masked. */
  unmasked: () => Kit;
  /** The wrapped photo, by its number in `photos`. */
  photo: (
    number?: number,
    fill?: { color?: string; map?: CanvasTexture }
  ) => ShaderMaterial;
  /** A plain material, lit by the sky and the sun. */
  plain: (color: string) => MeshStandardMaterial;
  /** A picture drawn in code: lettering, bricks, a window. */
  drawn: (
    width: number,
    height: number,
    draw: (pen: CanvasRenderingContext2D) => void
  ) => CanvasTexture;
};
type Model = { photos: Photo[]; build: (kit: Kit) => Group };

const query = new URLSearchParams(location.search);
const name = query.get('model')!;
const { photos, build } = (await import(`./${name}/model.ts`)) as Model;
const renderer = new WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
document.body.append(renderer.domElement);
const scene = new Scene();
scene.background = new Color('#c9ced4');
const sun = new DirectionalLight('#fff', 2.2);
sun.position.set(8, 20, 14);
scene.add(new HemisphereLight('#dfe6ee', '#777', 1.8), sun);

/** Stretches the greys from low to high over the whole scale. */
const withLevels = async (texture: Texture, [low, high]: [number, number]) => {
  const image = texture.image as HTMLImageElement;
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [image.width, image.height];
  const pen = sheet.getContext('2d')!;
  pen.drawImage(image, 0, 0);
  const dots = pen.getImageData(0, 0, sheet.width, sheet.height);
  // The array itself holds every value between 0 and 255.
  for (let i = 0; i < dots.data.length; i += 1)
    if (i % 4 !== 3)
      dots.data[i] = ((dots.data[i]! - low) * 255) / (high - low);
  pen.putImageData(dots, 0, 0);
  // An image again, since wrap.ts reads it as one.
  const blob = await new Promise<Blob | null>((done) => sheet.toBlob(done));
  return new TextureLoader().loadAsync(URL.createObjectURL(blob!));
};

const seen = await Promise.all(
  photos.map(async (photo) => {
    const loaded = await new TextureLoader().loadAsync(
      `/photo/${photo.id}.jpg`
    );
    const texture = photo.levels
      ? await withLevels(loaded, photo.levels)
      : loaded;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = GRID;
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, ...GRID);
    pen.fillStyle = '#fff';
    for (const outline of photo.masks ?? []) {
      pen.beginPath();
      outline.forEach(([x, y]) => pen.lineTo(x, y));
      pen.fill();
    }
    return {
      texture,
      mask: new CanvasTexture(canvas),
      target: depthTarget(),
      ...findCamera(photo),
    };
  })
);
const wrapped: ShaderMaterial[] = [];
/** What stands in front of a house wears what the house has masked. */
const noMask = new CanvasTexture(document.createElement('canvas'));
const kitWith = (isMasked: boolean): Kit => ({
  photo: (number = 0, fill = {}) => {
    const { texture, mask, target, camera } = seen[number]!;
    const material = projected(
      texture,
      isMasked ? mask : noMask,
      target.depthTexture!,
      camera,
      fill
    );
    wrapped.push(material);
    return material;
  },
  plain: (color) =>
    new MeshStandardMaterial({ color, roughness: 0.9, side: 2 }),
  drawn: (width, height, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d')!);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  },
  unmasked: () => kitWith(false),
});
const model = build(kitWith(true));
scene.add(model);
scene.updateMatrixWorld(true);
scene.overrideMaterial = new MeshBasicMaterial({ side: 2 });
for (const { target, camera } of seen) {
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
}
renderer.setRenderTarget(null);
scene.overrideMaterial = null;
const ground = new Mesh(
  new PlaneGeometry(80, 40),
  new MeshStandardMaterial({ color: '#8d8d8b' })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(5, -0.01, 0);
scene.add(ground);

let triangles = 0;
let meshes = 0;
model.traverse((part) => {
  if (!(part instanceof Mesh)) return;
  meshes += 1;
  const { index, attributes } = part.geometry;
  triangles += (index?.count ?? attributes.position.count) / 3;
});

const show = (
  view: string,
  width: number,
  height: number,
  eye?: number[],
  toward?: number[],
  isUnseen = false
) => {
  renderer.setSize(width, height);
  for (const { uniforms } of wrapped) uniforms.showsUnseen!.value = isUnseen;
  let camera = seen[Number(view) || 0]!.camera;
  if (eye && toward) {
    camera = new PerspectiveCamera(60, width / height, 0.1, 500);
    camera.position.set(eye[0]!, eye[1]!, eye[2]!);
    camera.lookAt(toward[0]!, toward[1]!, toward[2]!);
  }
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};
Object.assign(window, {
  show,
  /** For trial/bakePage.ts. */
  stage: { renderer, scene, model, photos },
  facts: {
    triangles,
    meshes,
    cameras: seen.map(({ camera, off, astray, focal }) => ({
      stands: camera.position.toArray().map((v) => +v.toFixed(2)),
      focal: Math.round(focal),
      off: off.map((v) => +v.toFixed(1)),
      centimetres: astray.map((v) => Math.round(v * 100)),
    })),
  },
});
document.body.dataset.ready = 'yes';
