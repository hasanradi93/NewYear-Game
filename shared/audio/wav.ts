/** A 16-bit WAV file as base64 text, so a script outside the browser can save a sound. */
export function toWav(buffer: AudioBuffer): string {
  const frames = buffer.length;
  const bytes = new DataView(new ArrayBuffer(44 + frames * 4));
  const word = (at: number, text: string): void => [...text].forEach((letter, index) => bytes.setUint8(at + index, letter.charCodeAt(0)));
  word(0, 'RIFF');
  bytes.setUint32(4, 36 + frames * 4, true);
  word(8, 'WAVEfmt ');
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 2, true);
  bytes.setUint32(24, buffer.sampleRate, true);
  bytes.setUint32(28, buffer.sampleRate * 4, true);
  bytes.setUint16(32, 4, true);
  bytes.setUint16(34, 16, true);
  word(36, 'data');
  bytes.setUint32(40, frames * 4, true);
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  for (let frame = 0; frame < frames; frame += 1) {
    channels.forEach((channel, side) => bytes.setInt16(44 + frame * 4 + side * 2, Math.max(-1, Math.min(1, channel[frame] ?? 0)) * 32767, true));
  }
  let text = '';
  const all = new Uint8Array(bytes.buffer);
  for (let start = 0; start < all.length; start += 32768) text += String.fromCharCode(...all.subarray(start, start + 32768));
  return btoa(text);
}
