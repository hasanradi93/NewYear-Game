# Testing

| What | Command | Where |
| --- | --- | --- |
| File length, right folder, secrets, links, types, unit tests | `npm run check` | next to the code: `*.test.ts` |
| Is a year complete: wishes, previews, songs, players? | part of `npm run check`; before publishing `NYG_YEAR=2028 npm test` | `tools/quality/editions.test.ts`, `tools/audio/songs.test.ts` |
| Database rules | `npm run test:rules` (needs Java) | `backend/tests/` |
| Browser tests against the finished build | `npm run test:e2e` | `testing/e2e/` |
| Dashboard with 700 invented visits | `npm run test:office` (needs Java) | `testing/office/` |
| Pictures of every game on five screens, to look at | `node testing/looks/games.mjs` | `testing/looks/` |
| Speed: slow phone, slow line, late music, order of the files | `node testing/performance/measure.mjs`, `blame.mjs`, `music-start.mjs`, `waterfall.mjs` | `testing/performance/` |
| The published website | `NYG_SITE=https://hasanradi93.github.io/NewYear-Game/ npx playwright test pages` | |
| One real visit, and whether it arrives in the database | `node testing/live/visit.mjs`, `node testing/live/records.mjs` | `testing/live/` |

Every push to `main` runs the checks, the database rules, the browser tests and the dashboard on GitHub, not the pictures, the speed and the visits of the
last lines. The browsers are Chrome (phone and computer), Firefox, and WebKit, the engine of Safari and of every browser
on an iPhone. At home the tests use the Chrome that is already installed.

## Which year?

Tests and scripts look at the current edition ([edition.ts](tools/edition.ts) reads its games). They contain no names of games, so nothing
has to change for a new year.

| I want to test | How |
| --- | --- |
| The current year | nothing to do |
| **A year that is not published yet** | `NYG_YEAR=2028` before the command. The build then contains 2028, `/` stays the current year |
| An older year | `NYG_YEAR=2027 npm run test:e2e -- games`. GitHub does this for all older years after every push |
| All links of all published years | always tested |
| On GitHub, without publishing | **Actions → Browser tests → Run workflow**: choose the branch, and a year if you like |

In PowerShell, write `$env:NYG_YEAR = '2028'` in a line of its own first.

## Automatic players

Each game has a player in `years/<year>/tests/players/<game>.mjs`. It looks at `window.__game.inspect()` (only there with `?qa=1`) to know where
the next useful spot is, and then plays with real touches or a real mouse. So a test proves that a person can finish the game.

## Test visits and the statistics

Browser tests do not fill the real database: `testing/e2e/support.ts` answers the requests itself and checks what was sent. Only the last record of a
page that is just closing can slip through in Firefox and WebKit, about 30 per run, always marked as a test.
Visits with `?qa=1`, and all browsers that are driven by a program, get a visitor number that starts with `qa`. The dashboard hides them until you tick **Include automatic test
visits**.

## Published website

- <https://hasanradi93.github.io/NewYear-Game/>
- <https://hasanradi93.github.io/NewYear-Game/2027/>
- <https://hasanradi93.github.io/NewYear-Game/2027/winter-road-trip/>
- <https://hasanradi93.github.io/NewYear-Game/2027/hidden-under-snow/>
- <https://hasanradi93.github.io/NewYear-Game/2027/find-missing-year/>
- <https://hasanradi93.github.io/NewYear-Game/2027/secret-winter-box/>
- <https://hasanradi93.github.io/NewYear-Game/2027/magical-wish/>
- <https://hasanradi93.github.io/NewYear-Game/privacy/>
- <https://hasanradi93.github.io/NewYear-Game/admin/>
- <https://hasanradi93.github.io/NewYear-Game/2028/> (says that this letter is still being written)

## Reports

Every year keeps its own reviews, for example [2027](../years/2027/notes/reviews/README.md).
