# How to add a new year

Example: 2028. The 2027 edition stays online at `/2027/` and its statistics stay in the dashboard.

## 1. Create the edition

1. Make a folder `years/2028/` with the same parts as `years/2027/`: `index.html`, `main.ts`, `configuration/`, `games/`,
   `wishes/`, `music/`, `assets/`, `tests/`. Copy `index.html` and `main.ts` as they are; they contain nothing about a special year.
2. Write `years/2028/configuration/manifest.ts`: name of the edition, headline (long and short), description and 3 to 5 games. For each game a
   `slug` (used in the link, never change it later), title, teaser, one-sentence explanation and gesture.
3. Write `years/2028/configuration/edition.ts`: connect each game with its picture, song, wishes and code.
4. Write 5 wishes per game in `years/2028/wishes/`. At most about 130 characters each, so they look good on the card.
   A wish also goes to friends who did not play, so it never speaks about the game. A changed text gets a new `id`.

5. Write the songs in `years/2028/music/scores/`, notes as text, and run `npm run songs` (with `npm run dev` open in another
   window). It plays every new or changed song once and saves it in `years/2028/music/recordings/`. A test complains when notes and
   recording do not fit together.

## 2. Build the games

Follow [BUILD-A-GAME.md](BUILD-A-GAME.md). New games should feel new: another gesture, another mood. To bring back a favourite
of an earlier year, link to its folder instead of copying it.

New look for the year? Render a new welcome picture (`tools/modeling/scenes/letter/welcome.py` is the 2027 one) and add an idea to
[ART-DIRECTION.md](../design/ART-DIRECTION.md).

## 3. Tell the platform

| File | Change |
| --- | --- |
| `shared/configuration/editions.ts` | Add `{ year: 2028, name: '…', published: false }` |
| `public/previews/2028/` | `edition.jpg` and one `<slug>.jpg` per game, 1200 × 630 |
| `shared/styles/paper-page.css` | The picture behind the privacy page and the "lost letter" page, if it should be the new one |

The page builder and the dashboard find the folder by themselves. The address stays short: `years/2028/` opens at `/2028/`.

`published: false` keeps the edition out of the website. It can live on `main` for months without anyone seeing it.
In `npm run dev` set it to `true` to work on it.

## 4. Open the database for the year

```bash
firebase login
node backend/provision/provision.mjs --admin you@example.com --skip-sign-in
```

The script reads all manifests and adds the edition `2028` with its list of games. The database accepts only games on this list.
Records of 2027 are not touched. In the dashboard, open **Data and safety** for 2027 and press **Store the year summary**: the
totals then stay available for comparisons, also after single visits are deleted.

## 5. Test

```bash
npm run check          # length, secrets, types, unit tests
npm run test:rules     # database rules
npm run test:e2e       # browser tests against the finished build
```

Then try it with your own thumb on an old Android phone and an iPhone, opened from WhatsApp and Instagram, with sound.

## 6. Publish

1. Set `published: true` and `currentYear = 2028` in `shared/configuration/editions.ts`.
2. Push to `main`. Now `/` opens 2028, `/2027/` still works, and the small year links at the bottom show both.
3. Open the links in [PUBLISHED-LINKS](../../testing/README.md#published-website) once, and look at the preview in WhatsApp.
4. Make the clip: copy `marketing/2027` to `marketing/2028` (see [its guide](../../marketing/2027/README.md)).
5. Write it down in `CHANGELOG.md`, `ROADMAP.md` and `.handoff/2028/STATUS.md`.

A good calendar: ideas in October, games in November, testing in the second week of December, clip on 27 December.
