# Status of the 2027 edition

31 December 2026, while the last games are being finished. The plan with check marks is in [ROADMAP.md](../../ROADMAP.md).

## What is online

| What | Where |
| --- | --- |
| Website | <https://hasanradi93.github.io/NewYear-Game/> and `/2027/`, one address per game |
| Dashboard | <https://hasanradi93.github.io/NewYear-Game/admin/> |
| Code | <https://github.com/hasanradi93/NewYear-Game>, every push to `main` checks and publishes by itself |
| Database | Firebase project `newyear-game-razov`, free plan, Firestore in Belgium (`europe-west1`) |

## Open

- [ ] Five games: final version, automatic player with five different starts, key art, preview picture
- [ ] Copied code between games moves to `shared/`
- [ ] Reviews: function, look and feel, security; reports go to `testing/reports/2027/`
- [ ] Speed measurements on the published version
- [ ] Clip: final picture, scenes from the real games, MP4, GIF, PNG
- [ ] The owner signs in to the dashboard once with the real account

## Continue on another computer

1. `git clone`, `npm ci`, `npm run dev`.
2. The web key of Firebase is not in the repository. Copy it from the Firebase console (project settings, web app) into `.env.local` as
   `VITE_FIREBASE_WEB_KEY=...`. Without it everything works, only the statistics stay silent. GitHub has it as the secret
   `FIREBASE_WEB_KEY`.
3. `node tools/downloads/fetch-vendor.mjs` gets Blender again, only needed for new pictures and models.
4. Database rules: `npx firebase-tools deploy --only firestore:rules --project newyear-game-razov`, after `npm run test:rules`.

Before you change something: [wishes of the owner](../../.memories/owner/wishes.md), [decisions](../../.memories/project/decisions.md),
[traps](../../.memories/project/traps.md).
