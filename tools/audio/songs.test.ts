import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseNotes, totalBeats, type Song } from '../../shared/audio/score';

/** Every written song: the one that all years share, and those of every year. A new song is found by itself. */
const files = import.meta.glob<Record<string, Song>>(['../../shared/audio/songs/*.ts', '../../years/*/music/scores/*.ts'], { eager: true });
const songs = Object.entries(files).map(([path, module]) => {
  const song = Object.values(module).find((value) => Array.isArray(value.tracks));
  if (!song) throw new Error(`${path} contains no song`);
  return [path.replaceAll('../', ''), song] as const;
});

/** The list beside the sound files says which notes each of them was made from. */
function notesOfRecording(file: string): string | undefined {
  const list = join(dirname(file), '..', 'recordings', 'notes.json');
  if (!existsSync(list)) return undefined;
  return (JSON.parse(readFileSync(list, 'utf8')) as Record<string, string>)[basename(file, '.ts')];
}

describe.each(songs)('%s', (file, song) => {
  it.each(song.tracks.map((track, index) => [`${index + 1} ${track.instrument}`, track] as const))(
    'track %s fills the loop exactly and can be read',
    (_name, track) => {
      expect(totalBeats(track.notes)).toBeCloseTo(song.beats, 5);
      for (const event of parseNotes(track.notes)) {
        for (const freq of event.frequencies) expect(freq).toBeGreaterThan(30);
      }
    },
  );

  it('has a recording of exactly these notes, otherwise run `npm run songs`', () => {
    expect(basename(song.recording, '.mp3')).toBe(basename(file, '.ts'));
    expect(notesOfRecording(file)).toBe(createHash('sha256').update(JSON.stringify([song.bpm, song.beats, song.tracks])).digest('hex').slice(0, 16));
  });

  it('lasts between 25 and 50 seconds', () => {
    const seconds = (song.beats * 60) / song.bpm;
    expect(seconds).toBeGreaterThan(25);
    expect(seconds).toBeLessThan(50);
  });
});
