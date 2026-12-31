import { createBreather } from '../utilities/timing';
import { instruments } from './instruments';
import { loopSeconds, parseNotes, type Score } from './score';
import { createRoom } from './voices';

export const SAMPLE_RATE = 32000;
/** Extra time so the last notes can ring; it is folded back onto the start of the loop. */
const TAIL_SECONDS = 3.2;
/** Loudest moment of a finished song, where 1 is the limit. */
const LEVEL = 0.82;

/** Notes are written into the recording in portions of this many seconds, shortly before they sound. */
const PORTION_SECONDS = 1.5;

/** One note of the song that is ready to be written into the recording. */
interface Note {
  at: number;
  write(): void;
}

/**
 * Turn a written song into a ready-to-loop recording. `npm run songs` does this for the files of the website,
 * and the device of a player does it when such a file cannot be loaded.
 * The browser renders it beside the page. Only setting up the notes happens in the page, in small portions,
 * so a game that is already running never stops for music.
 */
export async function renderSong(song: Score): Promise<AudioBuffer> {
  const seconds = loopSeconds(song);
  const ctx = new OfflineAudioContext(2, Math.ceil((seconds + TAIL_SECONDS) * SAMPLE_RATE), SAMPLE_RATE);
  const breathe = createBreather();
  const notes = collectNotes(ctx, song);
  await breathe();

  let next = 0;
  const writeUntil = async (end: number): Promise<void> => {
    for (; next < notes.length && notes[next]!.at < end; next += 1) {
      notes[next]!.write();
      await breathe();
    }
  };
  /**
   * Every note that waits for its turn costs time in every moment of the recording. So the recording rests
   * now and then until the next few notes are written. Firefox cannot rest and gets all notes at once.
   */
  const restAt = (moment: number): void => {
    void ctx.suspend(moment).then(async () => {
      await writeUntil(moment + PORTION_SECONDS * 1.1);
      if (next < notes.length) restAt(moment + PORTION_SECONDS);
      await ctx.resume();
    });
  };
  const canRest = 'suspend' in ctx;
  await writeUntil(canRest ? PORTION_SECONDS * 1.1 : Infinity);
  if (canRest) restAt(PORTION_SECONDS);
  return foldTail(await ctx.startRendering(), Math.round(seconds * SAMPLE_RATE));
}

/** Build the mixing desk of the song and list its notes in the order in which they sound. */
function collectNotes(ctx: BaseAudioContext, song: Score): Note[] {
  const secondsPerBeat = 60 / song.bpm;
  const mix = ctx.createGain();
  mix.gain.value = 0.85;
  mix.connect(ctx.destination);
  const room = createRoom(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  room.connect(wet).connect(mix);

  const notes: Note[] = [];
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
    for (const { beat, length, frequencies, strength } of parseNotes(track.notes)) {
      const at = beat * secondsPerBeat + 0.005;
      const spread = frequencies.length > 1 ? 0.8 : 1;
      const write = (): void => {
        for (const freq of frequencies) play(ctx, channel, at, freq, length * secondsPerBeat, strength * spread);
      };
      notes.push({ at, write });
    }
  }
  return notes.sort((a, b) => a.at - b.at);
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
