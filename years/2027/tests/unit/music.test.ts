import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseNotes, totalBeats, type Song } from '@shared/audio/score';
import { auldLangSyne } from '@shared/audio/songs/auld-lang-syne';
import { firstLetter } from '../../music/scores/first-letter';
import { lanternFox } from '../../music/scores/lantern-fox';
import { littleRedCar } from '../../music/scores/little-red-car';
import { snowmanPolka } from '../../music/scores/snowman-polka';
import { waitingSky } from '../../music/scores/waiting-sky';
import { whoHidTheYear } from '../../music/scores/who-hid-the-year';

const songs: Song[] = [auldLangSyne, firstLetter, lanternFox, littleRedCar, snowmanPolka, waitingSky, whoHidTheYear];

/** Which notes every sound file was made from. */
const lists: Record<string, string> = Object.assign(
  {},
  ...['shared/audio/recordings', 'years/2027/music/recordings'].map((folder) => JSON.parse(readFileSync(`${folder}/notes.json`, 'utf8')) as object),
);

describe.each(songs.map((song) => [song.title, song] as const))('%s', (_title, song) => {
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
    const made = lists[basename(song.recording, '.mp3')];
    expect(made).toBe(createHash('sha256').update(JSON.stringify([song.bpm, song.beats, song.tracks])).digest('hex').slice(0, 16));
  });

  it('lasts between 25 and 50 seconds', () => {
    const seconds = (song.beats * 60) / song.bpm;
    expect(seconds).toBeGreaterThan(25);
    expect(seconds).toBeLessThan(50);
  });
});
