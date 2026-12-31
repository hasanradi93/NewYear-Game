import { BufferAttribute, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from 'three';
import { BEND, LIGHT, type World } from './world';

/** Shapes painted on the ground. */
export const MARK = { shadow: 0, arrow: 1, ring: 2, ice: 3, beam: 4 } as const;
export type MarkName = keyof typeof MARK;

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // x, height, distance, turn
attribute vec4 aSize; // width, length, slope to the side, slope forward
attribute vec4 aInk;  // red, green, blue, strength
attribute float aMark;
varying vec2 vUv;
varying vec4 vInk;
varying vec2 vMark; // shape, distance to the eye
${BEND}
void main() {
  vec2 q = position.xy * aSize.xy;
  float c = cos(aSpot.w), s = sin(aSpot.w);
  vec2 flat2 = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vec3 place = vec3(aSpot.x + flat2.x, aSpot.y + 0.035 + flat2.x * aSize.z + flat2.y * aSize.w, -(aSpot.z + flat2.y));
  vec4 seen = viewMatrix * vec4(bend(place), 1.0);
  vUv = position.xy * 2.0;
  vInk = aInk;
  vMark = vec2(aMark, length(seen.xyz));
  gl_Position = projectionMatrix * seen;
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying vec4 vInk;
varying vec2 vMark;
${LIGHT}
void main() {
  float shape = 0.0, cover = 1.0;
  float away = length(vUv);
  if (vMark.x < 0.5) { shape = (1.0 - smoothstep(0.15, 1.0, away)); shape *= shape; }
  else if (vMark.x < 1.5) { // an arrow that points forward
    float v = vUv.y * 0.9 + abs(vUv.x) * 0.75;
    shape = smoothstep(-0.12, 0.02, v) * (1.0 - smoothstep(0.40, 0.52, v)) * (1.0 - smoothstep(0.84, 1.0, abs(vUv.x)));
    shape += 0.22 * (1.0 - smoothstep(0.0, 0.9, away));
    cover = 0.95;
  } else if (vMark.x < 2.5) { shape = smoothstep(0.62, 0.82, away) * (1.0 - smoothstep(0.86, 1.0, away)); cover = 0.0; }
  else if (vMark.x < 3.5) { // a frozen puddle
    float rim = 0.86 + 0.09 * sin(atan(vUv.y, vUv.x) * 3.0 + 1.0) + 0.04 * sin(atan(vUv.y, vUv.x) * 7.0);
    shape = (1.0 - smoothstep(rim - 0.05, rim, away));
    float gleam = (1.0 - smoothstep(0.0, 0.10, abs(vUv.x + vUv.y * 0.6 - 0.25))) + (1.0 - smoothstep(0.0, 0.05, abs(vUv.x + vUv.y * 0.6 + 0.15)));
    vec3 ice = mix(vInk.rgb, vec3(0.93, 0.98, 1.0), gleam * 0.7 + smoothstep(rim - 0.16, rim - 0.04, away) * 0.55);
    gl_FragColor = vec4(ice * shape * vInk.a, shape * vInk.a);
    return;
  } else { // light that falls out of an open door
    float spread = mix(0.34, 1.0, vUv.y * 0.5 + 0.5);
    shape = (1.0 - smoothstep(0.55, 1.0, abs(vUv.x) / spread)) * (1.0 - smoothstep(-0.6, 1.0, vUv.y));
    cover = 0.0;
  }
  float veil = 1.0 - clamp((vMark.y - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  shape *= vInk.a * veil;
  gl_FragColor = vec4(vInk.rgb * shape, shape * cover);
}`;

/** Soft shadows, arrows of light and puddles that lie on the snow. Add them again every frame. */
export interface Decals {
  readonly mesh: Mesh;
  begin(): void;
  add(mark: MarkName, x: number, y: number, d: number, wide: number, long: number, turn: number, red: number, green: number, blue: number, strength: number, slopeX?: number, slopeD?: number): void;
  /** The usual soft blue shadow below something. */
  shadow(x: number, y: number, d: number, radius: number, strength: number, slopeX?: number, slopeD?: number): void;
  end(): void;
}

export function createDecals(world: World, limit: number): Decals {
  const make = (width: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(limit * width), width).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  const [spots, sizes, inks, marks] = [make(4), make(4), make(4), make(1)] as const;
  const geometry = new InstancedBufferGeometry();
  const grid: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= 4; row += 1) {
    for (let column = 0; column <= 1; column += 1) grid.push(column - 0.5, row / 4 - 0.5, 0);
    if (row > 0) index.push(row * 2 - 2, row * 2 - 1, row * 2 + 1, row * 2 - 2, row * 2 + 1, row * 2);
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(grid), 3));
  geometry.setIndex(index);
  geometry.setAttribute('aSpot', spots);
  geometry.setAttribute('aSize', sizes);
  geometry.setAttribute('aInk', inks);
  geometry.setAttribute('aMark', marks);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: world.uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  const lists = [spots, sizes, inks, marks];
  let count = 0;

  const decals: Decals = {
    mesh,
    begin() {
      count = 0;
    },
    add(mark, x, y, d, wide, long, turn, red, green, blue, strength, slopeX = 0, slopeD = 0) {
      if (count >= limit || strength <= 0.004) return;
      spots.setXYZW(count, x, y, d, turn);
      sizes.setXYZW(count, wide, long, slopeX, slopeD);
      inks.setXYZW(count, red, green, blue, strength);
      marks.setX(count, MARK[mark]);
      count += 1;
    },
    shadow(x, y, d, radius, strength, slopeX, slopeD) {
      // The evening light comes from the left, so shadows lean to the right.
      decals.add('shadow', x + radius * 0.16, y, d + radius * 0.1, radius * 2.3, radius * 2, 0, 0.2, 0.24, 0.52, strength, slopeX, slopeD);
    },
    end() {
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const attribute of lists) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    },
  };
  return decals;
}
