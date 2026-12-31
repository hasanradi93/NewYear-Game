import { ShaderMaterial } from 'three';
import { LIGHT, STRETCH, type World } from './world';

export interface ToyOptions {
  /** Which part of the box this is, so it can grow with the garden. */
  stretch?: 'box' | 'lid';
  /** A path tile: the light can walk along its stones. */
  way?: boolean;
  /** Lives inside the box and gets dark when it sinks below the rim. */
  inside?: boolean;
  /** How much light of the sky it gets, red, green and blue. */
  dusk?: readonly [number, number, number];
  /** Not instanced: how awake its lamps are, 0 to 1. */
  awake?: number;
}

/** The order of KINDS in tools/modeling/models/box_paint.py. The model stores it in the alpha of its colours. */
const VERTEX = /* glsl */ `
#ifdef WAY
attribute vec2 aWay; // side of the tile, distance from its middle
#endif
#ifdef USE_INSTANCING
attribute vec4 aLook; // how far the light walked, where it came in, brightness, awake
attribute vec2 aMood; // squash, highlight
#else
uniform vec4 uLook;
uniform vec2 uMood;
#endif
varying vec3 vPaint, vNormal, vPlace, vLocal;
varying vec4 vShine; // light on the path, awake, highlight, kind
${STRETCH}
void main() {
  #ifdef USE_INSTANCING
  mat4 stand = modelMatrix * instanceMatrix;
  vec4 look = aLook; vec2 mood = aMood;
  #else
  mat4 stand = modelMatrix;
  vec4 look = uLook; vec2 mood = uMood;
  #endif
  vec3 p = position;
  vLocal = p;
  #ifdef STRETCH_BOX
  p = stretchBox(p);
  #endif
  #ifdef STRETCH_LID
  p = stretchLid(p);
  #endif
  float up = max(p.y - 0.03, 0.0);
  p.y += up * mood.x;
  p.xz *= 1.0 - mood.x * 0.45 * smoothstep(0.0, 0.2, up);
  float kind = floor(color.a * 12.75 + 0.5);
  float glow = 0.0;
  #ifdef WAY
  float along = abs(aWay.x - look.y) < 0.5 ? 0.5 - aWay.y : look.y > 3.5 ? aWay.y : 0.5 + aWay.y;
  glow = smoothstep(along - 0.02, along + 0.16, look.x * 1.2) * look.z;
  #endif
  float awake = smoothstep(up, up + 0.3, look.w * 1.5) * look.w;
  vShine = vec4(glow, awake, mood.y, kind);
  if (kind > 7.5 && kind < 8.5) vLocal = p; // the painted moon stays round while the lid grows
  vPaint = color.rgb * color.rgb;
  vNormal = mat3(stand) * normal;
  vec4 place = stand * vec4(p, 1.0);
  vPlace = place.xyz;
  gl_Position = projectionMatrix * viewMatrix * place;
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vPaint, vNormal, vPlace, vLocal;
varying vec4 vShine;
uniform vec2 uGrow;
${LIGHT}
vec3 grain(vec3 paint, vec3 q) {
  float wide = texture2D(uNoise, vec2(q.x * 0.022, (q.y + q.z * 0.8) * 0.13)).r;
  float fine = texture2D(uNoise, vec2(q.x * 0.05 + wide * 0.03, (q.y * 1.1 + q.z) * 0.62)).g;
  return paint * (0.66 + 0.5 * wide) * (0.80 + 0.36 * fine);
}
vec3 sky(vec3 p) {
  float top = 4.4 + uGrow.y * 2.0, high = p.y / top;
  vec3 colour = mix(vec3(0.95, 0.42, 0.24), vec3(0.42, 0.19, 0.44), smoothstep(0.30, 0.45, high));
  colour = mix(colour, vec3(0.075, 0.13, 0.44), smoothstep(0.40, 0.66, high));
  colour = mix(colour, vec3(0.022, 0.05, 0.22), smoothstep(0.62, 1.0, high));
  vec2 moon = (p.xy - vec2(0.50 * (2.1 + uGrow.x), top * 0.74)) / 0.33;
  float far = length(moon);
  colour += vec3(0.42, 0.36, 0.30) * exp(-far * far * 0.24);
  // Two soft seas make the disc a moon.
  float seas = smoothstep(0.42, 0.1, length(moon - vec2(-0.30, 0.22))) + smoothstep(0.34, 0.08, length(moon - vec2(0.28, -0.26)));
  vec3 disc = vec3(1.25, 1.10, 0.80) * (1.0 - 0.13 * seas) * (0.86 + 0.14 * smoothstep(1.0, 0.5, far));
  return mix(colour, disc, smoothstep(1.02, 0.97, far));
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vPlace);
  float kind = vShine.w;
  vec3 paint = vPaint;
  float soft = kind > 0.5 && kind < 1.5 ? 0.42 : 0.22;
  vec3 light = lightOn(vPlace, n, soft);
  float edge = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 colour;
  if (kind < 0.5) { // painted clay
    colour = paint * light * (1.0 + 0.35 * edge);
  } else if (kind < 1.5) { // snow, with tiny crystals
    float ice = texture2D(uNoise, vPlace.xz * 1.9 + v.xy * 0.35).b * texture2D(uNoise, vPlace.zx * 2.7 - v.zy * 0.3).a;
    colour = paint * light + light * smoothstep(0.70, 0.92, ice) * 0.55;
  } else if (kind < 3.5) { // oiled wood
    colour = grain(paint, kind < 2.5 ? vLocal : vLocal.zyx) * light;
    float gloss = pow(max(dot(n, normalize(v + uKeyFrom)), 0.0), 26.0);
    colour += (uKey * gloss * 0.20 + uDome * edge * 0.10) * (0.5 + paint * 2.0);
  } else if (kind < 4.5) { // brass
    vec3 r = reflect(-v, n);
    r = normalize(r + 0.24 * vec3(sin(vPlace.x * 2.1 + vPlace.y), sin(vPlace.y * 3.7 + vPlace.x * 0.8), 0.0)); // hammered by hand
    vec3 room = mix(vec3(0.20, 0.09, 0.05), vec3(0.50, 0.48, 0.62), smoothstep(-0.25, 0.95, r.y));
    room += vec3(2.3, 1.7, 1.05) * pow(max(dot(r, uKeyFrom), 0.0), 8.0) + poolAt(vPlace) * 0.9 + vec3(1.0, 0.6, 0.25) * uJoy * 0.25;
    // A gleam wanders over the brass from time to time.
    room += vec3(1.6, 1.25, 0.8) * pow(0.5 + 0.5 * sin(vPlace.x * 1.5 + vPlace.y * 1.1 - vPlace.z * 0.8 - uTime * 1.15), 30.0);
    colour = paint * vec3(1.0, 0.84, 0.62) * (room * 1.3 + light * 0.2);
  } else if (kind < 5.5) { // a stone of the path
    vec3 ember = vec3(1.0, 0.16, 0.010) * (1.6 + 0.16 * sin(uTime * 2.2 + vPlace.x * 3.0 + vPlace.z * 2.0) + uJoy * 0.3);
    ember += vec3(0.42, 0.20, 0.025) * max(0.0, n.y);
    colour = mix(paint * light, ember, vShine.x);
  } else if (kind < 6.5) { // lantern glass, windows and bulbs
    float on = max(vShine.x, vShine.y);
    vec3 dark = vec3(0.30, 0.37, 0.62) * light * (0.55 + 0.45 * n.y) + uDome * (edge * 0.5 + 0.5 * pow(max(dot(n, normalize(v + uKeyFrom)), 0.0), 40.0));
    colour = mix(dark, paint * paint * 1.6 + vec3(0.55, 0.26, 0.05) * pow(max(dot(n, v), 0.0), 2.0), on);
  } else if (kind < 7.5) { // always shining
    colour = paint * 1.7;
  } else if (kind < 8.5) { // the sky inside the lid
    colour = sky(vLocal) * (0.62 + 0.18 * light.g + uBurst * 0.25);
  } else { // felt and fur
    colour = paint * light * (0.94 + 0.9 * edge);
  }
  #ifdef INSIDE
  colour *= smoothstep(-0.75, -0.16, vPlace.y);
  #endif
  colour += vec3(1.0, 0.72, 0.30) * vShine.z * (0.10 + 0.5 * edge);
  gl_FragColor = vec4(finish(colour), 1.0);
  #include <colorspace_fragment>
}`;

/** One material for everything that looks handmade: clay, snow, wood, brass, glass and felt. */
export function toyMaterial(world: World, options: ToyOptions = {}): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (options.stretch === 'box') defines.STRETCH_BOX = '';
  if (options.stretch === 'lid') defines.STRETCH_LID = '';
  if (options.way) defines.WAY = '';
  if (options.inside) defines.INSIDE = '';
  if (options.dusk) defines.DUSK = `vec3(${options.dusk.map((part) => part.toFixed(3)).join(', ')})`;
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    vertexColors: true,
    defines,
    uniforms: {
      ...world.uniforms,
      uLook: { value: [0, 4, 0, options.awake ?? 1] },
      uMood: { value: [0, 0] },
    },
  });
}
