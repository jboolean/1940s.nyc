import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * One pass over the finished picture: black and white on demand, and always a
 * little grain and darkening at the corners. The weights match src/tint.ts, so
 * black and white shows the photos' own greys.
 */
export const makeFilmPass = () =>
  new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      grey: { value: 0 },
      seed: { value: 0 },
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
      varying vec2 at;
      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453);
      }
      void main() {
        vec3 color = texture2D(tDiffuse, at).rgb;
        float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = mix(color, vec3(light), grey);
        color += (noise(gl_FragCoord.xy) - 0.5) * 0.035;
        color *= 1.0 - 0.22 * smoothstep(0.35, 0.8, distance(at, vec2(0.5)));
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
