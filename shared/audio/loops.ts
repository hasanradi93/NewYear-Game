/** Sounds that continue while something happens: a car engine, a brush on snow, wind. */
export type LoopName = 'engine' | 'brush' | 'wind';

export interface LoopHandle {
  /** Loudness from 0 to 1. */
  level(value: number): void;
  /** Speed or brightness, where 1 is normal. */
  rate(value: number): void;
  stop(): void;
}

export const silentLoop: LoopHandle = { level: () => undefined, rate: () => undefined, stop: () => undefined };

const SETTINGS: Record<LoopName, { filter: BiquadFilterType; freq: number; q: number; gain: number }> = {
  engine: { filter: 'lowpass', freq: 420, q: 1.2, gain: 0.16 },
  brush: { filter: 'bandpass', freq: 2400, q: 0.6, gain: 0.3 },
  wind: { filter: 'bandpass', freq: 420, q: 0.8, gain: 0.14 },
};

export function startLoop(ctx: AudioContext, out: AudioNode, name: LoopName): LoopHandle {
  const settings = SETTINGS[name];
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = settings.filter;
  filter.frequency.value = settings.freq;
  filter.Q.value = settings.q;
  filter.connect(gain).connect(out);

  const sources = name === 'engine' ? engineSources(ctx, filter) : [noiseSource(ctx, filter)];
  const ramp = (param: AudioParam, value: number): void => {
    param.setTargetAtTime(value, ctx.currentTime, 0.06);
  };

  return {
    level: (value) => ramp(gain.gain, value * settings.gain),
    rate(value) {
      ramp(filter.frequency, settings.freq * value);
      for (const source of sources) if (source instanceof OscillatorNode) ramp(source.detune, 1200 * Math.log2(value));
    },
    stop() {
      ramp(gain.gain, 0);
      for (const source of sources) source.stop(ctx.currentTime + 0.4);
    },
  };
}

function engineSources(ctx: AudioContext, out: AudioNode): OscillatorNode[] {
  return [58, 87.4, 116.6].map((freq, index) => {
    const osc = ctx.createOscillator();
    osc.type = index === 0 ? 'sawtooth' : 'triangle';
    osc.frequency.value = freq;
    osc.connect(out);
    osc.start();
    return osc;
  });
}

function noiseSource(ctx: AudioContext, out: AudioNode): AudioBufferSourceNode {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(out);
  source.start();
  return source;
}
