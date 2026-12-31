/** Two building blocks, a pitched tone and filtered noise. Every sound in the project is made from them. */
export interface Tone {
  at?: number;
  freq: number;
  /** Glide to this frequency by the end of the sound. */
  to?: number;
  seconds: number;
  gain: number;
  type?: OscillatorType;
  attack?: number;
  /** Hold at full level before fading, in seconds. */
  hold?: number;
  vibrato?: { rate: number; depth: number };
}

export interface Noise {
  at?: number;
  seconds: number;
  gain: number;
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  attack?: number;
}

const SILENCE = 0.0001;

function envelope(ctx: BaseAudioContext, at: number, attack: number, hold: number, seconds: number, level: number): GainNode {
  const node = ctx.createGain();
  node.gain.setValueAtTime(SILENCE, at);
  node.gain.exponentialRampToValueAtTime(Math.max(level, SILENCE), at + attack);
  if (hold > 0) node.gain.setValueAtTime(Math.max(level, SILENCE), at + attack + hold);
  node.gain.exponentialRampToValueAtTime(SILENCE, at + Math.max(seconds, attack + hold + 0.01));
  return node;
}

export function tone(ctx: BaseAudioContext, out: AudioNode, options: Tone): void {
  const { at = 0, freq, to, seconds, gain, type = 'sine', attack = 0.004, hold = 0, vibrato } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = vibrato.rate;
    depth.gain.value = freq * vibrato.depth;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + seconds + 0.05);
  }
  osc.connect(envelope(ctx, at, attack, hold, seconds, gain)).connect(out);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const known = noiseCache.get(ctx);
  if (known) return known;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  noiseCache.set(ctx, buffer);
  return buffer;
}

export function noise(ctx: BaseAudioContext, out: AudioNode, options: Noise): void {
  const { at = 0, seconds, gain, filter, freq, to, q = 0.8, attack = 0.003 } = options;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(freq, at);
  if (to) shape.frequency.exponentialRampToValueAtTime(to, at + seconds);
  source.connect(shape).connect(envelope(ctx, at, attack, 0, seconds, gain)).connect(out);
  source.start(at, Math.random() * 1.5);
  source.stop(at + seconds + 0.05);
}

/** A soft room made from fading noise. Used only while rendering, so it costs nothing during play. */
export function createRoom(ctx: BaseAudioContext, seconds = 2.4, brightness = 3200): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  const smoothing = Math.exp((-2 * Math.PI * brightness) / ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < length; i += 1) {
      const fade = (1 - i / length) ** 2.6;
      previous = (Math.random() * 2 - 1) * (1 - smoothing) + previous * smoothing;
      data[i] = previous * fade;
    }
  }
  const room = ctx.createConvolver();
  room.buffer = impulse;
  return room;
}
