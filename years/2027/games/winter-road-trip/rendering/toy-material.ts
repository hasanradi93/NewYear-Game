import { ShaderMaterial, type Color } from 'three';
import { BEND, LIGHT, type World } from './world';

export interface ToyOptions {
  /** Not instanced: how awake its lamps are, 0 to 1. */
  awake?: number;
  /** Light of its own, so gold stars shine at night. */
  shine?: number;
  /** Turn a little to both sides and float, for the stars. */
  spin?: boolean;
  /** Shiny paint that mirrors the sky, for the car. */
  gloss?: number;
  /** Fade out right in front of the camera, for things that hang above the road. */
  melt?: boolean;
  /** Wave in the wind, for the scarf. */
  flutter?: boolean;
  /** Colours for the marked parts of a model that is not instanced. */
  wall?: Color;
  roof?: Color;
}

const VERTEX = /* glsl */ `
attribute vec4 aTrait; // glows, first colour, second colour, order of waking
#ifdef USE_INSTANCING
attribute vec4 aLook; // awake, pop, phase, unused
attribute vec3 aWall, aRoof;
#else
uniform vec4 uLook;
uniform vec3 uWall, uRoof;
#endif
varying vec3 vPaint, vNormal, vPlace;
varying vec3 vShine; // glows, awake, distance
varying vec3 vEye;
${BEND}
void main() {
  #ifdef USE_INSTANCING
  mat4 stand = modelMatrix * instanceMatrix;
  vec4 look = aLook; vec3 wall = aWall, roof = aRoof;
  #else
  mat4 stand = modelMatrix;
  vec4 look = uLook; vec3 wall = uWall, roof = uRoof;
  #endif
  vec3 p = position, n = normal;
  p.xz *= 1.0 - look.y * 0.10;
  p.y *= 1.0 + look.y * 0.16;
  #ifdef SPIN
  float turn = sin(uTime * 2.4 + look.z) * 0.85;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  p.xz = spin * p.xz;
  n.xz = spin * n.xz;
  p.y += sin(uTime * 3.4 + look.z) * 0.14;
  #endif
  #ifdef FLUTTER
  p.x += sin(uTime * 15.0 - p.z * 5.0) * p.z * 0.24;
  p.y += sin(uTime * 11.0 - p.z * 4.0) * p.z * 0.16;
  #endif
  vec4 place = stand * vec4(p, 1.0);
  vPlace = place.xyz;
  vNormal = mat3(stand) * n;
  vPaint = color.rgb * mix(mix(vec3(1.0), wall, aTrait.y), roof, aTrait.z);
  float awake = smoothstep(aTrait.w, aTrait.w + 0.16, look.x * 1.16);
  vec3 bent = bend(place.xyz);
  vEye = cameraPosition - bent;
  vec4 seen = viewMatrix * vec4(bent, 1.0);
  vShine = vec3(aTrait.x, awake, length(seen.xyz));
  gl_Position = projectionMatrix * seen;
}`;

const FRAGMENT = /* glsl */ `
uniform float uShine, uGloss;
varying vec3 vPaint, vNormal, vPlace;
varying vec3 vShine, vEye;
${LIGHT}
void main() {
  #ifdef MELT
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (grain > smoothstep(8.5, 12.0, vShine.z)) discard;
  #endif
  vec3 n = normalize(vNormal);
  vec3 light = eveningLight(n, lampLight(vPlace) * (0.62 + 0.38 * n.y));
  light += vec3(1.0, 0.80, 0.52) * headlights(vPlace) * (0.18 + 1.25 * max(n.z, 0.0));
  vec3 day = vPaint * (light + uShine);
  vec3 asleep = mix(vec3(0.030, 0.045, 0.125), vPaint * 0.22, 0.45) * (0.8 + n.y);
  if (uGloss > 0.0) {
    vec3 eye = normalize(vEye);
    vec3 mirror = reflect(-eye, n);
    float rim = 1.0 - clamp(dot(eye, n), 0.0, 1.0);
    rim *= rim * rim;
    day += uGloss * (uDome * (0.10 + 0.9 * rim) * smoothstep(-0.1, 0.6, mirror.y) + uKey * 0.7 * smoothstep(0.93, 0.985, dot(mirror, uKeyFrom)) + lampLight(vPlace) * rim * 0.4);
  }
  vec3 colour = mix(day, mix(asleep, vPaint * (1.02 + 0.3 * n.y + 0.12 * n.z), vShine.y), vShine.x);
  gl_FragColor = vec4(haze(colour, vShine.z), 1.0);
  #include <colorspace_fragment>
}`;

/** Painted clay for every model: colours and soft shadows come from its points, light from the world. */
export function toyMaterial(world: World, options: ToyOptions = {}): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (options.spin) defines.SPIN = '';
  if (options.flutter) defines.FLUTTER = '';
  if (options.melt) defines.MELT = '';
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    vertexColors: true,
    defines,
    uniforms: {
      ...world.uniforms,
      uShine: { value: options.shine ?? 0 },
      uGloss: { value: options.gloss ?? 0 },
      uLook: { value: [options.awake ?? 1, 0, 0, 0] },
      uWall: { value: options.wall ?? [1, 1, 1] },
      uRoof: { value: options.roof ?? [1, 1, 1] },
    },
  });
}
