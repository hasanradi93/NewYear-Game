import { describe, expect, it } from 'vitest';
import { parseNotes, totalBeats, type Song } from '../../shared/audio/score';
import { auldLangSyne } from '../../shared/audio/songs/auld-lang-syne';
import { firstLetter } from '../music/first-letter';
import { lanternFox } from '../music/lantern-fox';
import { littleRedCar } from '../music/little-red-car';
import { snowmanPolka } from '../music/snowman-polka';
import { waitingSky } from '../music/waiting-sky';
import { whoHidTheYear } from '../music/who-hid-the-year';

const songs: Song[] = [auldLangSyne, firstLetter, lanternFox, littleRedCar, snowmanPolka, waitingSky, whoHidTheYear];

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

  it('lasts between 25 and 50 seconds', () => {
    const seconds = (song.beats * 60) / song.bpm;
    expect(seconds).toBeGreaterThan(25);
    expect(seconds).toBeLessThan(50);
  });
});
