# Testing

| What | Command | Where |
| --- | --- | --- |
| File length, secrets, types, unit tests | `npm run check` | next to the code: `*.test.ts` |
| Database rules | `npm run test:rules` (needs Java) | `backend/tests/` |
| Browser tests against the finished build | `npm run test:e2e` | `testing/e2e/` |
| Dashboard with 700 invented visits | `npm run test:office` (needs Java) | `testing/office/` |
| The published website | `NYG_SITE=https://hasanradi93.github.io/NewYear-Game/ npx playwright test pages` | |
| One real visit, and whether it arrives in the database | `node testing/live/visit.mjs`, `node testing/live/records.mjs` | `testing/live/` |

Every push runs all of them on GitHub, in Chrome (phone and computer), Firefox, and WebKit, the engine of Safari and of every browser
on an iPhone. At home the tests use the Chrome that is already installed.

## Which year?

Tests and scripts look at the current edition ([edition.ts](tools/edition.ts) reads its games). They contain no names of games, so nothing
has to change for a new year. An older edition: `NYG_YEAR=2027 npm run test:e2e`. The links of all published years are always tested.

## Automatic players

Each game has a player in `years/<year>/tests/players/<game>.mjs`. It looks at `window.__game.inspect()` (only there with `?qa=1`) to know where
the next useful spot is, and then plays with real touches or a real mouse. So a test proves that a person can finish the game.

## Test visits and the statistics

Browser tests never write to the real database: `testing/e2e/support.ts` answers the requests itself and checks what was sent.
Visits with `?qa=1` get a visitor number that starts with `qa`. The dashboard hides them until you tick **Include automatic test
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
