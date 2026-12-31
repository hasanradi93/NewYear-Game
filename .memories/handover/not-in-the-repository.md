# What is not in the repository, and why

The wish was: *everything* inside the repository. This is the complete list of what is not, checked on 31 December 2026 with
`git status --ignored` and by looking at the places outside the folder. **Nothing on this list is lost with the computer**: it comes back by a command,
it lives in an account of the owner, or nobody needs it.

## In the project folder, but not in git

| What | Size | Why not in git | How it comes back |
| --- | --- | --- | --- |
| `.env.local`, the web key of Firebase | one line | The repository is public, and key scanners would raise an alarm. The key is no secret: every visitor of the dashboard receives it, it works only on our address and opens nothing alone | `npm run setup` |
| `node_modules/` | some hundred MB | Other people's code, exact versions are in `package-lock.json` | `npm ci` |
| `dist/` | 8 MB | The finished website, GitHub builds it new every time | `npm run build` |
| `tools/vendor/` | about 1.5 GB | Blender and free model packs. Address and fingerprint are in the script | `node tools/downloads/fetch-vendor.mjs --packs` |
| `tools/modeling/out/` | 13 MB | Raw pictures of the scenes. The finished ones are in the repository | `bash tools/modeling/render.sh …`, see [tools](../../tools/README.md) |
| `years/2027/marketing/clip/frames/` | 260 MB | Single pictures of the filmed games. The finished clips are in the repository | `record-games.mjs`, see [the clip](../../years/2027/marketing/README.md) |
| `testing/tmp/` | 60 MB | Test pictures and one-time scripts | not needed, see below |
| `test-results/`, `*-debug.log` | small | Reports of the last tests | the next test writes new ones |

### What was in `testing/tmp/`

263 files were looked through. The useful scripts were cleaned and moved into the repository:

| Old, only on this computer | New place |
| --- | --- |
| play every game on five screens and take pictures (`accept`, `idle`, `sheet`) | [testing/looks/](../../testing/looks/games.mjs) |
| which file is loaded when (`waterfall`) | [testing/performance/waterfall.mjs](../../testing/performance/waterfall.mjs) |
| find copied code (`twins`) | [tools/quality/find-copies.mjs](../../tools/quality/find-copies.mjs) |
| do all Blender scenes still load (`scenes`) | [tools/modeling/scenes/checks/load_all.py](../../tools/modeling/scenes/checks/load_all.py) |

Not moved: scripts for one single repair, and the attack programs of the security review. A public repository should not offer ready-made attacks on its own
website. What they found is in [the review](../../years/2027/notes/reviews/security-review.md), and the tests of the database rules repeat every attack that matters.

## Outside the folder

| What | Where it lives | What to do |
| --- | --- | --- |
| Sign-in of GitHub (`gh`) and Firebase | In the user account of the computer | Sign in again on the new one, [accounts](accounts.md). They must never be copied into a file |
| The secret `FIREBASE_WEB_KEY` | GitHub, settings of the repository | Stays there. It is the same key as in `.env.local` |
| Rules for the main branch, Pages, security scans | GitHub, settings of the repository | Stay there, written down in [accounts](accounts.md#settings-at-github-that-are-in-no-file) |
| Statistics, messages, the record of the administrator | Firebase, the owner's Google account | Stay there. Private, so they never belong into a public repository. Export: dashboard → **CSV** |
| Name and no-reply address for commits | Settings of git on the computer | `npm run setup` |
| Programs: Node, git, gh, Firebase tool, Java, ffmpeg, Chrome | The computer | [new-computer.md](new-computer.md) |
| The conversation with the old Claude | The old Claude account and a file on the old computer (100 MB) | Private, so it is not here. What matters from it is in [.planning](../../.planning/README.md) and [.memories](../README.md) |
| Private notes of the old Claude about this project | – | There were none |
| `razov.tech` | Not connected | Nothing, before the owner says so |

## If you want the key in a file anyway

The rule of the owner is: no keys in the repository. `npm run setup` keeps this rule and still brings the file back in a few seconds. Whoever wants a second
way: store the one line from `.env.local` in your password manager.
