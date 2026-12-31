import { Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from 'three';
import { LIGHT, type World } from '../drawing/world';

const HEIGHT = -1.29;

const VERTEX = /* glsl */ `
varying vec3 vPlace;
void main() {
  vec4 place = modelMatrix * vec4(position, 1.0);
  vPlace = place.xyz;
  gl_Position = projectionMatrix * viewMatrix * place;
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vPlace;
uniform vec2 uGrow;
uniform float uGlow;
${LIGHT}
float cloth(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  return texture2D(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 64.0).r;
}
float folds(vec2 p) {
  vec2 q = mat2(0.86, 0.5, -0.5, 0.86) * p;
  float bend = cloth(q * 0.22 + 9.0) * 2.4;
  return cloth(vec2(q.x * 0.17 + bend * 0.5, q.y * 0.62 + bend)) * 0.8 + cloth(q * vec2(0.5, 1.3) + 31.0) * 0.26;
}
void main() {
  vec2 p = vPlace.xz;
  float high = folds(p), step = 0.09;
  vec3 n = normalize(vec3((high - folds(p + vec2(step, 0.0))) * 5.5, 1.0, (high - folds(p + vec2(0.0, step))) * 5.5));
  vec3 v = normalize(cameraPosition - vPlace);
  float facing = max(dot(n, v), 0.0);
  float key = max(dot(n, uKeyFrom), 0.0);
  vec3 colour = vec3(0.012, 0.022, 0.092) * (0.5 + 0.9 * key);
  colour += vec3(0.042, 0.066, 0.235) * pow(1.0 - facing, 1.6) * (0.45 + 0.95 * key);
  // The box throws a soft shadow to the right, and warm light spills over its walls.
  vec2 room = vec2(2.43) + uGrow;
  vec2 away = abs(p - vec2(0.24, -0.05)) - room + 0.3;
  float far = length(max(away, 0.0)) + min(max(away.x, away.y), 0.0) - 0.3;
  colour *= mix(0.10, 1.0, smoothstep(-0.12, 1.25, far));
  vec2 near = abs(p) - room + 0.3;
  float spill = length(max(near, 0.0));
  colour += vec3(1.0, 0.52, 0.2) * uGlow * exp(-spill * 1.1) * (0.16 + 0.35 * pow(1.0 - facing, 1.5));
  // The lamp of the room lights the middle of the table and leaves the rest to the night.
  colour *= 0.34 + 0.95 * exp(-dot(p * vec2(0.9, 0.7), p * vec2(0.9, 0.7)) * 0.022);
  gl_FragColor = vec4(finish(max(colour, vec3(0.003, 0.006, 0.026))), 1.0);
  #include <colorspace_fragment>
}`;

/** The dark blue velvet cloth below the box. `glow` is the warm light that spills on it. */
export function createTable(world: World): { mesh: Mesh; glow: IUniform<number> } {
  const glow = { value: 0 };
  const mesh = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...world.uniforms, uGlow: glow },
  }));
  mesh.position.y = HEIGHT;
  mesh.renderOrder = 5; // after everything solid, so hidden cloth costs nothing
  return { mesh, glow };
}
