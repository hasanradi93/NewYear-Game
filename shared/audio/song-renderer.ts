import { createBreather } from '../utilities/timing';
import { instruments } from './instruments';
import { parseNotes, type Song } from './score';
import { createRoom } from './voices';

const SAMPLE_RATE = 32000;
/** Extra time so the last notes can ring; it is folded back onto the start of the loop. */
const TAIL_SECONDS = 3.2;
/** Loudest moment of a finished song, where 1 is the limit. */
const LEVEL = 0.82;

/**
 * Turn a written song into a ready-to-loop recording on the player's device, once.
 * The browser renders it beside the page. Only setting up the notes happens in the page, in small portions,
 * so a game that is already running never stops for music.
 */
export async function renderSong(song: Song): Promise<AudioBuffer> {
  const secondsPerBeat = 60 / song.bpm;
  const loopSeconds = song.beats * secondsPerBeat;
  const frames = Math.ceil((loopSeconds + TAIL_SECONDS) * SAMPLE_RATE);
  const ctx = new OfflineAudioContext(2, frames, SAMPLE_RATE);

  const breathe = createBreather();
  const mix = ctx.createGain();
  mix.gain.value = 0.85;
  mix.connect(ctx.destination);
  const room = createRoom(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  room.connect(wet).connect(mix);
  await breathe();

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
      await breathe();
    }
  }

  const recording = await ctx.startRendering();
  return foldTail(recording, Math.round(loopSeconds * SAMPLE_RATE));
}

/** Lay the ringing end over the beginning, so the loop has no gap, and give every song the same loudness. */
function foldTail(recording: AudioBuffer, loopFrames: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, loopFrames, SAMPLE_RATE);
  const level = ctx.createGain();
  level.gain.value = LEVEL / loudest(recording);
  level.connect(ctx.destination);
  for (const from of [0, loopFrames / SAMPLE_RATE]) {
    const part = ctx.createBufferSource();
    part.buffer = recording;
    part.connect(level);
    part.start(0, from);
  }
  return ctx.startRendering();
}

/** Looks at every seventh sample. That is close enough, and quick on a small phone. */
function loudest(recording: AudioBuffer): number {
  let peak = 0.01;
  for (let channel = 0; channel < recording.numberOfChannels; channel += 1) {
    const data = recording.getChannelData(channel);
    for (let i = 0; i < data.length; i += 7) peak = Math.max(peak, Math.abs(data[i] ?? 0));
  }
  return peak;
}
