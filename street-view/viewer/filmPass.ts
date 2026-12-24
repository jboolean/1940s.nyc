import {
  DataTexture,
  LinearFilter,
  Matrix4,
  Vector4,
  type Texture,
} from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { TABLE_SIZE, tableOf, type Settings } from './darkroom.ts';

const GRAIN = 0.035;
const VIGNETTE = 0.22;

/**
 * One pass over the finished picture: black and white on demand, and always a
 * little grain and darkening at the corners. The weights match src/tint.ts, so
 * black and white shows the photos' own greys. With `dim` on, buildings that
 * are not finished (see finished.ts) step back into the dark. The look set in
 * the darkroom (darkroom.ts) comes on top, while the colours are still there.
 */
export const makeFilmPass = () => {
  const table = new DataTexture(new Uint8Array(TABLE_SIZE * 4), TABLE_SIZE, 1);
  table.magFilter = LinearFilter;
  table.minFilter = LinearFilter;
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      grey: { value: 0 },
      seed: { value: 0 },
      dim: { value: 0 },
      depth: { value: null as Texture | null },
      plan: { value: null as Texture | null },
      heights: { value: null as Texture | null },
      area: { value: new Vector4(0, 0, 1, 1) },
      toWorld: { value: new Matrix4() },
      look: { value: null as Texture | null },
      hasMix: { value: false },
      hasTone: { value: false },
      grain: { value: GRAIN },
      vignette: { value: VIGNETTE },
    },
    vertexShader: `
      varying vec2 at;
      void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float grey;
      uniform float seed;
      uniform float dim;
      uniform sampler2D depth;
      uniform sampler2D plan;
      uniform sampler2D heights;
      uniform vec4 area;
      uniform mat4 toWorld;
      uniform sampler2D look;
      uniform bool hasMix;
      uniform bool hasTone;
      uniform float grain;
      uniform float vignette;
      varying vec2 at;
      vec4 lookAt(float share) {
        float last = ${(TABLE_SIZE - 1).toFixed(1)};
        return texture2D(look, vec2(
          (clamp(share, 0.0, 1.0) * last + 0.5) / (last + 1.0), 0.5));
      }
      // Lightens or darkens a grey by the hue it comes from. A colour that is
      // grey already stays as it is.
      float mixed(vec3 color, float light) {
        float high = max(color.r, max(color.g, color.b));
        float chroma = high - min(color.r, min(color.g, color.b));
        if (chroma <= 0.0) return light;
        float sixth = high == color.r ? (color.g - color.b) / chroma
          : high == color.g ? (color.b - color.r) / chroma + 2.0
          : (color.r - color.g) / chroma + 4.0;
        float amount = lookAt(fract(sixth / 6.0)).g * 2.0 - 1.0;
        // Weathered paint and brick are dull, so full weight comes early.
        return light * (1.0 + amount * min(1.0, 1.5 * chroma / high));
      }
      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453);
      }
      float unfinished() {
        float far = texture2D(depth, at).r;
        if (far >= 1.0) return 0.0;
        vec4 spot = toWorld * vec4(vec3(at, far) * 2.0 - 1.0, 1.0);
        spot /= spot.w;
        vec2 onPlan = (spot.xz - area.xy) / area.zw;
        // Streets and sidewalks stay as they are.
        float isAbove = smoothstep(
          0.2, 0.5, spot.y - texture2D(heights, onPlan).r);
        return texture2D(plan, onPlan).r * isAbove;
      }
      void main() {
        vec3 color = texture2D(tDiffuse, at).rgb;
        float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
        if (hasMix && grey > 0.0) light = mixed(color, light);
        color = mix(color, vec3(light), grey);
        if (hasTone && grey > 0.0) {
          color = vec3(
            lookAt(color.r).r, lookAt(color.g).r, lookAt(color.b).r);
        }
        if (dim > 0.0) color *= 1.0 - dim * unfinished();
        color += (noise(gl_FragCoord.xy) - 0.5) * grain;
        color *= 1.0 - vignette * smoothstep(0.35, 0.8, distance(at, vec2(0.5)));
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  pass.uniforms.look!.value = table;
  const setLook = (settings: Settings) => {
    const { hasMix, hasTone } = tableOf(
      settings,
      table.image.data as Uint8Array
    );
    table.needsUpdate = true;
    pass.uniforms.hasMix!.value = hasMix;
    pass.uniforms.hasTone!.value = hasTone;
    pass.uniforms.grain!.value = (GRAIN * settings.grain!) / 100;
    pass.uniforms.vignette!.value = (VIGNETTE * settings.vignette!) / 100;
  };
  return Object.assign(pass, { setLook });
};
