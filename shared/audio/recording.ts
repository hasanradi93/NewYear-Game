import { loopSeconds, type Song } from './score';
import { renderSong, SAMPLE_RATE } from './song-renderer';

/** A finished song and the part of it that is repeated for ever. */
export interface Recording {
  readonly buffer: AudioBuffer;
  readonly from: number;
  readonly to: number;
}

/**
 * A sound file of a song begins and ends with a little of its other end. Every decoder adds a different short silence
 * at the start. The song still loops without a gap, because any piece that is exactly one round long will do.
 */
export const LAP_SECONDS = 0.25;
const SAFE_START = 0.12;

/** The recording that comes with the website, or, if it cannot be loaded, one made on this device from the notes. */
export async function getRecording(song: Song): Promise<Recording> {
  const seconds = loopSeconds(song);
  try {
    const answer = await fetch(song.recording, { priority: 'low' });
    if (!answer.ok) throw new Error(`The song did not arrive: ${answer.status}`);
    const buffer = await new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(await answer.arrayBuffer());
    if (buffer.duration < SAFE_START + seconds) throw new Error('The recording is too short');
    return { buffer, from: SAFE_START, to: SAFE_START + seconds };
  } catch {
    const buffer = await renderSong(song);
    return { buffer, from: 0, to: buffer.duration };
  }
}
