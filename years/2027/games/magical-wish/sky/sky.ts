import type { Viewport } from '@shared/game-engine/viewport';
import { createShaderProgram, whenBuilt, type ShaderProgram } from '@shared/game-engine/webgl';
import type { QualityTier } from '@shared/utilities/device';
import type { RandomSource } from '@shared/utilities/random';
import type { Layout } from '../story/layout';
import type { Mood } from '../story/mood';
import { coverVertex, skyFragment, starFragment, starVertex, veilFragment } from './sky-shaders';
import { createStarfield, STAR_NUMBERS } from './starfield';

export interface Sky {
  resize(view: Viewport, layout: Layout): void;
  render(mood: Mood, dt: number): void;
  destroy(): void;
}

interface Settings {
  /** Size of the hidden aurora picture compared to the screen. */
  veil: number;
  stars: number;
  scale: number;
  /** Draw the aurora only in every n-th frame. */
  every: number;
}

const SETTINGS: Record<QualityTier, Settings> = {
  high: { veil: 0.4, stars: 5200, scale: 2, every: 1 },
  medium: { veil: 0.32, stars: 3800, scale: 1.75, every: 1 },
  low: { veil: 0.22, stars: 2000, scale: 1.25, every: 2 },
};

/** Distance from the middle of the wheel to the farthest star. */
const REACH = 1.75;
/** Pale copies that follow the stars while the sky turns, like a photo with a long exposure. */
const GHOSTS = 5;

/** The moving night sky. Throws when the browser has no WebGL, and calls `onLost` when the graphics chip gives up later. */
export async function createSky(host: HTMLElement, quality: QualityTier, random: RandomSource, calm: boolean, onLost: () => void = () => undefined): Promise<Sky> {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage';
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL is not available');
  const settings = { ...SETTINGS[quality] };
  const veil = createShaderProgram(gl, coverVertex, veilFragment, ['corner']);
  const cover = createShaderProgram(gl, coverVertex, skyFragment, ['corner']);
  const stars = createShaderProgram(gl, starVertex, starFragment, ['star', 'tint']);
  await whenBuilt(gl, [veil, cover, stars]);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const field = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, field);
  gl.bufferData(gl.ARRAY_BUFFER, createStarfield(random, settings.stars, REACH), gl.STATIC_DRAW);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  const buffer = gl.createFramebuffer();
  gl.enableVertexAttribArray(0);
  host.prepend(canvas);
  canvas.addEventListener('webglcontextlost', onLost);

  const small = { width: 1, height: 1 };
  let layout: Layout | null = null;
  let pixel = 1;
  let time = 40;
  let frame = 0;
  let lastTurn = 0;
  let slow = 0;

  /** When many frames come late, the aurora is drawn smaller and only in every second frame. */
  const watchPace = (dt: number): void => {
    if (settings.every > 1) return;
    slow = Math.max(0, slow + (dt > 0.026 ? 1 : -0.6));
    if (slow < 50) return;
    settings.every = 2;
    settings.stars = Math.round(settings.stars * 0.6);
  };

  const fill = (): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const place = (program: ShaderProgram, { width, height, x, y, radius, ground }: Layout, turn: number, mood: Mood): void => {
    program.use();
    program.set('view', width, height);
    program.set('ground', ground);
    program.set('time', time);
    program.set('wheel', x, y + radius, radius);
    program.set('turn', turn);
    program.set('touch', mood.touch.x, mood.touch.y, mood.touch.power);
  };

  const drawStars = (turn: number, spread: number): void => {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindBuffer(gl.ARRAY_BUFFER, field);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STAR_NUMBERS * 4, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STAR_NUMBERS * 4, 16);
    stars.set('pixel', pixel);
    const ghosts = Math.abs(spread) > 0.0006 ? GHOSTS : 0;
    for (let i = 0; i <= ghosts; i += 1) {
      stars.set('turn', turn + spread * i * 1.4);
      stars.set('fade', i === 0 ? 1 : 0.5 * (1 - i / (ghosts + 1)));
      gl.drawArrays(gl.POINTS, 0, settings.stars);
    }
    gl.disableVertexAttribArray(1);
    gl.disable(gl.BLEND);
  };

  return {
    resize(view, next) {
      layout = next;
      pixel = Math.min(view.scale, settings.scale);
      canvas.width = Math.round(view.width * pixel);
      canvas.height = Math.round(view.height * pixel);
      small.width = Math.max(8, Math.round(view.width * settings.veil));
      small.height = Math.max(8, Math.round(view.height * settings.veil));
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, small.width, small.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      frame = 0;
    },
    render(mood, dt) {
      if (!layout || gl.isContextLost()) return;
      watchPace(dt);
      time += dt * (calm ? 0.3 : 1 + mood.aurora * 0.5);
      const turn = -mood.turn * layout.step - (calm ? 0 : time * 0.0022);
      if (frame % settings.every === 0) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.viewport(0, 0, small.width, small.height);
        place(veil, layout, turn, mood);
        veil.set('aurora', mood.aurora);
        veil.set('pulse', mood.pulse);
        fill();
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      place(cover, layout, turn, mood);
      cover.set('veilSize', small.width, small.height);
      fill();
      place(stars, layout, turn, mood);
      drawStars(turn, frame > 0 ? lastTurn - turn : 0);
      lastTurn = turn;
      frame += 1;
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    },
  };
}
