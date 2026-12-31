import { createShaderProgram } from '@shared/game-engine/webgl';

/**
 * Moves a still picture the way a camera would: near things move more than far things.
 * It needs the picture and its depth map, both made by tools/modeling/scenes/clip_finale.py.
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
uniform vec2 slide, cover;

void main() {
  vec2 screen = place - 0.5;
  vec2 from = screen * cover + 0.5;
  // Look for the point of the picture that ends up here after everything has moved by its own amount.
  for (int i = 0; i < 18; i++) {
    float near = texture2D(closeness, from).r;
    vec2 wanted = (screen - slide * near) * cover / (1.0 + push * (0.2 + near)) + 0.5;
    from = mix(from, wanted, 0.7);
  }
  float near = texture2D(closeness, from).r;
  vec3 colour = texture2D(picture, from).rgb;
  colour += colour * light * near * vec3(0.55, 0.4, 0.2);
  vec4 fire = texture2D(sky, place) * (1.0 - smoothstep(0.004, 0.03, near));
  colour = colour * (1.0 - 0.8 * fire.a) + fire.rgb;
  gl_FragColor = vec4(colour, 1.0);
}`;

export function createBackdrop(picture: HTMLImageElement, closeness: HTMLImageElement, width: number, height: number): Backdrop {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('This browser cannot draw the clip');
  const shader = createShaderProgram(gl, VERTEX, FRAGMENT, ['corner']);
  shader.use();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, width, height);

  const texture = (unit: number, name: string, source: TexImageSource): void => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(shader.at(name), unit);
  };
  texture(0, 'picture', picture);
  texture(1, 'closeness', closeness);
  texture(2, 'sky', canvas.ownerDocument.createElement('canvas'));
  // The picture is painted a little larger than the clip, so there is room to move.
  shader.set('cover', width / picture.naturalWidth, height / picture.naturalHeight);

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
