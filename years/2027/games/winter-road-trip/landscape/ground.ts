import { BufferAttribute, BufferGeometry, DataTexture, FloatType, Mesh, RGBAFormat, RedFormat, ShaderMaterial, type Texture } from 'three';
import { lerp } from '@shared/utilities/math';
import type { Land } from './land';
import { STOPS } from './route';
import type { Breathe } from '../rendering/warm-up';
import { BEND, LIGHT, type World } from '../rendering/world';

/** Points across the road: dense at the edges, wide apart in the hills. */
const HALF = [0, 1.2, 2.3, 3.0, 3.35, 3.7, 4.1, 4.6, 5.3, 6.3, 7.6, 9.2, 11.2, 13.6, 16.6, 20.5, 25.5, 32, 40, 52, 70];
const COLUMNS = [...HALF.slice(1).reverse().map((x) => -x), ...HALF];
const STEP = 2;
const FIRST = -100;
const ROWS = Math.ceil((STOPS.home + 190 - FIRST) / STEP);
/** Rows drawn behind and ahead of the car. */
const BEHIND = 34;
const AHEAD = 66;
/** The tyre marks remember this many metres, with this many points per metre. */
const TRACK = 64;
const CELLS = 4;
/** A point without marks, because the car was in the air. */
const CLEAN = 999;

const VERTEX = /* glsl */ `
attribute vec2 aCell; // column, row
attribute float aSide;
uniform sampler2D uLand;
uniform float uRow;
varying vec3 vPlace, vNormal;
varying vec2 vRoad; // half width of the road, distance to the eye
${BEND}
void main() {
  float row = uRow + aCell.y;
  vec4 land = texelFetch(uLand, ivec2(int(aCell.x), int(row)), 0);
  vec3 place = vec3(aSide, land.x, -(row * ${STEP.toFixed(1)} + ${FIRST.toFixed(1)}));
  vPlace = place;
  vNormal = land.yzw;
  vec4 seen = viewMatrix * vec4(bend(place), 1.0);
  vRoad = vec2(roadAt(-place.z).z, length(seen.xyz));
  gl_Position = projectionMatrix * seen;
}`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uTrack;
uniform float uTime;
varying vec3 vPlace, vNormal;
varying vec2 vRoad;
${LIGHT}
float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
}
// A soft line: 1 on the line and 0 further away than about twice its width.
float softLine(float away, float width) {
  float t = away / width;
  return exp(-t * t);
}
// Where the car was at this distance: x, and 1 if its wheels touched the snow. Blended, so turns stay round.
vec2 trackAt(float d) {
  float cell = d * ${CELLS.toFixed(1)};
  ivec2 at = ivec2(mod(floor(cell) + vec2(0.0, 1.0), ${(TRACK * CELLS).toFixed(1)}));
  float a = texelFetch(uTrack, ivec2(at.x, 0), 0).r, b = texelFetch(uTrack, ivec2(at.y, 0), 0).r;
  return vec2(mix(a, b, fract(cell)), step(max(a, b), 90.0));
}
void main() {
  vec2 spot = vec2(vPlace.x, -vPlace.z);
  float grain = soft(spot * vec2(1.3, 0.9));
  float edge = vRoad.x + (grain - 0.5) * 0.34;
  float road = 1.0 - smoothstep(edge - 0.34, edge + 0.16, abs(spot.x));
  // Marks of everybody who drove home before us.
  float lane = abs(abs(spot.x + sin(spot.y * 0.05) * 0.22) - 1.45);
  float worn = softLine(lane - 0.62, 0.24) * (0.55 + 0.45 * soft(spot * vec2(2.0, 0.35)));
  float behind = uCar.z - spot.y;
  vec2 mark = trackAt(spot.y);
  float fresh = mark.y * softLine(abs(spot.x - mark.x) - 0.86, 0.15) * smoothstep(0.6, 1.1, behind) * (1.0 - smoothstep(20.0, 46.0, behind));
  vec3 albedo = mix(vec3(0.86, 0.91, 1.0), vec3(0.53, 0.635, 0.86), road * 0.9);
  albedo *= 1.0 - road * worn * 0.15 - (0.35 + 0.65 * road) * fresh * 0.3;
  albedo *= 0.95 + 0.1 * grain;
  vec3 n = normalize(vNormal);
  vec3 light = eveningLight(n, lampLight(vPlace)) + vec3(1.0, 0.80, 0.52) * headlights(vPlace) * 1.15;
  vec3 colour = albedo * light;
  #ifdef GLITTER
  if (vRoad.y < 34.0) {
    vec2 cell = floor(spot * 9.0);
    float spark = hash(cell);
    float blink = max(0.0, sin(uTime * (1.4 + spark * 3.0) + spark * 400.0));
    colour += vec3(0.75, 0.85, 1.0) * step(0.985, spark) * blink * blink * 0.55 * (1.0 - vRoad.y / 34.0) * (1.0 - road * 0.6);
  }
  #endif
  gl_FragColor = vec4(haze(colour, vRoad.y), 1.0);
  #include <colorspace_fragment>
}`;

export interface Ground {
  readonly mesh: Mesh;
  /** Keep the carpet of snow under the car and draw its tyre marks. */
  update(d: number, x: number, touching: boolean): void;
  readonly textures: readonly Texture[];
}

/** Snow for the whole road. The heights are calculated once; the card only draws the rows near the car. */
export async function createGround(world: World, land: Land, glitter: boolean, breathe: Breathe): Promise<Ground> {
  const heights = new DataTexture(await measure(land, breathe), COLUMNS.length, ROWS, RGBAFormat, FloatType);
  heights.needsUpdate = true;
  const marks = new Float32Array(TRACK * CELLS).fill(CLEAN);
  const track = new DataTexture(marks, TRACK * CELLS, 1, RedFormat, FloatType);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    defines: glitter ? { GLITTER: '' } : {},
    uniforms: { ...world.uniforms, uLand: { value: heights }, uTrack: { value: track }, uRow: { value: 0 } },
  });
  const mesh = new Mesh(carpet(), material);
  mesh.frustumCulled = false;
  let drawn = Number.NaN;
  let lastX = 0;

  return {
    mesh,
    textures: [heights, track],
    update(d, x, touching) {
      material.uniforms.uRow!.value = Math.max(0, Math.floor((d - FIRST) / STEP) - BEHIND);
      const cell = Math.floor(d * CELLS);
      if (cell === drawn) return;
      const from = Number.isNaN(drawn) ? cell - 1 : drawn;
      // A slow phone passes several points in one frame, so the way between them is filled in.
      for (let i = from + 1; i <= cell; i += 1) marks[i % marks.length] = touching ? lerp(lastX, x, (i - from) / (cell - from)) : CLEAN;
      // Clean snow in front: these points still remember the last lap of the carpet.
      for (let i = cell + 1; i < cell + 12; i += 1) marks[i % marks.length] = CLEAN;
      track.needsUpdate = true;
      drawn = cell;
      lastX = x;
    },
  };
}

/** Height and direction of the surface for every point of the carpet. */
async function measure(land: Land, breathe: Breathe): Promise<Float32Array<ArrayBuffer>> {
  const data = new Float32Array(COLUMNS.length * ROWS * 4);
  for (let row = 0; row < ROWS; row += 1) {
    await breathe();
    const d = FIRST + row * STEP;
    COLUMNS.forEach((x, column) => {
      const reach = 0.35 + Math.abs(x) * 0.03;
      const height = land.height(x, d);
      const across = (land.height(x + reach, d) - land.height(x - reach, d)) / (2 * reach);
      const along = (land.height(x, d + 1) - land.height(x, d - 1)) / 2;
      const size = Math.hypot(across, 1, along);
      data.set([height, -across / size, 1 / size, along / size], (row * COLUMNS.length + column) * 4);
    });
  }
  return data;
}

function carpet(): BufferGeometry {
  const rows = BEHIND + AHEAD;
  const cells: number[] = [];
  const sides: number[] = [];
  const index: number[] = [];
  const wide = COLUMNS.length;
  for (let row = 0; row < rows; row += 1) {
    COLUMNS.forEach((x, column) => {
      cells.push(column, row);
      sides.push(x);
      if (row === 0 || column === 0) return;
      const here = row * wide + column;
      index.push(here - wide - 1, here - wide, here, here - wide - 1, here, here - 1);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('aCell', new BufferAttribute(new Float32Array(cells), 2));
  geometry.setAttribute('aSide', new BufferAttribute(new Float32Array(sides), 1));
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(sides.length * 3), 3));
  geometry.setIndex(index);
  return geometry;
}
