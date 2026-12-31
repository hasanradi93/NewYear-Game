# Security

The source code is public, so nothing here depends on hiding it. What protects the project is checked on the server.

| Risk | Protection | Checked by |
| --- | --- | --- |
| Strangers open the dashboard | Google sign-in, plus a record in `admins`, both checked by the database for every read. The page itself contains no data | `backend/tests/admin.rules.test.ts`, `testing/e2e/pages.spec.ts` |
| Someone makes themselves administrator | `admins` cannot be written from any browser | rule tests |
| Fake or broken records | Exact field lists, types, lengths and allowed values. Time comes from the server. Only games of the edition. A play only moves forward | `backend/tests/player.rules.test.ts` |
| Flooding | At most 30 plays and 5 messages per visit, 0.4 seconds between changes, 6 hours per play, a pause button, and a free plan that stops instead of costing money | rule tests |
| Reading other people's messages | Nobody but the owner can read or list anything | rule tests |
| Code in messages or names (XSS) | Text is never turned into HTML: it is set as text, cleaned and shortened. Each page has a strict Content-Security-Policy without `unsafe-inline` or `eval` | `testing/e2e/pages.spec.ts` |
| Formulas in exported files | Cells that start with `=`, `+`, `-` or `@` are neutralised in the CSV | `admin/tests/analytics.test.ts` |
| SQL injection | There is no SQL. Record names are checked against fixed patterns | rule tests |
| Simple spam robots | A field that people cannot see; whoever fills it in is ignored | `testing/e2e/card.spec.ts` |
| Passwords or keys in the repository | None exist. Tools borrow the signed-in session of the official programs. `npm run check:secrets` and GitHub secret scanning watch every push | CI |
| Bad packages | Exact versions in `package-lock.json`, `npm ci --ignore-scripts`, `npm audit`, Dependabot, CodeQL, GitHub Actions pinned to exact commits | CI |
| Files from other websites | The policy allows only our own files. Fonts, sounds, pictures and libraries are all served from our address | CSP |
| Changes to the website | Only a push by the owner to `main` publishes. Workflows have read-only rights except the publishing step | `publish.yml` |

## The web key

The dashboard needs a Firebase *web key* to open the Google sign-in. Every visitor of the dashboard page can see it; Google
designed it that way. It is not a password: it opens nothing by itself, works only on our website and only for five services. It is
still kept out of the repository, as a GitHub secret.

## What cannot be prevented

- A patient person can invent visits that look real, because players have no accounts. The limits keep it small, the dashboard can
  pause counting, and nothing else is affected. A stronger wall is Firebase App Check with reCAPTCHA. It is free
  only up to a monthly limit and loads Google code for every player, so it needs the owner's decision.
- Everybody can read the source code, the pictures and the wishes. That is normal for a website.

## If something looks wrong

1. Dashboard → Data and safety → **Pause counting**.
2. Look at the diary there: every sign-in and every change is listed, and nobody can edit it.
3. Remove access: delete the record in `admins` in the Firebase console.
4. Fix, run `npm run test:rules`, deploy the rules, start counting again.
