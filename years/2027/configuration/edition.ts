import type { Edition, EditionGame } from '@shared/experience/edition';
import landscape from '../assets/welcome-landscape.webp';
import portrait from '../assets/welcome-portrait.webp';
import roadArt from '../games/winter-road-trip/assets/art.webp';
import snowArt from '../games/hidden-under-snow/assets/art.webp';
import yearArt from '../games/find-missing-year/assets/art.webp';
import boxArt from '../games/secret-winter-box/assets/art.webp';
import starArt from '../games/magical-wish/assets/art.webp';
import { firstLetter } from '../music/scores/first-letter';
import { lanternFox } from '../music/scores/lantern-fox';
import { littleRedCar } from '../music/scores/little-red-car';
import { snowmanPolka } from '../music/scores/snowman-polka';
import { waitingSky } from '../music/scores/waiting-sky';
import { whoHidTheYear } from '../music/scores/who-hid-the-year';
import { findMissingYearWishes } from '../wishes/find-missing-year';
import { hiddenUnderSnowWishes } from '../wishes/hidden-under-snow';
import { magicalWishWishes } from '../wishes/magical-wish';
import { secretWinterBoxWishes } from '../wishes/secret-winter-box';
import { winterRoadTripWishes } from '../wishes/winter-road-trip';
import { manifest, type GameSlug } from './manifest';

/** Connects the words in manifest.ts with pictures, music, wishes and game code. */
const parts: Record<GameSlug, Pick<EditionGame, 'art' | 'accent' | 'song' | 'wishes' | 'load'>> = {
  'winter-road-trip': {
    art: roadArt,
    accent: '#c92b41',
    song: littleRedCar,
    wishes: winterRoadTripWishes,
    load: () => import('../games/winter-road-trip'),
  },
  'hidden-under-snow': {
    art: snowArt,
    accent: '#2a63a8',
    song: snowmanPolka,
    wishes: hiddenUnderSnowWishes,
    load: () => import('../games/hidden-under-snow'),
  },
  'find-missing-year': {
    art: yearArt,
    accent: '#6a3f86',
    song: whoHidTheYear,
    wishes: findMissingYearWishes,
    load: () => import('../games/find-missing-year'),
  },
  'secret-winter-box': {
    art: boxArt,
    accent: '#1f6b55',
    song: lanternFox,
    wishes: secretWinterBoxWishes,
    load: () => import('../games/secret-winter-box'),
  },
  'magical-wish': {
    art: starArt,
    accent: '#2c4391',
    song: waitingSky,
    wishes: magicalWishWishes,
    load: () => import('../games/magical-wish'),
  },
};

export const edition: Edition = {
  ...manifest,
  welcome: { portrait, landscape, song: firstLetter },
  games: manifest.games.map((facts) => ({ ...facts, ...parts[facts.slug] })),
};
