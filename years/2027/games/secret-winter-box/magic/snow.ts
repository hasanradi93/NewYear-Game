import { Points, BufferAttribute, BufferGeometry, ShaderMaterial, type IUniform, type Vector2 } from 'three';
import type { World } from '../drawing/world';

const VERTEX = /* glsl */ `
attribute vec4 aFlake; // place 0 to 1, size
uniform float uTime, uPixels, uAmount;
uniform vec2 uInside;
uniform vec4 uLamp;
varying float vShow;
void main() {
  float speed = 0.05 + aFlake.w * 0.055;
  float fall = fract(aFlake.y - uTime * speed);
  vec3 p = vec3(aFlake.x * 2.0 - 1.0, fall * 2.7 + 0.05, aFlake.z * 2.0 - 1.0);
  p.x += sin(uTime * 0.7 + aFlake.z * 40.0) * 0.045;
  p.z += cos(uTime * 0.6 + aFlake.x * 40.0) * 0.045;
  p.xz = clamp(p.xz, -1.0, 1.0) * uInside;
  vec4 seen = viewMatrix * vec4(p, 1.0);
  // Flakes are born and melt softly, and they glow a little near the lantern of the fox.
  vShow = uAmount * smoothstep(0.0, 0.05, fall) * smoothstep(1.0, 0.72, fall) * (0.55 + aFlake.w * 0.45);
  vShow *= 1.0 + 0.5 / (1.0 + 6.0 * dot(uLamp.xyz - p, uLamp.xyz - p));
  gl_PointSize = uPixels * (0.026 + aFlake.w * 0.034) / -seen.z;
  gl_Position = projectionMatrix * seen;
}`;

const FRAGMENT = /* glsl */ `
varying float vShow;
void main() {
  float far = length(gl_PointCoord - 0.5) * 2.0;
  float ink = smoothstep(1.0, 0.25, far) * vShow;
  gl_FragColor = vec4(vec3(0.90, 0.94, 1.0) * ink, ink * 0.75);
}`;

/** Snow that falls only inside the box. */
export function createSnow(world: World, inside: Vector2, count: number): { points: Points; pixels: IUniform<number>; amount: IUniform<number> } {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aFlake', new BufferAttribute(Float32Array.from({ length: count * 4 }, () => Math.random()), 4));
  const pixels = { value: 1000 };
  const amount = { value: 0 };
  const points = new Points(geometry, new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, premultipliedAlpha: true,
    uniforms: { uTime: world.uniforms.uTime, uLamp: world.uniforms.uLamp, uInside: { value: inside }, uPixels: pixels, uAmount: amount },
  }));
  points.frustumCulled = false;
  points.renderOrder = 9;
  return { points, pixels, amount };
}
