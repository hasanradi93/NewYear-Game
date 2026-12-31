import type { Song } from '../score';
import recording from '../recordings/auld-lang-syne.mp3';

/** Traditional Scottish melody (public domain), arranged here for music box. Plays with every wish. */
const VERSE = `
  C5:1 | F5:1.5! F5:0.5 F5:1 A5:1 | G5:1.5 F5:0.5 G5:1 A5:1 | F5:1.5 F5:0.5 A5:1 C6:1 | D6:3! D6:1 |
  C6:1.5 A5:0.5 A5:1 F5:1 | G5:1.5 F5:0.5 G5:1 A5:1 | F5:1.5 D5:0.5 D5:1 C5:1 | F5:3!`;

const CHORUS = `
  D6:1 | C6:1.5! A5:0.5 A5:1 F5:1 | G5:1.5 F5:0.5 G5:1 D6:1 | C6:1.5 A5:0.5 A5:1 C6:1 | D6:3! F6:1 |
  C6:1.5 A5:0.5 A5:1 F5:1 | G5:1.5 F5:0.5 G5:1 A5:1 | F5:1.5 D5:0.5 D5:1 C5:1 | F5:3!`;

const HARMONY = 'F3+C4+A4:4 E3+C4+G4:4 F3+C4+A4:4 Bb2+F3+D4:4 F3+C4+A4:4 E3+C4+Bb4:4 D3+F3+Bb3:2 C3+E3+Bb3:2 F3+C4+A4:4';
const BASS = 'F2:2 C3:2 C2:2 G2:2 F2:2 A2:2 Bb2:2 F2:2 F2:2 C3:2 C2:2 G2:2 Bb2:2 C2:2 F2:4';
const ARPEGGIO =
  '-:1 A4:1 C5:1 A4:1 -:1 G4:1 C5:1 G4:1 -:1 A4:1 C5:1 F4:1 -:1 F4:1 Bb4:1 D5:1 ' +
  '-:1 A4:1 C5:1 A4:1 -:1 G4:1 Bb4:1 G4:1 -:1 F4:1 -:1 E4:1 -:1 A4:1 C5:1 F5:1';

export const auldLangSyne: Song = {
  recording,
  title: 'Auld Lang Syne',
  credit: 'Traditional (public domain), arranged for this project',
  bpm: 88,
  beats: 64,
  tracks: [
    { instrument: 'musicBox', notes: `${VERSE} ${CHORUS}`, gain: 1, room: 0.5 },
    { instrument: 'pad', notes: `-:1 ${HARMONY} ${HARMONY.replace(/:4$/, ':3')}`, gain: 0.8, room: 0.4 },
    { instrument: 'bass', notes: `-:1 ${BASS} ${BASS.replace(/:4$/, ':3')}`, gain: 0.42, room: 0.1 },
    { instrument: 'kalimba', notes: `-:1 ${ARPEGGIO} ${ARPEGGIO.replace(/ F5:1$/, '')}`, gain: 0.26, pan: 0.25, room: 0.5 },
  ],
};
