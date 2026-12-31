# Status of the 2027 edition

31 December 2026, all five games are online and all three reviews are done. The plan with check marks is in [ROADMAP.md](../../../../ROADMAP.md).

## What is online

| What | Where |
| --- | --- |
| Website | <https://hasanradi93.github.io/NewYear-Game/> and `/2027/`, one address per game |
| Dashboard | <https://hasanradi93.github.io/NewYear-Game/admin/> |
| Code | <https://github.com/hasanradi93/NewYear-Game>, every push to `main` checks and publishes by itself |
| Database | Firebase project `newyear-game-razov`, free plan, Firestore in Belgium (`europe-west1`) |

## Open

- [ ] The owner checks once that the user list in the Firebase console shows nobody else
- [ ] After New Year: merge the branch `years-own-everything` into `main`. It holds the tidied folders and the year in the address of the
  front door. The live website of New Year's Eve was not touched for it
- [ ] A try with a real iPhone and a real Android phone, opened inside WhatsApp and Instagram, with sound

Done: the owner played the game and opened the dashboard (31 December). Five games, music, clip, three independent reviews with all fixes, speed measured on the published website ([reports](../reviews/README.md)).

## Continue on another computer

1. `git clone`, `npm ci`, `npm run dev`.
2. The web key of Firebase is not in the repository. Copy it from the Firebase console (project settings, web app) into `.env.local` as
   `VITE_FIREBASE_WEB_KEY=...`. Without it everything works, only the statistics stay silent. GitHub has it as the secret
   `FIREBASE_WEB_KEY`.
3. `node tools/downloads/fetch-vendor.mjs` gets Blender again, only needed for new pictures and models.
4. Database rules: `npx firebase-tools deploy --only firestore:rules --project newyear-game-razov`, after `npm run test:rules`.

Before you change something: [wishes of the owner](../../../../.memories/owner/wishes.md), [decisions](../../../../.memories/project/decisions.md),
[traps](../../../../.memories/project/traps.md).
