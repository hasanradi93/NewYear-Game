/** Small programs for the graphics chip. All positions are screen pixels from the top left corner. */

const COMMON = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 view;
uniform float ground;
uniform float time;
varying vec2 at;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}`;

export const coverVertex = `
attribute vec2 corner;
uniform vec2 view;
varying vec2 at;
void main() {
  at = vec2(corner.x * .5 + .5, .5 - corner.y * .5) * view;
  gl_Position = vec4(corner, 0., 1.);
}`;

/** Northern lights and milky way. Drawn small and soft, then stretched over the sky. */
export const veilFragment = `${COMMON}
uniform vec3 wheel;
uniform float turn;
uniform float aurora;
uniform float pulse;
uniform vec3 touch;

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float cloud(vec2 p) {
  return noise(p) * .5 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.3) * .15 + noise(p * 8.3) * .08;
}

float fold(float x, float seed) {
  return sin(x * 1.25 + seed + time * .06) * .26 + sin(x * 2.7 - time * .045 + seed * 1.7) * .15 + sin(x * 6.3 + time * .1 + seed * 2.9) * .05;
}

/** One hanging curtain: a long wavy sheet of light, seen from below. The waves are calmer at the sides, so it never folds over itself. */
vec3 curtain(vec3 ray, float far, float seed, float power) {
  float wavy = far / (1. + far * abs(ray.x) * .7);
  float near = far * .54, end = far * 1.46;
  for (int i = 0; i < 5; i++) {
    float middle = (near + end) * .5;
    if (middle > far + wavy * fold(ray.x * middle, seed)) end = middle; else near = middle;
  }
  float before = near - far - wavy * fold(ray.x * near, seed);
  float behind = end - far - wavy * fold(ray.x * end, seed);
  float z = mix(near, end, clamp(before / min(before - behind, -.0001), 0., 1.));
  float x = ray.x * z;
  float slope = (fold(x + .03, seed) - fold(x - .03, seed)) / .06 * wavy;
  float gather = min(3.2, sqrt(1. + slope * slope));
  float streak = noise(vec2(x * 9. + seed * 5., time * .16 + seed));
  float fine = noise(vec2(x * 34. + slope * 2., time * .33 + seed * 3.));
  float height = ray.y * z - .62 - .1 * sin(x * 1.7 + time * .08 + seed);
  float tall = .34 + .62 * streak + .14 * power;
  float body = smoothstep(-.05 - .08 * streak, .1, height) * exp(-max(height, 0.) / tall * 1.7);
  float shine = (.28 + .95 * streak * streak + .3 * fine * streak) * gather;
  float up = clamp(height / tall, 0., 1.6);
  vec3 colour = mix(vec3(.12, .95, .5), vec3(.06, .62, .74), smoothstep(.04, .5, up));
  colour = mix(colour, vec3(.46, .24, .92), smoothstep(.3, .95, up));
  colour = mix(colour, vec3(.86, .26, .68), smoothstep(.85, 1.6, up) * .7);
  colour += vec3(.8, .2, .5) * exp(-abs(height - .01) * 24.) * .3 * power;
  return colour * body * shine * power;
}

/** A river of light on the turning sky: blue at its banks, warm in the middle, with fine dark dust along it. */
vec3 milkyWay(vec2 p) {
  vec2 q = (p - wheel.xy) / wheel.z;
  float angle = atan(q.x, -q.y) - turn;
  float away = (length(q) - 1.06 - .2 * sin(angle + .4) - .14 * sin(angle * 2. + .2)) / .2;
  if (abs(away) > 2.8) return vec3(0.);
  float along = angle * 5. + 9.;
  float warp = cloud(vec2(along * 1.2, away * .9 + 3.)) - .5;
  float across = away + warp * .95;
  float mist = cloud(vec2(along * 2.3 + 2., across * 1.9 + warp)) * .75 + cloud(vec2(along * 6., away * 4.5)) * .25;
  float core = exp(-across * across * 1.9);
  float lane = cloud(vec2(along * 2.4 + warp * 1.5, across * 3.4 + 11.)) + .14 * exp(-across * across * 8.);
  float dust = smoothstep(.48, .76, lane) * exp(-away * away * 1.6);
  vec3 colour = mix(vec3(.2, .34, .95), vec3(.6, .38, .95), smoothstep(.3, .7, mist));
  colour = mix(colour, vec3(1., .74, .7), core * (.25 + .65 * mist));
  float light = exp(-away * away * .95) * (.14 + .75 * mist * mist + .95 * core * mist);
  return colour * light * (1. - dust * .58) * .62 * (1. - .4 * min(1., aurora));
}

void main() {
  float size = max(view.y, view.x * .72);
  float up = (ground - at.y) / size;
  vec3 ray = vec3((at.x - view.x * .5) / size * 1.7 / (1. - .3 * up), up * 1.75 + .1, 1.);
  float glow = 1. + pulse * .25;
  vec3 light = vec3(0.);
  if (ray.y > 0.) {
    light += curtain(ray, 3.1, 1.3, smoothstep(0., .5, aurora) * .85);
    light += curtain(ray, 2.05, 4.1, smoothstep(.12, .7, aurora));
    light += curtain(ray, 1.4, 7.7, smoothstep(.34, .95, aurora) * 1.05);
    light += curtain(ray, .98, 2.6, smoothstep(.62, 1.25, aurora));
  }
  light *= glow;
  float low = exp(-abs(ray.y - .16) * 5.);
  light += vec3(.08, .42, .4) * low * aurora * .35;
  float finger = touch.z * exp(-distance(at, touch.xy) / 90.);
  light += vec3(.25, .3, .5) * finger * .25;
  vec3 sky = milkyWay(at) * smoothstep(ground, ground - view.y * .3, at.y) + (1. - exp(-light * .95)) * .84;
  gl_FragColor = vec4(sky + (hash(at + time) - .5) / 160., 1.);
}`;

/** The deep night behind everything, with the soft light on top. Fine noise hides colour steps. */
export const skyFragment = `${COMMON}
uniform sampler2D veil;
uniform vec2 veilSize;

/** Smooth enlarging with four soft samples. */
vec3 soft(vec2 uv) {
  vec2 p = uv * veilSize - .5;
  vec2 f = fract(p);
  p -= f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6.;
  vec2 w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w3 = f3 / 6.;
  vec2 w2 = 1. - w0 - w1 - w3;
  vec2 s0 = w0 + w1, s1 = w2 + w3;
  vec2 a = (p - .5 + w1 / s0) / veilSize, b = (p + 1.5 + w3 / s1) / veilSize;
  return mix(
    mix(texture2D(veil, vec2(b.x, b.y)).rgb, texture2D(veil, vec2(a.x, b.y)).rgb, s0.x),
    mix(texture2D(veil, vec2(b.x, a.y)).rgb, texture2D(veil, vec2(a.x, a.y)).rgb, s0.x), s0.y);
}

void main() {
  float down = at.y / ground;
  vec3 colour = mix(vec3(.03, .05, .15), vec3(.055, .105, .3), smoothstep(0., .7, down));
  colour = mix(colour, vec3(.15, .235, .55), smoothstep(.5, 1.04, down));
  colour = mix(colour, vec3(.42, .37, .68), smoothstep(.84, 1.1, down) * .5);
  vec3 light = soft(vec2(at.x / view.x, 1. - at.y / view.y));
  colour = colour * (1. - .35 * light.g) + light;
  gl_FragColor = vec4(colour + (hash(at * 1.37) + hash(at * 2.11 + 5.) - 1.) / 255., 1.);
}`;

/** Thousands of stars on a wheel. Each one twinkles on its own and brightens near the finger. */
export const starVertex = `
attribute vec4 star;
attribute vec2 tint;
uniform vec2 view;
uniform vec3 wheel;
uniform vec3 touch;
uniform float ground;
uniform float time;
uniform float turn;
uniform float pixel;
uniform float fade;
varying vec4 colour;
varying float rays;
void main() {
  float s = sin(turn), c = cos(turn);
  vec2 p = wheel.xy + vec2(star.x * c - star.y * s, star.x * s + star.y * c) * wheel.z;
  gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.);
  float twinkle = .74 + .26 * sin(time * (.7 + tint.x * 2.6) + star.w * 40.);
  float near = touch.z * exp(-distance(p, touch.xy) / 70.);
  float low = smoothstep(ground, ground - view.y * .22, p.y);
  gl_PointSize = star.z * pixel * (1. + near * .8);
  vec3 warm = mix(vec3(.72, .82, 1.), vec3(1., .86, .7), smoothstep(.55, 1., tint.x));
  colour = vec4(warm, (twinkle * tint.y + near * .6) * fade * (.25 + .75 * low));
  rays = smoothstep(7., 9., star.z);
}`;

export const starFragment = `
precision mediump float;
varying vec4 colour;
varying float rays;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = dot(p, p);
  float glow = exp(-r * 5.5) * (1. - r);
  float cross = exp(-abs(p.x) * 26. - abs(p.y) * 3.) + exp(-abs(p.y) * 26. - abs(p.x) * 3.);
  float light = max(0., mix(glow, exp(-r * 26.) * 1.2 + glow * .22 + cross * .55 * (1. - r), rays));
  gl_FragColor = vec4(colour.rgb * light * colour.a, 1.);
}`;
