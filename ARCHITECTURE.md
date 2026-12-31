# How it is built

NewYear-Game is a website of plain files. There is no server of our own. Players get their pages from GitHub Pages, and
anonymous statistics go straight to a free Firebase database, which checks every record itself.

```
 WhatsApp, Instagram, a friend
        │  link
        ▼
 GitHub Pages ── letter ─► ticket ─► mini-game ─► fireworks ─► wish card ─► share, save, another letter
        │                                                          │
        │ /admin/                                                  │ anonymous records, only new ones
        ▼                                                          ▼
 Post office (dashboard) ── Google sign-in ──► Firestore database, guarded by firestore.rules
```

## The parts

| Folder | Job | Knows about |
| --- | --- | --- |
| `shared/experience/` | The journey from letter to card, for every year | everything below, never a special year |
| `shared/game-engine/` | What games need: loop, canvas, 3D stage, touch, keyboard, pictures. `contract.ts` is the agreement between a game and the platform | nothing else |
| `shared/audio/` | Plays the recorded songs and makes the sounds from code | nothing else |
| `shared/analytics/` | Anonymous visits and plays | the database address |
| `shared/sharing/` | Paints the card, builds links, opens WhatsApp and others | the website address |
| `shared/components/`, `styles/` | Letter, ticket, buttons, notes | design colours in `tokens.css` |
| `shared/configuration/` | `brand.ts` (names, address), `editions.ts` (years), `backend.ts` (database) | – |
| `years/2027/` | One edition with everything that belongs to it: words, wishes, songs, pictures, one folder per game, previews, 3D scenes, clip, test players, notes. The next years live beside it | only `shared/` |
| `admin/` | Dashboard. It never loads for players | `shared/configuration`, the names of games |
| `backend/` | Rules, their tests, set-up script | – |
| `tools/` | Page builder, 3D building kit, picture tools, quality checks | the list of years |
| `testing/` | Browser tests, speed measurements | the list of years |

Why each of these folders is common for all years, and what a new year changes: [COMMON-OR-YEAR.md](documentation/guides/COMMON-OR-YEAR.md).

A game never talks to the letter, the card or the database. It receives a `GameContext` and calls `complete()`. That is why
a game can be added, changed or removed without touching anything else.

## From source to website

`npm run build` makes one real page for every link: `/`, `/2027/`, each game, `/admin/`, `/privacy/` and `404.html`. So links
open directly, a refresh works, and every game has its own preview in WhatsApp.
[edition-pages.ts](tools/vite/edition-pages.ts) builds them from the single page of an edition and its `manifest.ts`. The folder
`years/2027/` becomes the short address `/2027/`. A year with `published: false` is left out, except in `npm run dev` and in its own tests
(`NYG_YEAR=2028`).
Each page also receives its own security policy ([content-policy.ts](tools/vite/content-policy.ts)), because GitHub Pages
cannot send security headers.

Every push to `main` runs [publish.yml](.github/workflows/publish.yml): checks, database tests, build, publish. GitHub Pages replaces the
whole website at once. So that nobody loses a game in the middle, [keep-older-files.ts](tools/publishing/keep-older-files.ts) copies the
files of earlier versions from the live website into the new one and drops them after three days.

## When something goes wrong

| What | What the player sees |
| --- | --- |
| The connection is lost before the game is loaded | The ticket stays, with "Try again" |
| The device cannot play this game | Another surprise. If no game works, the wish comes without a game |
| The picture of the card does not arrive within four seconds | The card with a painted night sky |
| The page itself does not start within twelve seconds | "Try again" under the loading text, made by the style sheet alone |
| The database is away or full | Nothing. The game goes on without statistics |

## Loading

The letter needs about 25 KB of code and one picture. While the player looks at it, the chosen game, its pictures and its
music are prepared in the background. Each game is a separate file; three.js is loaded only by the 3D games.

## Decisions

| Decision | Why |
| --- | --- |
| One folder `years/<year>/` per edition, for everything | The project root stays small, also after ten years, and nothing of an old year is touched when a new one is added. `npm run check:years` finds what is in the wrong place |
| No framework | The letter opens fast from a chat, and there is less to update every year |
| Real pages instead of one page with routes | Direct links, refreshes and link previews work on GitHub Pages without tricks |
| All music and sounds are written as code | Nothing to license, and easy to change. `npm run songs` saves the songs as small MP3 files, because a phone needs too long to make them itself |
| Pictures are rendered from Python scenes in Blender | One consistent toy world, no stock pictures, every picture can be made again |
| Firebase (Spark plan) | Free, managed, Google sign-in included, and the rules run on the server. The plan has no card behind it, so it can never cost money |
| Players write with plain web requests, without the Firebase library | Saves about 100 KB for every visitor |
| Automatic players for every game | A program that can win a game proves that a person can. It also tests old years, takes pictures and films the clip |
| No cloud functions | They need a paid plan. Everything that must be protected is in the database rules |
| The administrator is a record in the database | No personal address in the public source, and changing it needs no new release |
| Names on cards live after `#` in the link | Browsers never send that part to a server |
| Wishes are short texts in the edition | Easy to read, translate and check before New Year's Eve |

## Limits to know

- Free database: 20 000 writes and 50 000 reads per day, about 3 000 to 4 000 visits. Above that, counting stops until the next
  day (10:00 in Beirut). **The games always keep working.** See [BACKEND.md](documentation/technical/BACKEND.md).
- GitHub Pages: 100 GB of traffic per month, about 60 000 visits with every game played.
- The country is guessed from the time zone of the device. A website cannot see screenshots, or whether a shared card was
  really sent. The dashboard counts presses on buttons and says so.

## Rules for the code

- At most 200 lines per source file (`npm run check:lines`), one job per file, clear names.
- Strict TypeScript, no copied blocks, no secrets (`npm run check:secrets`).
- Words, addresses and colours live in one place each.

More: [build a game](documentation/guides/BUILD-A-GAME.md) · [art direction](documentation/design/ART-DIRECTION.md) ·
[add a year](documentation/guides/ADD-A-NEW-YEAR.md) · [backend](documentation/technical/BACKEND.md) · [security](documentation/technical/SECURITY.md) ·
[assets and licences](documentation/design/ASSETS-AND-LICENCES.md) · [testing](testing/README.md)
