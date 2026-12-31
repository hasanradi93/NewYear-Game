# Which account owns what

No password, key or private address is written here. This page is public.

| Account | What it owns | When it is lost |
| --- | --- | --- |
| **GitHub `hasanradi93`** | The code, the website, the automatic tests and publishing, one secret (`FIREBASE_WEB_KEY`) | Nobody can publish. The website stays online |
| **The owner's Google account** (the private one, known to the owner) | The Firebase project `newyear-game-razov`: database, Google sign-in, and the only person who may open the dashboard | Nobody can read statistics and messages. The games go on |
| **Claude account** | Nothing of the project. Only conversations | Nothing. A new account starts with [new-claude.md](new-claude.md) |
| **`razov.tech`** | Not connected. Do not switch it on before the owner says so | – |

**Protect the first two with a second factor, and keep the backup codes on paper.** They are the only real keys of this project.

## Never change these names

The GitHub account name and the repository name are part of every address: `https://hasanradi93.github.io/NewYear-Game/2027/`. If one of them is renamed, all links
and saved cards of all years stop working.

## Settings at GitHub that are in no file

They live only on the website of GitHub. If the repository ever has to be made again, set them like this:

| Setting | Value |
| --- | --- |
| Visibility | public (GitHub Pages is free only then) |
| Pages → Source | GitHub Actions |
| Secrets and variables → Actions | `FIREBASE_WEB_KEY`: the value from `.env.local` after `npm run setup` |
| Rules → Rulesets → "Protect main" | active for the main branch: no deletion, no overwriting (non-fast-forward) |
| Security: Dependabot alerts and updates, secret scanning with push protection, code scanning (CodeQL, default) | all on |

The automatic work itself is in files: [publish.yml](../../.github/workflows/publish.yml),
[browser-tests.yml](../../.github/workflows/browser-tests.yml), [dependabot.yml](../../.github/dependabot.yml).

## Settings at Firebase

Everything is made by files and one script, so it can be made again: [firestore.rules](../../backend/policies/firestore.rules),
[firebase.json](../../firebase.json), [provision.mjs](../../backend/provision/provision.mjs). Free plan "Spark", no bank card, database in Belgium
(`europe-west1`). Console: <https://console.firebase.google.com/project/newyear-game-razov>.

## The owner gets another Google account

Do it **while the old account still works** (already lost? [Emergency, part 4](emergency.md#4-the-owner-cannot-open-the-dashboard)):

1. Firebase console → Project settings → Users and permissions → add the new address as **Owner**. Accept the invitation in the new mailbox.
2. `firebase logout`, `firebase login` with the new account.
3. `node backend/provision/provision.mjs --admin new@example.com --skip-sign-in` lets the new account open the dashboard.
4. Open the dashboard with the new account. When it works: delete the old record in `admins`
   ([console](https://console.firebase.google.com/project/newyear-game-razov/firestore)) and remove the old person from the project.

## Once a year

- [ ] Sign in to both accounts once. Unused accounts can be closed by the companies.
- [ ] Keep a second copy of everything outside GitHub: `git clone --mirror https://github.com/hasanradi93/NewYear-Game.git`, on a disk at home.
- [ ] Firebase console → Users and permissions: only the owner is listed. Authentication → Users: strangers there are harmless, they can read nothing.
