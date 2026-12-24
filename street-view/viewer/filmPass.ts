import { Matrix4, Vector4, type Texture } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * One pass over the finished picture: black and white on demand, and always a
 * little grain and darkening at the corners. The weights match src/tint.ts, so
 * black and white shows the photos' own greys. With `dim` on, buildings that
 * are not finished (see finished.ts) step back into the dark.
 */
export const makeFilmPass = () =>
  new ShaderPass({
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
      varying vec2 at;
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
        color = mix(color, vec3(light), grey);
        if (dim > 0.0) color *= 1.0 - dim * unfinished();
        color += (noise(gl_FragCoord.xy) - 0.5) * 0.035;
        color *= 1.0 - 0.22 * smoothstep(0.35, 0.8, distance(at, vec2(0.5)));
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
