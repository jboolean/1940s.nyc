/**
 * Stands finished models side by side in a plain street. Driven by
 * factory/street.ts. Every model keeps its own place at 0, since its photo is
 * laid on from there: the eye moves instead, over one common picture.
 */
import {
  AmbientLight,
  BoxGeometry,
  Color,
  Fog,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Texture,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Vector3,
} from 'three';
import { lights, stand } from './stand.ts';

const query = new URLSearchParams(location.search);
const names = query.get('models')!.split(',');
const widths = query.get('widths')!.split(',').map(Number);
/** From wall to wall, and the sidewalk on each side, in metres. */
const across = Number(query.get('across'));
const walk = Number(query.get('walk'));
const long = widths.reduce((sum, width) => sum + width, 0);

const renderer = new WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.autoClear = false;
document.body.append(renderer.domElement);

const street = new Scene();
street.background = new Color('#d3d3d3');
street.fog = new Fog('#d3d3d3', 40, 260);
street.add(...lights(), new AmbientLight('#fff', 0.3));
const FAR = 200;
const slab = async (
  picture: string | null,
  grey: string,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  [z0, z1]: [number, number],
  metres = 4
) => {
  const material = new MeshStandardMaterial({ color: grey, roughness: 1 });
  if (picture) {
    const map = await new TextureLoader().loadAsync(`/surface/${picture}.jpg`);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
    map.repeat.set((x1 - x0) / metres, (z1 - z0 || y1 - y0) / metres);
    material.map = map;
  }
  const part = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material);
  part.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  street.add(part);
};
const ends: [number, number] = [-FAR, long + FAR];
await slab('sidewalk', '#ffffff', ends, [-0.3, 0], [-1, walk]);
await slab('sidewalk', '#ffffff', ends, [-0.3, 0], [across - walk, across + 1]);
await slab('asphalt', '#ffffff', ends, [-0.4, -0.15], [walk, across - walk]);
// Houses not built yet: plain blocks, as on the finished map.
let seed = 7;
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [from, step, z] of [
  [0, -1, [-12, 0]],
  [long, 1, [-12, 0]],
  [-FAR, 1, [across, across + 12]],
] as [number, number, [number, number]][])
  for (let x = from; Math.abs(x - from) < FAR;) {
    const to = x + step * (6 + 3 * next());
    const grey = Math.round(105 + 45 * next());
    await slab(
      null,
      `rgb(${grey},${grey},${grey})`,
      [Math.min(x, to), Math.max(x, to)],
      [0, 14 + 5 * next()],
      z
    );
    x = to;
  }

const views: { camera: PerspectiveCamera; texture: Texture; left: number }[] =
  [];
const houses: { scene: Scene; left: number }[] = [];
let left = 0;
for (const [i, name] of names.entries()) {
  const { scene, seen } = await stand(name, renderer);
  views.push({ ...seen[0]!, left });
  scene.background = null;
  houses.push({ scene, left });
  left += widths[i]!;
}

/** Laid on the fronts and the ground from where the photographer stood. */
const laid = views.map(({ camera: from, texture }) => {
  from.updateMatrixWorld();
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    side: 2,
    uniforms: {
      map: { value: texture },
      see: {
        value: from.projectionMatrix.clone().multiply(from.matrixWorldInverse),
      },
      weight: { value: 1 },
    },
    vertexShader:
      'uniform mat4 see; varying vec4 at; void main(){ at=see*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'uniform sampler2D map; uniform float weight; varying vec4 at; void main(){ if(at.w<=0.) discard; vec2 p=at.xy/at.w*.5+.5; vec2 e=min(p,1.-p); if(min(e.x,e.y)<=0.) discard; float a=smoothstep(.03,.12,e.x)*smoothstep(.03,.1,e.y); gl_FragColor=vec4(texture2D(map,p).rgb,a*weight);\n#include <colorspace_fragment>\n}',
  });
  const planes = new BufferGeometry();
  const [a, b, top, near] = [-70, 90, 60, 40];
  planes.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        a,
        0,
        0,
        b,
        0,
        0,
        a,
        top,
        0,
        b,
        top,
        0,
        a,
        0,
        0,
        b,
        0,
        0,
        a,
        0,
        near,
        b,
        0,
        near,
      ],
      3
    )
  );
  planes.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
  const scene = new Scene();
  const mesh = new Mesh(planes, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, material };
});
/** Between the spots n and m of the row, a part t of the way. */
const between = (
  n: number,
  m: number,
  t: number,
  angle: number,
  width: number,
  height: number,
  withPhoto = true
) => {
  const smooth = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    return c * c * (3 - 2 * c);
  };
  const [p, q] = [n, m].map((i) => {
    const { camera, left } = views[i]!;
    camera.updateMatrixWorld();
    const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld);
    eye.x += left;
    const ahead = new Vector3();
    camera.getWorldDirection(ahead);
    return {
      eye,
      yaw: Math.atan2(ahead.x, -ahead.z),
      pitch: Math.asin(ahead.y),
    };
  });
  const s = smooth(t);
  const eye = p!.eye.clone().lerp(q!.eye, s);
  const yaw = p!.yaw + (q!.yaw - p!.yaw) * s;
  const pitch = p!.pitch + (q!.pitch - p!.pitch) * s;
  const aim = (left: number) => {
    const camera = new PerspectiveCamera(angle, width / height, 0.1, 500);
    camera.position.set(eye.x - left, eye.y, eye.z);
    camera.lookAt(
      eye.x - left + Math.sin(yaw) * Math.cos(pitch),
      eye.y + Math.sin(pitch),
      eye.z - Math.cos(yaw) * Math.cos(pitch)
    );
    return camera;
  };
  renderer.setSize(width, height);
  renderer.clear();
  for (const { scene, left } of [{ scene: street, left: 0 }, ...houses])
    renderer.render(scene, aim(left));
  if (withPhoto)
    for (const [i, weight] of [
      [n, 1 - smooth((t - 0.25) / 0.5)],
      [m, smooth((t - 0.1) / 0.6)],
    ] as const) {
      laid[i]!.material.uniforms.weight!.value = weight;
      renderer.render(laid[i]!.scene, aim(views[i]!.left));
    }
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
Object.assign(window, {
  between,
  spots: views.map(({ camera, left }) => {
    const e = new Vector3().setFromMatrixPosition(camera.matrixWorld);
    return [e.x + left, e.y, e.z];
  }),
  shot: (
    eye: number[],
    toward: number[],
    width: number,
    height: number,
    angle: number
  ) => {
    renderer.setSize(width, height);
    renderer.clear();
    for (const { scene, left } of [{ scene: street, left: 0 }, ...houses]) {
      const camera = new PerspectiveCamera(angle, width / height, 0.1, 500);
      camera.position.set(eye[0]! - left, eye[1]!, eye[2]!);
      camera.lookAt(toward[0]! - left, toward[1]!, toward[2]!);
      renderer.render(scene, camera);
    }
    return renderer.domElement.toDataURL('image/png');
  },
});
document.body.dataset.ready = 'yes';
