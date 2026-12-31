/** Draws one triangle that covers the whole canvas. */
export const vertexCode = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

/**
 * Turns the height map into thick snow. For every pixel it
 *  1. looks along the slanted view ray until it meets the snow, so walls and ridges have real thickness,
 *  2. looks towards the sun for snow that throws a shadow,
 *  3. finds the slope and lights it with the low, warm morning sun,
 *  4. leaves bare ground transparent, tinted by the blue shadow of the snow beside it.
 * Pixels on a sharp edge are looked at four times, so edges stay smooth.
 */
export const fragmentCode = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
uniform highp sampler2D heights;
uniform highp sampler2D crest;
#else
precision mediump float;
uniform sampler2D heights;
uniform sampler2D crest;
#endif
uniform sampler2D grain;
uniform sampler2D shades;
uniform vec2 size;
uniform float ratio;
uniform float unit;
uniform float cell;

const float TOP = 1.7;
const float STEP = 0.121;
const float THICK = 17.0;
const float LEAN = 0.62;
const vec2 TO_SUN = vec2(-0.90, -0.43);
const float RISE = 0.50;

float unpack(vec4 t) { return (t.r * 65280.0 + t.a * 255.0) / 65535.0; }
float snow(vec2 p) { return unpack(texture2D(heights, p / size)) * 2.0; }

vec3 paint(float light, float hollow) {
  vec3 colour = mix(vec3(0.58, 0.69, 0.965), vec3(0.835, 0.845, 0.982), smoothstep(0.0, 0.36, light));
  colour = mix(colour, vec3(0.985, 0.957, 0.945), smoothstep(0.26, 0.66, light));
  colour = mix(colour, vec3(1.0, 0.985, 0.945), smoothstep(0.66, 1.05, light));
  return mix(colour, vec3(0.38, 0.52, 0.89), hollow * (1.0 - min(light, 1.0) * 0.8));
}

vec4 look(vec2 p, out float edge) {
  vec4 fine = texture2D(grain, p / (256.0 * unit));
  float lift = THICK * LEAN * unit;
  float level = TOP;
  float gap = -1.0;
  float before = -1.0;
  edge = 0.0;
  for (int i = 0; i < 15; i++) {
    before = gap;
    gap = snow(p + vec2(0.0, level * lift)) - level;
    if (gap >= 0.0) break;
    if (gap > -0.16 && gap < before) edge = 1.0;
    level -= STEP;
  }
  if (gap >= 0.0) {
    if (gap - before < STEP * 0.7) edge = 1.0;
    float high = level + STEP;
    for (int i = 0; i < 3; i++) {
      float middle = (high + level) * 0.5;
      if (snow(p + vec2(0.0, middle * lift)) >= middle) level = middle; else high = middle;
    }
    level = (high + level) * 0.5;
  } else level = 0.0;
  vec2 at = p + vec2(0.0, level * lift);

  float shade = 0.0;
  for (float i = 1.0; i < 11.0; i += 1.0) {
    float far = (i - 0.45 + fine.a * 0.25) * 4.6 * unit;
    float over = (snow(at + TO_SUN * far) - level) * THICK * unit - far * RISE;
    shade = max(shade, over / (0.9 * unit + far * 0.24));
  }
  float sun = 1.0 - smoothstep(0.0, 1.0, shade);
  // Long shadows of the trees and of the snowman. The sky still gives some light there.
  float open = texture2D(shades, at / size).r;
  float day = sun * mix(0.24, 1.0, open);

  float e = cell * 1.3;
  float w = 8.0 * unit;
  vec2 near = vec2(snow(at + vec2(e, 0.0)) - snow(at - vec2(e, 0.0)), snow(at + vec2(0.0, e)) - snow(at - vec2(0.0, e))) / (2.0 * e);
  float l = snow(at - vec2(w, 0.0));
  float r = snow(at + vec2(w, 0.0));
  float t = snow(at - vec2(0.0, w));
  float b = snow(at + vec2(0.0, w));
  vec2 slope = mix(near, vec2(r - l, b - t) / (2.0 * w), 0.4) * THICK * unit;
  float hollow = clamp(((l + r + t + b) * 0.25 - level) * 1.1, 0.0, 1.0);

  slope += (fine.rg - 0.5) * 0.035;
  vec3 normal = normalize(vec3(-slope * 1.3, 1.0));
  float light = clamp(dot(normal, vec3(TO_SUN, RISE)) * 1.30, 0.0, 1.4) * day;

  vec3 colour = paint(light, hollow * 0.62);
  // Walls are deep blue at their foot, and the sun shines through their thin upper edge.
  float wall = clamp((max(max(l, r), max(t, b)) - level) * 1.5 - 0.12, 0.0, 1.0) * (1.0 - min(light * 1.4, 1.0));
  colour = mix(colour, vec3(0.36, 0.50, 0.90), wall * (1.0 - smoothstep(0.05, 0.85, level)) * 0.62);
  colour = mix(colour, vec3(0.80, 0.84, 0.995), wall * smoothstep(0.55, 1.05, level) * 0.55);
  colour += smoothstep(0.45, 0.95, fine.b) * (0.05 + 0.5 * light * light);

  float line = unpack(texture2D(crest, vec2(p.x / size.x, 0.5))) * size.y;
  float field = clamp((p.y - line) * ratio + 0.5, 0.0, 1.0);
  float solid = smoothstep(0.03, 0.15, level + (fine.a - 0.5) * 0.14);
  float dim = clamp((1.0 - sun) * 0.30 + hollow * 0.34, 0.0, 0.58);
  vec4 ground = vec4(vec3(0.10, 0.19, 0.52) * dim, dim) * field;
  return mix(ground, vec4(min(colour, 1.0), 1.0), solid);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  float edge;
  float ignore;
  vec4 colour = look(p, edge);
  if (edge > 0.5) {
    float s = 0.3 / ratio;
    colour = colour * 0.25 + (look(p + vec2(s, -s), ignore) + look(p + vec2(-s, -s * 0.4), ignore) + look(p + vec2(s * 0.3, s), ignore)) * 0.25;
  }
  gl_FragColor = colour;
}
`;
