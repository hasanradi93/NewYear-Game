import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, type IUniform } from 'three';
import type { World } from '../rendering/world';

const VERTEX = /* glsl */ `
attribute vec3 aSeed; // size, phase, speed
uniform float uTime, uAt, uDensity;
varying float vFade;
const vec3 BOX = vec3(34.0, 17.0, 44.0);
void main() {
  // The flakes live in a box that travels with the car. Whoever leaves it comes back on the other side.
  vec3 p = position * BOX;
  p.y -= uTime * (0.9 + aSeed.z * 1.1);
  p.x += sin(uTime * 0.6 + aSeed.y) * 0.8 + uTime * 0.35;
  p.z += uAt;
  p = mod(p, BOX);
  p -= vec3(BOX.x * 0.5, 0.6, BOX.z - 15.0);
  vec4 seen = viewMatrix * vec4(p + vec3(cameraPosition.x, 0.0, -uAt), 1.0);
  gl_Position = projectionMatrix * seen;
  float far = -seen.z;
  gl_PointSize = clamp(aSeed.x * uDensity / far, 1.0, 34.0);
  vFade = smoothstep(0.8, 3.0, far) * (1.0 - smoothstep(20.0, 38.0, far));
}`;

const FRAGMENT = /* glsl */ `
varying float vFade;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float flake = (1.0 - smoothstep(0.25, 1.0, away)) * vFade * 0.85;
  gl_FragColor = vec4(vec3(0.96, 0.98, 1.0) * flake, flake);
}`;

/** Falling snow around the car, moved by the graphics card alone. */
export function createSnow(world: World, count: number): { points: Points; density: IUniform<number> } {
  const places = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    places.set([Math.random(), Math.random(), Math.random()], i * 3);
    seeds.set([0.09 + Math.random() ** 3 * 0.15, Math.random() * 6.28, Math.random()], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(places, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 3));
  const density = { value: 1 };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: world.uniforms.uTime, uAt: world.uniforms.uAt, uDensity: density },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 12;
  return { points, density };
}
