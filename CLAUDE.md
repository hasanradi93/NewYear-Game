# NewYear-Game

A tradition by Hassan Radi: every New Year's Eve a letter arrives as a link. Break the seal, play a small winter game for about a minute,
receive a wish on a card, send it to somebody you love. The first year was 2027. Every year gets new games, all old years stay playable.

- Website: <https://hasanradi93.github.io/NewYear-Game/>, dashboard: `/admin/` (only the owner), code: public repository `hasanradi93/NewYear-Game`
- TypeScript, Canvas, WebGL and Web Audio without a framework. Files on GitHub Pages, statistics in the free Firebase project `newyear-game-razov`
- State of the newest year: [STATUS.md](years/2027/notes/status/STATUS.md). Plan: [ROADMAP.md](ROADMAP.md)

**New computer, new account, or first time here?** Read [the handover](.memories/handover/README.md) first and run `npm run setup`.

## How the years work

- `years/<year>/` holds **everything** of one year: games, wishes, songs, pictures, 3D scenes, clip, test players, notes.
- **All other folders are common.** They are used again every year: the letter, the card, the game engine, sound, sharing, statistics, the
  dashboard, the database, tests, tools. The table with the reason for every folder: [COMMON-OR-YEAR.md](documentation/guides/COMMON-OR-YEAR.md)
- The rule: would it look or sound different next year? Then it belongs in the year. `npm run check:years` stops mistakes.
- `shared/configuration/editions.ts` is the list of years. `currentYear` opens at `/`. `published: false` keeps a year out of the website.
- **To make a new year, follow [ADD-A-NEW-YEAR.md](documentation/guides/ADD-A-NEW-YEAR.md) step by step.** It was tried out word for word with
  a small 2028. What to do in which month: [calendar](.planning/next-year/calendar.md).
- Never copy `shared/` or `admin/` into a year. Never change `shared/` for the look of one year, because the old years would change too:
  a year can have its own `styles/look.css`.

## What the owner wants

All of it, with reasons: [wishes.md](.memories/owner/wishes.md). The most important:

1. Joyful, funny, beautiful, for children and grandparents. Phones first, opened from WhatsApp and Instagram. Nobody can lose.
2. At most 200 lines per source file, no copied code, no loose files in the root of a folder (only `README.md` and start files).
3. Everything important lives in this repository: plans in `.planning/`, knowledge in `.memories/`. Nothing only on one computer.
4. Free services only. Ask before anything that costs money, before deleting data and before switching on `razov.tech`.
5. Answer in simple English, short, with links. Say honestly what is not finished or not tested.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | Says what is missing on this computer and brings back `.env.local` |
| `npm run dev` | The website at <http://127.0.0.1:5270/NewYear-Game/>, also years that are not published |
| `npm run check` | Length, right folder, secrets, links, types, unit tests. Before every commit |
| `npm run test:e2e` | Builds the website and plays it in Chrome. Another year: `NYG_YEAR=2027` |
| `npm run test:rules`, `npm run test:office` | Database rules and dashboard with a local database, needs Java |
| `npm run songs` | Records new or changed songs |
| `npm run emergency:close`, `emergency:open` | Stops and allows new records in the database. The games go on |

## Publishing

- Every push to `main` is checked and published by GitHub in a few minutes. Players who are in the middle of a game keep their files.
- Test on GitHub without publishing: push a branch, then **Actions → Browser tests → Run workflow** on that branch.
- Only documents changed? Write `[skip ci]` in the commit message.
- After publishing, open the changed page on the real website and look at it.

## Where to read what

| Question | Document |
| --- | --- |
| How is it built, and why like this? | [ARCHITECTURE.md](ARCHITECTURE.md), [decisions](.memories/project/decisions.md) |
| How do I make a game? | [BUILD-A-GAME.md](documentation/guides/BUILD-A-GAME.md), look and mood: [ART-DIRECTION.md](documentation/design/ART-DIRECTION.md) |
| What costs hours if I do not know it? | [traps](.memories/project/traps.md) |
| How was the first year made? | [step by step](.planning/history/2027-step-by-step.md), [mistakes](.planning/history/2027-mistakes.md) |
| Database, limits, security | [BACKEND.md](documentation/technical/BACKEND.md), [SECURITY.md](documentation/technical/SECURITY.md) |
| Tests, tools, clip | [testing](testing/README.md), [tools](tools/README.md), [clip of 2027](years/2027/marketing/README.md) |
| Something is broken or attacked right now | [emergency](.memories/handover/emergency.md) |

## Never

- Never write keys, tokens, passwords or the owner's private address into a file, a commit or a log. **This repository is public.**
- Never change what players of an old year see, except to repair it. Never change the `slug` of a published game or the `id` of a wish, and never
  rename the repository or the GitHub account: every link that people have saved would break.
- Never weaken the database rules to make something work, and never hide a page instead of protecting the data.
- Never search or measure all folders at once: `tools/vendor` holds Blender. Use `git grep` and `git ls-files`.
- Never publish in the last hours of New Year's Eve without a strong reason.
- Never leave knowledge only in a chat. When you finish something: `CHANGELOG.md`, `ROADMAP.md`, STATUS of the year, and a new lesson
  in `.memories/`.
