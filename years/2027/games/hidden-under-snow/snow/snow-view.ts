import { wait } from '@shared/utilities/timing';
import type { Layout } from '../world/layout';
import { createGrain } from './grain';
import { fragmentCode, vertexCode } from './snow-shader';
import type { Shadows } from '../scenery/shadows';
import { MAX_HEIGHT, type Snowfield } from './snowfield';

export interface SnowView {
  /** The phone builds the drawing program beside the page. Wait for this before the first `show`. */
  readonly ready: Promise<void>;
  /** Use another field or another screen size. */
  show(field: Snowfield, layout: Layout, shadows: Shadows, scale: number): void;
  /** Redraw the part of the snow that changed. */
  draw(): void;
  /** Shift the whole snow, for a shake and for the ending. */
  move(x: number, y: number): void;
  destroy(): void;
}

/** How far a change is visible around itself: long shadows to the right, thickness above. */
const REACH = { left: 12, right: 54, up: 44, down: 34 };

/** Number of the question "is the program finished?" in KHR_parallel_shader_compile. */
const COMPLETION_STATUS = 0x91b1;

function addShader(gl: WebGLRenderingContext, program: WebGLProgram, type: number, code: string): void {
  const shader = gl.createShader(type);
  if (!shader) return;
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  gl.attachShader(program, shader);
}

/** `onReturn` runs when the browser gives the graphics back after it took them away. */
export function createSnowView(host: HTMLElement, onReturn: () => void): SnowView {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage';
  canvas.style.pointerEvents = 'none';
  canvas.style.right = 'auto';
  canvas.style.bottom = 'auto';
  host.append(canvas);
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('This device cannot draw the snow');

  let grain: ReturnType<typeof createGrain> | null = null;
  let places: Record<string, WebGLUniformLocation | null> = {};
  let textures: WebGLTexture[] = [];
  let field: Snowfield | null = null;
  let layout: Layout | null = null;
  let shadows: Shadows | null = null;
  let scale = 1;
  let at = { x: 0, y: 0 };
  let bytes = new Uint8Array(0);
  let program: WebGLProgram | null = null;

  const texture = (unit: number, wrap: number): void => {
    const made = gl.createTexture();
    if (made) textures.push(made);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };

  /** Hand the program to the graphics card, which needs a moment to build it. */
  const build = (): void => {
    program = gl.createProgram();
    if (!program) return;
    addShader(gl, program, gl.VERTEX_SHADER, vertexCode);
    addShader(gl, program, gl.FRAGMENT_SHADER, fragmentCode);
    gl.linkProgram(program);
  };

  /** Everything else that lives on the graphics card. Runs again when the browser took the card away for a while. */
  const setUp = (): void => {
    if (!program || !grain || gl.isContextLost()) return;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('This device cannot draw the snow');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.enable(gl.SCISSOR_TEST);
    places = {};
    for (const name of ['heights', 'crest', 'grain', 'shades', 'size', 'ratio', 'unit', 'cell']) places[name] = gl.getUniformLocation(program, name);
    textures = [];
    texture(0, gl.CLAMP_TO_EDGE);
    texture(1, gl.CLAMP_TO_EDGE);
    texture(2, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grain.size, grain.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain.data);
    texture(3, gl.CLAMP_TO_EDGE);
    ['heights', 'crest', 'grain', 'shades'].forEach((name, unit) => gl.uniform1i(places[name]!, unit));
  };

  /** Heights travel as two bytes, because eight bits would show steps in the soft slopes. */
  const encode = (value: number, target: Uint8Array, at: number): void => {
    const whole = Math.max(0, Math.min(65535, Math.round(value * 65535)));
    target[at] = whole >> 8;
    target[at + 1] = whole & 255;
  };

  const sendSizes = (): void => {
    if (!field || !layout || !shadows) return;
    const { width, height, top } = layout.field;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.style.top = `${top}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(places['size']!, field.cols * field.cell, field.rows * field.cell);
    gl.uniform1f(places['ratio']!, scale);
    gl.uniform1f(places['unit']!, layout.size);
    gl.uniform1f(places['cell']!, field.cell);
    const line = new Uint8Array(512);
    for (let i = 0; i < 256; i += 1) encode((layout.crest(((i + 0.5) / 256) * width) - top) / (field.rows * field.cell), line, i * 2);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, 256, 1, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, line);
    gl.activeTexture(gl.TEXTURE3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, shadows.cols, shadows.rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, shadows.light);
    gl.activeTexture(gl.TEXTURE0);
    bytes = new Uint8Array(field.cols * field.rows * 2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, field.cols, field.rows, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, bytes);
    field.touchAll();
  };

  const onLost = (event: Event): void => event.preventDefault();
  const onRestored = (): void => {
    build();
    setUp();
    sendSizes();
    onReturn();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const prepare = async (): Promise<void> => {
    const quiet = gl.getExtension('KHR_parallel_shader_compile');
    build();
    await wait(0);
    grain = createGrain();
    // Asking for a result too early would stop the whole page until the program is built.
    for (let i = 0; quiet && program && i < 200 && !gl.getProgramParameter(program, COMPLETION_STATUS); i += 1) await wait(20);
    setUp();
  };

  const ready = prepare();
  // The game waits for this a little later and hears about a problem there.
  ready.catch(() => undefined);

  return {
    ready,
    show(nextField, nextLayout, nextShadows, nextScale) {
      field = nextField;
      layout = nextLayout;
      shadows = nextShadows;
      scale = nextScale;
      sendSizes();
    },
    draw() {
      if (!field || !layout || gl.isContextLost()) return;
      const { changed, cols, rows, cell, heights } = field;
      if (changed.right <= changed.left) return;
      for (let row = changed.top; row < changed.bottom; row += 1) {
        for (let i = row * cols + changed.left; i < row * cols + changed.right; i += 1) encode(heights[i]! / MAX_HEIGHT, bytes, i * 2);
      }
      const lines = changed.bottom - changed.top;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, changed.top, cols, lines, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, bytes.subarray(changed.top * cols * 2, changed.bottom * cols * 2));
      const reach = scale * layout.size;
      const left = Math.floor(changed.left * cell * scale - REACH.left * reach);
      const right = Math.ceil(changed.right * cell * scale + REACH.right * reach);
      const top = Math.floor(changed.top * cell * scale - REACH.up * reach);
      const bottom = Math.ceil(changed.bottom * cell * scale + REACH.down * reach);
      gl.scissor(left, canvas.height - bottom, right - left, bottom - top);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      changed.left = cols;
      changed.top = rows;
      changed.right = 0;
      changed.bottom = 0;
    },
    move(x, y) {
      if (x === at.x && y === at.y) return;
      at = { x, y };
      canvas.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      for (const item of textures) gl.deleteTexture(item);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
