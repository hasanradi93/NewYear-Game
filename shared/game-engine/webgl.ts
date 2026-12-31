/** Small helper for games that write their own shaders and need nothing else from a 3D library. */
export interface ShaderProgram {
  use(): void;
  /** Set a number, a pair or a triple by its name in the shader. */
  set(name: string, ...values: number[]): void;
  /** The address of a uniform. Asked once, then remembered. */
  at(name: string): WebGLUniformLocation | null;
}

function compile(gl: WebGLRenderingContext, kind: number, code: string): WebGLShader {
  const shader = gl.createShader(kind);
  if (!shader) throw new Error('This device cannot run shaders');
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Shader: ${gl.getShaderInfoLog(shader) ?? ''}`);
  return shader;
}

/** Attributes get the places 0, 1, 2 … in the order given. */
export function createShaderProgram(gl: WebGLRenderingContext, vertex: string, fragment: string, attributes: readonly string[]): ShaderProgram {
  const program = gl.createProgram();
  for (const shader of [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)]) gl.attachShader(program, shader);
  attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Shader: ${gl.getProgramInfoLog(program) ?? ''}`);

  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string): WebGLUniformLocation | null => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };
  return {
    use: () => gl.useProgram(program),
    at,
    set(name, ...values) {
      const [x = 0, y = 0, z = 0] = values;
      if (values.length === 1) gl.uniform1f(at(name), x);
      else if (values.length === 2) gl.uniform2f(at(name), x, y);
      else gl.uniform3f(at(name), x, y, z);
    },
  };
}
