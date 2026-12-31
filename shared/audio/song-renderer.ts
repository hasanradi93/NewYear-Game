import { instruments } from './instruments';
import { parseNotes, type Song } from './score';
import { createRoom } from './voices';

const SAMPLE_RATE = 32000;
/** Extra time so the last notes can ring; it is folded back onto the start of the loop. */
const TAIL_SECONDS = 3.2;

/**
 * Turn a written song into a ready-to-loop recording on the player's device.
 * Rendering happens once, off the main thread, so games never pay for music.
 */
export async function renderSong(song: Song): Promise<AudioBuffer> {
  const secondsPerBeat = 60 / song.bpm;
  const loopSeconds = song.beats * secondsPerBeat;
  const frames = Math.ceil((loopSeconds + TAIL_SECONDS) * SAMPLE_RATE);
  const ctx = new OfflineAudioContext(2, frames, SAMPLE_RATE);

  const mix = ctx.createGain();
  mix.gain.value = 0.85;
  mix.connect(ctx.destination);
  const room = createRoom(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  room.connect(wet).connect(mix);

  for (const track of song.tracks) {
    const channel = ctx.createGain();
    channel.gain.value = track.gain ?? 1;
    const pan = ctx.createStereoPanner();
    pan.pan.value = track.pan ?? 0;
    channel.connect(pan).connect(mix);
    const send = ctx.createGain();
    send.gain.value = track.room ?? 0.35;
    pan.connect(send).connect(room);

    const play = instruments[track.instrument];
    for (const event of parseNotes(track.notes)) {
      const at = event.beat * secondsPerBeat + 0.005;
      const spread = event.frequencies.length > 1 ? 0.8 : 1;
      for (const freq of event.frequencies) {
        play(ctx, channel, at, freq, event.length * secondsPerBeat, event.strength * spread);
      }
    }
  }

  const recording = await ctx.startRendering();
  return foldTail(recording, Math.round(loopSeconds * SAMPLE_RATE));
}

function foldTail(recording: AudioBuffer, loopFrames: number): AudioBuffer {
  const loop = new AudioBuffer({ length: loopFrames, numberOfChannels: 2, sampleRate: recording.sampleRate });
  let peak = 0;
  for (let channel = 0; channel < 2; channel += 1) {
    const source = recording.getChannelData(channel);
    const target = loop.getChannelData(channel);
    target.set(source.subarray(0, loopFrames));
    for (let i = loopFrames; i < source.length; i += 1) {
      const index = i - loopFrames;
      if (index < loopFrames) target[index] = (target[index] ?? 0) + (source[i] ?? 0);
    }
    for (const sample of target) peak = Math.max(peak, Math.abs(sample));
  }
  const level = peak > 0 ? 0.82 / peak : 1;
  for (let channel = 0; channel < 2; channel += 1) {
    const data = loop.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] = (data[i] ?? 0) * level;
  }
  return loop;
}
