# Status of the 2027 edition

31 December 2026, all five games are online and all three reviews are done. The plan with check marks is in [ROADMAP.md](../../../../ROADMAP.md).

## What is online

| What | Where |
| --- | --- |
| Website | <https://hasanradi93.github.io/NewYear-Game/> and `/2027/`, one address per game |
| Dashboard | <https://hasanradi93.github.io/NewYear-Game/admin/> |
| Code | <https://github.com/hasanradi93/NewYear-Game>, every push to `main` checks and publishes by itself |
| Stories | [Three clips](../../marketing/README.md) for 8:00, 9:30 and 11:00 pm, as files to share |
| Database | Firebase project `newyear-game-razov`, free plan, Firestore in Belgium (`europe-west1`) |

## Open

- [ ] The owner checks once that the user list in the Firebase console shows nobody else
- [ ] The owner tests the finished version once more, then the test visits of 31 December are deleted, not before: `node backend/provision/clear-visits.mjs 2027 2026-12-31T20:00`
      counts them, `--delete` deletes them, also later visits of the same phones and computers. All other visits stay
- [ ] A try with a real iPhone and a real Android phone, opened inside WhatsApp and Instagram, with sound

Done: the owner played a first time and opened the dashboard (31 December, 6 pm). Five games, music, three stories, three independent reviews with all fixes, speed measured on the published website ([reports](../reviews/README.md)).

## Continue on another computer

Everything is in [the handover](../../../../.memories/handover/README.md): new computer, new Claude account, accounts, emergency. In short:
`git clone`, `npm ci`, `npm run setup`, `npm run dev`. The setup brings back the web key and says what is missing.

The next year: [calendar](../../../../.planning/next-year/calendar.md) and [texts for a new Claude](../../../../.planning/next-year/prompts.md).

Before you change something: [wishes of the owner](../../../../.memories/owner/wishes.md), [decisions](../../../../.memories/project/decisions.md),
[traps](../../../../.memories/project/traps.md).
