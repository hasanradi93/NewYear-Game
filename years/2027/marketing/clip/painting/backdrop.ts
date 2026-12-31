import { createShaderProgram, whenBuilt } from '@shared/game-engine/webgl';

/**
 * Moves a still picture the way a camera would: near things move more than far things.
 * It needs the picture and its depth map, both made by years/2027/modeling/scenes/clip/finale.py.
 */
export interface View {
  /** 0 = as painted. Larger comes closer. */
  push: number;
  /** Steps to the side and up, as a part of the picture. */
  x: number;
  y: number;
  /** How brightly fireworks light up the snow, 0 to 1. */
  light: number;
}

export interface Backdrop {
  readonly canvas: HTMLCanvasElement;
  /** `sky` is shown only where the picture shows open sky, so fireworks burst behind the mountains. */
  draw(view: View, sky: HTMLCanvasElement): void;
}

const VERTEX = `
attribute vec2 corner;
varying vec2 place;
void main() {
  place = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 place;
uniform sampler2D picture, closeness, sky;
uniform float push, light;
uniform vec2 slide, cover, pixel;

/** The point of the painted picture that ends up at \`screen\`, if it is as near as \`near\` says. */
vec2 spot(vec2 screen, float near) {
  return (screen - slide * near) * cover / (1.0 + push * (0.2 + near)) + 0.5;
}

/** Walks from the nearest layer to the farthest one, until it meets something that is painted there. */
vec2 find(vec2 screen) {
  vec2 before = spot(screen, 1.0);
  for (int i = 1; i <= LAYERS; i++) {
    float layer = 1.0 - float(i) / float(LAYERS);
    vec2 here = spot(screen, layer);
    float near = texture2D(closeness, here).r;
    if (near >= layer) {
      if (near < layer + EDGE) return spot(screen, near);
      // The walk ran into the side of something nearer. The painting does not know what is behind it: show what is a few points beside it.
      vec2 away = before - here;
      return before + away / max(length(away / pixel), 0.001) * 5.0;
    }
    before = here;
  }
  return before;
}

vec3 look(vec2 at) {
  vec2 from = find(at - 0.5);
  float near = texture2D(closeness, from).r;
  vec3 colour = texture2D(picture, from).rgb;
  colour += colour * light * near * vec3(0.55, 0.4, 0.2);
  vec4 fire = texture2D(sky, at) * (1.0 - smoothstep(0.02, 0.05, near));
  return colour * (1.0 - 0.8 * fire.a) + fire.rgb;
}

void main() {
  // Nine looks per point make smooth outlines.
  vec3 colour = vec3(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) colour += look(place + vec2(float(x), float(y)) / 3.0 * pixel);
  gl_FragColor = vec4(colour / 9.0, 1.0);
}`.replaceAll('LAYERS', '120').replaceAll('EDGE', '0.03');

export async function createBackdrop(picture: HTMLImageElement, closeness: HTMLImageElement, width: number, height: number): Promise<Backdrop> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('This browser cannot draw the clip');
  const shader = createShaderProgram(gl, VERTEX, FRAGMENT, ['corner']);
  await whenBuilt(gl, [shader]);
  shader.use();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, width, height);

  const texture = (unit: number, name: string, source: TexImageSource, filter: number = gl.LINEAR): void => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter]] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(shader.at(name), unit);
  };
  texture(0, 'picture', picture);
  // No in-between values at the outlines: they would be places where nothing is.
  texture(1, 'closeness', closeness, gl.NEAREST);
  texture(2, 'sky', canvas.ownerDocument.createElement('canvas'));
  // The picture is painted a little larger than the clip, so there is room to move.
  shader.set('cover', width / picture.naturalWidth, height / picture.naturalHeight);
  shader.set('pixel', 1 / width, 1 / height);

  return {
    canvas,
    draw(view, sky) {
      gl.activeTexture(gl.TEXTURE2);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sky);
      shader.set('push', view.push);
      shader.set('light', view.light);
      shader.set('slide', view.x, view.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
