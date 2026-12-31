# Security

The source code is public, so nothing here depends on hiding it. What protects the project is checked on the server.

| Risk | Protection | Checked by |
| --- | --- | --- |
| Strangers open the dashboard | Google sign-in, plus a record in `admins`, both checked by the database for every read. A sign-in ends after 12 hours and lives only in the open page. The page itself contains no data | `backend/tests/admin.rules.test.ts`, `testing/e2e/pages.spec.ts` |
| Someone makes themselves administrator | `admins` cannot be written from any browser | rule tests |
| Fake or broken records | Exact field lists, types, lengths and allowed values. Time comes from the server. Only games of the edition. A play only moves forward | `backend/tests/player.rules.test.ts` |
| Flooding | Fewer than 20 records per request, 30 plays and 5 messages per visit, ten messages in five minutes for all uncounted guests together, 0.4 seconds between changes, 6 hours per play, a pause button, an emergency switch, and a free plan that stops instead of costing money | rule tests, `testing/office/` |
| Reading other people's messages | Nobody but the owner can read or list anything | rule tests |
| Code in messages or names (XSS) | Text is never turned into HTML: it is set as text, cleaned and shortened. Each page has a strict Content-Security-Policy without `unsafe-inline` or `eval` | `testing/e2e/pages.spec.ts` |
| Formulas in exported files | Cells that start with `=`, `+`, `-` or `@` are neutralised in the CSV, also behind spaces, line breaks and `;` | `admin/tests/analytics.test.ts` |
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

- A patient person can invent visits that look real, because players have no accounts. A few thousand requests by a robot
  can use up the free day of the database. Then counting and the dashboard rest until 10:00 in the morning (Beirut), the games go
  on, no private data is at risk and nothing costs money. A stronger wall is Firebase App Check with reCAPTCHA. It is free only up
  to a monthly limit and loads Google code for every player, so it needs the owner's decision.
- All GitHub Pages sites of one account share one web address. Harmful code in another site of the owner could read the anonymous
  visits that the dashboard keeps in the browser until **Sign out**. Messages and the sign-in are not kept there. An own address
  for this project ends that.
- Everybody can read the source code, the pictures and the wishes. That is normal for a website.

## If something looks wrong

1. `npm run emergency:close`. From this moment players can store nothing. It works without the dashboard, also when the free day is
   used up. The games still work. Without a computer at hand: Dashboard → Data and safety → **Pause counting**.
2. Dashboard → Data and safety → **After a flood** deletes everything that arrived in a certain time.
3. Look at the diary there. It lists every sign-in and every change made with the dashboard, and nobody can edit it. Someone who has
   stolen a session could avoid the diary.
4. Remove access: delete the record in `admins` in the Firebase console.
5. Fix, run `npm run test:rules`, then `npm run emergency:open`.
