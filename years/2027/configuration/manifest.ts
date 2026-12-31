import type { EditionFacts } from '@shared/experience/edition';

/** Words and links of the 2027 edition. */
export const manifest = {
  year: 2027,
  name: 'The Winter Post',
  headline: 'A New Year surprise is waiting for you',
  shortHeadline: 'A surprise is waiting for you',
  description: 'A little game. A little magic. A special wish for you. Open your letter and welcome 2027 with a smile.',
  games: [
    {
      slug: 'winter-road-trip',
      title: 'Home Before Midnight',
      teaser: 'A little red car, a snowy road and one very important gift. Can you get it home before midnight?',
      howTo: 'Slide left and right to steer. Catch the stars and drive the gift home.',
      gesture: 'steer',
      needs3d: true,
    },
    {
      slug: 'hidden-under-snow',
      title: 'Wake the Snowman',
      teaser: 'Last night’s storm buried everything he owns. Brush the snow away and bring the snowman back to life.',
      howTo: 'Rub the snow away with your finger and find the snowman’s five lost things.',
      gesture: 'wipe',
      needs3d: true,
    },
    {
      slug: 'find-missing-year',
      title: 'Who Hid the New Year?',
      teaser: 'It is almost midnight and the numbers 2, 0, 2 and 7 are missing. Someone hid them in the village.',
      howTo: 'Drag to look around the village. Tap the hidden numbers 2, 0, 2 and 7.',
      gesture: 'look',
      ownFireworks: true,
    },
    {
      slug: 'secret-winter-box',
      title: 'The Secret Winter Box',
      teaser: 'Deep in the forest there is a box nobody has opened. Turn the paths and lead the little fox to it.',
      howTo: 'Tap the tiles to turn them. Build a road from the fox to the gift.',
      gesture: 'turn',
      needs3d: true,
    },
    {
      slug: 'magical-wish',
      title: 'The Song of the Stars',
      teaser: 'The sky has forgotten its New Year song. Join the stars and play it back, one note at a time.',
      howTo: 'Draw from star to star. Every star plays a note of the New Year song.',
      gesture: 'trace',
    },
  ],
} as const satisfies EditionFacts;

export type GameSlug = (typeof manifest.games)[number]['slug'];
