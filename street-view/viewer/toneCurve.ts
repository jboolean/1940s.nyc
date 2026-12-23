import { CustomToneMapping, ShaderChunk, type WebGLRenderer } from 'three';

/**
 * Leaves everything as it is but the brightest light, which rolls off. The
 * neutral curve of three.js also takes a little from every channel, which
 * makes dark red bricks purple, dark paint navy and shade black.
 */
const START = 0.7;
const FADE_TO_WHITE = 0.15;

const EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
const CURVE = `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < ${START.toFixed(2)} ) return color;
  float room = 1.0 - ${START.toFixed(2)};
  float lowered = 1.0 - room * room / ( peak + room - ${START.toFixed(2)} );
  color *= lowered / peak;
  float fade = 1.0 - 1.0 / ( ${FADE_TO_WHITE.toFixed(2)} * ( peak - lowered ) + 1.0 );
  return mix( color, vec3( lowered ), fade );
}`;

/** Has to run before anything is drawn. */
export const setToneCurve = (renderer: WebGLRenderer) => {
  if (!ShaderChunk.tonemapping_pars_fragment.includes(EMPTY)) {
    throw new Error('This version of three.js has another tone mapping hook');
  }
  ShaderChunk.tonemapping_pars_fragment =
    ShaderChunk.tonemapping_pars_fragment.replace(EMPTY, CURVE);
  renderer.toneMapping = CustomToneMapping;
};
