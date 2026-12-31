import { wait } from '../utilities/timing';

/** Small helper for games that write their own shaders and need nothing else from a 3D library. */
export interface ShaderProgram {
  readonly handle: WebGLProgram;
  use(): void;
  /** Set a number, a pair or a triple by its name in the shader. */
  set(name: string, ...values: number[]): void;
  /** The address of a uniform. Asked once, then remembered. */
  at(name: string): WebGLUniformLocation | null;
}

/** Give up after this time and let the browser finish the work at once, in ms. */
const PATIENCE = 8000;

/** Start to build a program. Attributes get the places 0, 1, 2 … in the order given. Wait for `whenBuilt` before using it. */
export function createShaderProgram(gl: WebGLRenderingContext, vertex: string, fragment: string, attributes: readonly string[]): ShaderProgram {
  const handle = gl.createProgram();
  attributes.forEach((name, index) => gl.bindAttribLocation(handle, index, name));
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error('This device cannot run shaders');
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
  }
  gl.linkProgram(handle);

  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string): WebGLUniformLocation | null => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(handle, name));
    return places.get(name) ?? null;
  };
  return {
    handle,
    use: () => gl.useProgram(handle),
    at,
    set(name, ...values) {
      const [x = 0, y = 0, z = 0] = values;
      if (values.length === 1) gl.uniform1f(at(name), x);
      else if (values.length === 2) gl.uniform2f(at(name), x, y);
      else gl.uniform3f(at(name), x, y, z);
    },
  };
}

/**
 * Building takes up to two seconds on some computers. Most browsers do it beside the page when nobody asks for the
 * result too early, so the page keeps moving. Throws when a program does not work or the graphics chip gave up.
 */
export async function whenBuilt(gl: WebGLRenderingContext, programs: readonly ShaderProgram[]): Promise<void> {
  const beside = gl.getExtension('KHR_parallel_shader_compile');
  const end = performance.now() + PATIENCE;
  for (const { handle } of programs) {
    while (beside && !gl.isContextLost() && performance.now() < end && !gl.getProgramParameter(handle, beside.COMPLETION_STATUS_KHR)) await wait(16);
    if (gl.getProgramParameter(handle, gl.LINK_STATUS)) continue;
    const notes = (gl.getAttachedShaders(handle) ?? []).map((shader) => gl.getShaderInfoLog(shader));
    throw new Error(`Shader: ${[...notes, gl.getProgramInfoLog(handle)].filter(Boolean).join(' ') || 'no graphics'}`);
  }
}
