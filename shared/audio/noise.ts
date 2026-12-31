/**
 * Random numbers that sound like wind, snow and the echo of a room.
 * Making them takes a while on a small phone, so each kind is made once and then shared by all sounds.
 */
const made = new Map<string, AudioBuffer>();

function once(name: string, make: () => AudioBuffer): AudioBuffer {
  const known = made.get(name);
  if (known) return known;
  const buffer = make();
  made.set(name, buffer);
  return buffer;
}

/** Two seconds of even noise. */
export function whiteNoise(sampleRate: number): AudioBuffer {
  return once(`white ${sampleRate}`, () => {
    const buffer = new AudioBuffer({ length: sampleRate * 2, numberOfChannels: 1, sampleRate });
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  });
}

/** The echo of a soft room: noise that fades away. */
export function roomEcho(sampleRate: number, seconds: number, brightness: number): AudioBuffer {
  return once(`room ${sampleRate} ${seconds} ${brightness}`, () => {
    const length = Math.floor(sampleRate * seconds);
    const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
    const smoothing = Math.exp((-2 * Math.PI * brightness) / sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      let previous = 0;
      let fade = 1;
      for (let i = 0; i < length; i += 1) {
        if (i % 32 === 0) fade = (1 - i / length) ** 2.6;
        previous = (Math.random() * 2 - 1) * (1 - smoothing) + previous * smoothing;
        data[i] = previous * fade;
      }
    }
    return buffer;
  });
}
