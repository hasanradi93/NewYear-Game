# How to add a new year

Example: 2028. The 2027 edition stays online at `/2027/` and its statistics stay in the dashboard. This guide was tried word for word with a
small 2028 on 31 December 2026 ([what was found](../../.planning/history/trial-of-2028.md)).

New computer or new Claude? First [the handover](../../.memories/handover/README.md). What to do in which month:
[calendar](../../.planning/next-year/calendar.md).

## 1. Create the edition

1. Make a folder `years/2028/`. **Everything of 2028 goes in there, and nothing else in the project gets a 2028 folder.** Why, and what to do
   when that is not enough: [COMMON-OR-YEAR.md](COMMON-OR-YEAR.md). Copy `index.html` and `main.ts` from 2027 as they are; they contain
   nothing about a special year.

   | Folder | What goes in |
   | --- | --- |
   | `configuration/` | `manifest.ts` (words and links) and `edition.ts` (connects words, pictures, songs, wishes and code) |
   | `games/<slug>/` | One folder per game |
   | `wishes/<slug>.ts` | The wishes of a game. The file has the name of the game |
   | `music/scores/` | Songs as notes. `music/recordings/` is made by `npm run songs` |
   | `assets/` | `welcome-portrait.webp` (1000 × 1500) and `welcome-landscape.webp` (1900 × 1140). **Exactly these names:** the privacy page and the page for lost letters wear the second one |
   | `styles/look.css` | Only when the year has colours of its own, see [COMMON-OR-YEAR.md](COMMON-OR-YEAR.md#its-own-colours-or-another-style-of-the-letter) |
   | `previews/` | `edition.jpg` and one `<slug>.jpg` per game, 1200 × 630, about 90 KB, shown when somebody shares the link |
   | `tests/players/<slug>.mjs` | One automatic player per game |
   | `modeling/` | Blender scenes and models of this year |
   | `marketing/` | The clip and pictures for stories |
   | `notes/` | Plans of the games, reviews, state of the work (`status/STATUS.md`) |

2. Write `years/2028/configuration/manifest.ts`: name of the edition, headline (long and short), description and 3 to 5 games. For each game a
   `slug` (used in the link, small letters and hyphens, never change it later), title, teaser, one-sentence explanation and gesture. At least
   one game must work without 3D graphics (no `needs3d`), for old phones.
3. Write `years/2028/configuration/edition.ts`: connect each game with its picture, song, wishes and code.
4. Write 5 wishes per game. At most about 130 characters each, so they look good on the card. A wish also goes to friends who did not
   play, so it never speaks about the game. Its `id` has small letters, digits and hyphens (`globe-1`) and exists only once in the year. A
   changed text gets a new `id`.
5. Write the songs in `music/scores/` and run `npm run songs` (with `npm run dev` open in another window, needs ffmpeg). It plays every new or
   changed song once and saves it. A test finds every song by itself and complains when notes and recording do not fit together.

## 2. Build the games

Follow [BUILD-A-GAME.md](BUILD-A-GAME.md). New games should feel new: another gesture, another mood.
[A new gesture](COMMON-OR-YEAR.md#a-new-gesture) needs three small additions in `shared/`.

### To bring back a favourite

**First the trap: every game of 2027 shows the number 2027 somewhere** (snow, stars, box, tower, the gate and the number plate of the car), and a game
does not know in which year it is played. Give it the year first: an optional `year` in `GameContext`
([contract.ts](../../shared/game-engine/contract.ts)), and pictures for the new digits. For 2027 nothing may change.

Then link to its folder instead of copying it:

- its entry in `manifest.ts`, with the same `slug`,
- in `edition.ts`: `load: () => import('../../2027/games/magical-wish')`, and its picture and song in the same way,
- a preview `previews/magical-wish.jpg` and new wishes with new ids,
- a test player with one line: `export { play } from '../../../2027/tests/players/magical-wish.mjs';`

### A new look

Render a new welcome picture (`years/2027/modeling/scenes/letter/welcome.py` is the one of 2027) and write the idea into
`years/2028/notes/plans/README.md`. The style that stays the same every year is in [ART-DIRECTION.md](../design/ART-DIRECTION.md).

## 3. Tell the platform

One line in `shared/configuration/editions.ts`: `{ year: 2028, name: '…', published: false }`, with the same name as in the manifest.

The page builder, the dashboard, the previews and the tests find the folder by themselves. The address stays short: `years/2028/` opens at `/2028/`.

`published: false` keeps the edition out of the website, so it can live on `main` for months without anyone seeing it. You still see it
yourself: `npm run dev`, then <http://127.0.0.1:5270/NewYear-Game/2028/>. (The source code is public, so curious people could read it.)

## 4. Open the database for the year

```bash
firebase login
node backend/provision/provision.mjs --skip-sign-in
```

The script reads all manifests and adds the edition `2028` with its list of games. The database accepts only games on this list, so run it again
when a game gets a new `slug`. Records of 2027 are not touched. In the dashboard, open **Data and safety** for 2027 and press **Store the
year summary**: the totals then stay available for comparisons, also after single visits are deleted.

## 5. Test, before anyone sees it

PowerShell: write `$env:NYG_YEAR = '2028'` in a line before the command instead of `NYG_YEAR=2028` in front of it.

```bash
npm run check                              # length, right folder, secrets, links, types, unit tests
NYG_YEAR=2028 npm test                     # is the year complete? wishes, previews, players, names
npm run test:rules                         # database rules
NYG_YEAR=2028 npm run test:e2e             # builds and plays 2028, although it is not published
NYG_YEAR=2027 npm run test:e2e -- games    # last year can still be played
node testing/looks/games.mjs               # with NYG_YEAR=2028: pictures of every game on five screens
```

The same in Firefox and in the engine of the iPhone, on GitHub: **Actions → Browser tests → Run workflow**, with the year 2028.

Then try it with your own thumb on an old Android phone and an iPhone, opened from WhatsApp and Instagram, with sound.

## 6. Publish

1. Set `published: true` and `currentYear = 2028` in `shared/configuration/editions.ts`, and run `npm version 2028.0.0 --no-git-tag-version`.
   From now on `npm run check` refuses an incomplete year.
2. Push to `main`. Now `/` opens 2028, `/2027/` still works, and the small year links at the bottom show both. From now on GitHub also plays
   the games of 2027 after every push.
3. Add the links to [README.md](../../README.md) and to [PUBLISHED-LINKS](../../testing/README.md#published-website), open each once, and look at
   the preview in WhatsApp.
4. Make the clip: copy `years/2027/marketing/` to `years/2028/marketing/` (see [its guide](../../years/2027/marketing/README.md)).
5. Write it down in `CHANGELOG.md`, `ROADMAP.md` and `years/2028/notes/status/STATUS.md`, and let [CLAUDE.md](../../CLAUDE.md) and
   [the memory](../../.memories/README.md) point to the new STATUS.

A good calendar: ideas in October, games in November, testing in the second week of December, clip on 27 December. **2027 was built in one
day, on New Year's Eve. It worked, but do not do that again.**
