import { wait } from '@shared/utilities/timing';

/** One small WebGL program. Every number of the sky goes in through `set`. */
export interface Program {
  readonly handle: WebGLProgram;
  use(): void;
  set(name: string, ...values: number[]): void;
}

/** Give up after this time and let the browser finish the work at once. */
const PATIENCE = 8000;

/** Start to build a program. The first attribute always gets place 0 and the second place 1. */
export function createProgram(gl: WebGLRenderingContext, vertex: string, fragment: string, attributes: readonly string[]): Program {
  const program = gl.createProgram();
  attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    handle: program,
    use: () => gl.useProgram(program),
    set(name, ...values) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      const place = places.get(name) ?? null;
      if (values.length === 1) gl.uniform1f(place, values[0]!);
      else if (values.length === 2) gl.uniform2f(place, values[0]!, values[1]!);
      else gl.uniform3f(place, values[0]!, values[1]!, values[2]!);
    },
  };
}

/**
 * Building takes up to two seconds on some computers. Most browsers do it beside the page when nobody
 * asks for the result too early, so the ticket keeps moving. Throws when a program does not work.
 */
export async function whenBuilt(gl: WebGLRenderingContext, programs: readonly Program[]): Promise<void> {
  const beside = gl.getExtension('KHR_parallel_shader_compile');
  const end = performance.now() + PATIENCE;
  for (const { handle } of programs) {
    while (beside && !gl.isContextLost() && performance.now() < end && !gl.getProgramParameter(handle, beside.COMPLETION_STATUS_KHR)) await wait(16);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new Error(`Sky: ${gl.getProgramInfoLog(handle) ?? 'no graphics'}`);
  }
}
