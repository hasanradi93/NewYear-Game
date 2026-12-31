# Security review, 31 December 2026

Independent review of the website, the database rules, the dashboard and the repository. The reviewer did not write this code.
The findings below describe the state **before** the fixes. What was done about each one is in the table that follows.

## What was done (31 December 2026, by the author of the code)

| Finding | State |
| --- | --- |
| High 1 | Fixed. Only new messages are read, 500 at most, every five minutes; pages of 50; "Delete all shown" |
| Medium 1 | Fixed and live. One look-up per record; uncounted guests share ten places in five minutes. Tests: `backend/tests/player.rules.test.ts` |
| Medium 2 | Fixed and live. Pausing stops changes too, the button stays when the database does not answer, `npm run emergency:close` |
| Medium 3 | Fixed: the sign-in lives in memory only and ends after 12 hours. Accepted: anonymous visits stay in the browser until Sign out |
| Medium 4 | Fixed. Pages continue after the last record, every page is kept, "After a flood" deletes a chosen time |
| Low 1, 3, 4, 5, 7, 8 | Fixed |
| Low 2 | The 12-hour rule is live. Open: the owner signs in once and checks the user list |
| Low 6 | Done: a GitHub ruleset forbids overwriting or deleting `main`. Workflows already use exact commits |
| Notes | Colours of the line chart, wrong "X" visits: fixed |

## Verdict

**Nobody but the owner can open the dashboard, read messages or change the website.** Every attack on that door failed, and no
code could be injected. No key, password or personal address was found in the code or its history.

**The weak point is flooding.** One anonymous request can store thousands of records. The open dashboard then uses up the free
reading quota by itself, and the Pause button disappears exactly when it is needed. This even happens slowly without an attacker,
once there are enough messages. Private data is not at risk from this; the statistics and the access to them are.

Fix High 1 and Medium 1 and 2 first. No critical finding: 1 high, 4 medium, 8 low, plus notes.

## What was tested

Local attacks ran against the Firebase emulators. The live service only received single, harmless requests that should be refused.

| Attack | Expected | Result |
| --- | --- | --- |
| Open the dashboard data as 31 different strangers (no account, unverified, other provider, look-alike address, path tricks), 25 reads and 13 changes | refused | all refused |
| Find out who the administrator is from error codes | no difference | no difference |
| Owner adds administrators, rewrites messages, edits the diary | refused | refused |
| About 115 false player records: wrong or extra fields, 1 MB texts, false times, other people's visits and plays, going backwards, deleting; plus 89 wrong types | refused | refused |
| Put code into names or messages | shown as text | shown as text; no `innerHTML` or `eval` in the source |
| Thousands of records in one request | refused | **accepted: Medium 1** |
| Open dashboard during a flood | keeps working | **fails: High 1, Medium 2, Medium 4** |
| Change older plays while counting is paused | refused | **accepted: Medium 2** |
| Take over the owner's session from another page of the same address | nothing found | **session found: Medium 3** |
| Live: read messages without an account, send a false visit | refused | 403, 403 |
| Live: use the web key from another place, or for Gemini | refused | 403, 403 |
| Live: private files (`.env.local`, `.git/config`, `firebase.json`) | not there | 404 |
| A real visit with names in the link | no names sent | no names, no cookies, only the Google database contacted |
| `npm audit`, `npm run check:secrets`, git history, traces in 72 pictures and models | clean | clean |
| Repository: 7 pinned GitHub Actions, workflow rights, scanning | correct | correct |

## High

### High 1. A message flood, or just an open dashboard, uses up the free day

Where: `admin/data/year-store.ts:80`, `admin/dashboard/office-page.ts:113`, `admin/feedback/messages.ts:67`

Every 60 seconds the visible Overview reads **all** messages again. The free plan allows 50 000 reads a day.

- Attack: one request with 1000 messages. Measured: each refresh then reads 2000 records, so the day is used up in 25 minutes.
- No attack: 35 normal messages cost about 40 reads a minute, the whole day after about 21 hours open. With 200 messages it
  would take about 4 hours (calculated).
- With the quota gone (simulated), the dashboard says "Could not load". After a reload the owner cannot get in.
  New visits are probably not counted either, because the rules must read too (expected, not proven).
- Messages were also listed twice (2000 entries for 1000 messages), and can only be deleted one by one.

Fix: keep messages in memory and ask only for newer ones; combine them with the existing `merge`; load at most the newest 500;
show them in pages; add "Delete all shown"; refresh every 5 minutes. Tested with the reading fix of Medium 4: 3000 messages cost
3000 reads once, and the next refresh cost 0.

## Medium

### Medium 1. One anonymous request can store thousands of records

Where: `backend/policies/firestore.rules:79-81, 87-97, 99-104, 111-122`

Accepted in one request: 5000 visits (2.6 MB), 5000 messages without any visit, changes to 500 existing plays. About four such
requests fill the 20 000 writes of a day. "The limits keep it small" (`documentation/technical/SECURITY.md:29`) is not correct.

Fix: Google allows 20 look-ups per request, so one extra look-up per record limits the size of a request:

```
function isNew(year, id) {
  return !exists(/databases/$(database)/documents/editions/$(year)/refused/$(id));
}
// sessions create: && isNew(year, sid)
// plays create:    && isNew(year, pid)
// plays update:    && isNew(year, pid) && edition(year).open == true
// comments create: && isNew(year, cid)
```

- Tested on a copy of the rules: at most 19 records fit in a request, 20 or more are refused and nothing is stored. A normal
  visit, offline play (1 visit and up to 18 games together), messages and guest messages still work.
- The line in **plays update** matters: without it, one request could still change 500 plays.
- `refused` must stay an empty collection with another path than the record. Looking up the record's own path did not help.
- Cost: one more read per new record, two per change.
- This makes a flood about 250 times more work (over 1000 requests instead of 4), not impossible. App Check is the stronger wall.

### Medium 2. The emergency brake fails when it is needed

Where: `admin/dashboard/safekeeping.ts:33-43`, `backend/policies/firestore.rules:99-104`

- With the quota used up, "Data and safety" shows "This could not be checked." and **no Pause button**.
- While paused, plays younger than six hours can still be changed (tested: accepted).

Fix: the `open` check above (tested: refused while paused). Show the Pause button also when the check fails. Prepare a second rules
file that lets the owner read and delete but accepts nothing from players, with a command such as `npm run emergency:close`. It does
not need the dashboard (not tested). Put it first in "If something looks wrong", `SECURITY.md:36`.

### Medium 3. The dashboard shares its web address with the owner's other GitHub Pages sites

Where: `admin/data/connection.ts:17`, `admin/data/cache.ts:5`

For a browser, all sites under `hasanradi93.github.io` (seven others) are one place. Tested locally with two pages of one address:

- After sign-in, another page in the **same tab** could read the owner's session. Used from another program, it opened the private
  messages. A new tab did not find it.
- If the dashboard is closed without "Sign out", its stored visits and plays stay readable for those pages, in any tab.

This needs harmful code in one of those sites. None was seen on their start pages, but they were not audited.

Fix: `inMemoryPersistence` instead of `browserSessionPersistence` (sign in again after each reload; not tested), and this line in
`isAdmin()`, which ends every session after 12 hours (tested: 11 hours accepted, 13 refused):

```
&& request.auth.token.auth_time > request.time.toMillis() / 1000 - 12 * 3600
```

Also empty the cache when the dashboard opens without a signed-in owner. Later: give the dashboard its own address.

### Medium 4. After a big flood the dashboard shows wrong numbers or never finishes loading

Where: `admin/data/year-store.ts:58-60, 77-83`

- Pages continue by time. 2500 visits with the same moment: only 1000 were shown, for 2000 reads.
- Records are saved only when everything has arrived. When the quota ended during loading, 3000 records were paid for and none
  kept, so the next day starts from zero.
- "Delete old visits" only removes records older than 18 months, so a fresh flood cannot be cleaned up.

Fix: continue after the last document, `query(..., orderBy(field), startAfter(last), limit(PAGE))` (tested: 2500 shown, 2500 reads);
save after every page; add "delete everything between two times".

## Low

### Low 1. Accounts of refused strangers stay in the project

`admin/authentication/sign-in.ts:24`. A stranger who tries Google sign-in is only signed out. Address, name and photo stay in the
Firebase user list, although `privacy/index.html:30` says no e-mail address is saved. Fix: `await user.delete()` instead of
`signOut` for refused accounts, and `signOut` if that fails (the local sign-in service accepted the deletion).
With the 12-hour rule an old owner session is "refused" too: ask for a new sign-in there. The owner keeps access.

### Low 2. Account taken over before the owner's first sign-in (UNPROVEN on the real service)

In the local sign-in service a stranger changed the address of an own account to the administrator's. After the owner's first
sign-in, the stranger's old session could read messages. If the owner had signed in before, it was refused. Google documents that
newer projects block such address changes. Fix: sign in once on the live dashboard, check that Firebase → Authentication → Users
shows only the owner, keep "Email enumeration protection" on, and add the 12-hour rule.

### Low 3. Records marked `qa` are invisible

`admin/analytics/slice.ts:24`, `admin/data/records.ts:51`. A flood with visitor numbers that start with `qa` uses the quota, but the
dashboard shows 0 of 5000. Fix: show "5000 test visits hidden" next to the checkbox.

### Low 4. Formulas in exported files (UNPROVEN in Excel)

`admin/data/csv.ts:2`. `=1+1` is neutralised. Not neutralised: a line break or space before `=`, the wide sign `＝`, and
`hello;=1+1;`, which matters where Excel separates with `;`. Fix: also test after spaces, line breaks, tabs and `;`, include the wide
signs, and replace `;` in visitor text.

### Low 5. The test job downloads a program without a fixed version

`backend/tests/run-rules-tests.mjs:7`, `testing/office/run-office-tests.mjs:8`, `testing/office/start-local-office.mjs:7` use
`firebase-tools@15`, although `SECURITY.md:17` promises exact versions. The job has read-only rights and no secrets.
Fix: write the full version, for example `firebase-tools@15.25.1`.

### Low 6. The `main` branch is not protected

Whoever gets the owner's GitHub session can rewrite the history and publish. Fix: a GitHub ruleset for `main` that blocks force
pushes and deletion; Settings → Actions: require actions pinned to a full commit.

### Low 7. The diary is not complete proof

`admin/data/office.ts:30-32, 44-51, 55-58`. The page writes the diary after the action. With the owner's session a play was deleted
without an entry. `SECURITY.md:37` says every change is listed. Fix the sentence: "changes made with the dashboard are listed;
someone with a stolen session could avoid it".

### Low 8. The privacy page is slightly incomplete

`privacy/index.html:18-26, 40`. Missing: the time of a visit, the number of visits, the operating system. Deletion after 18 months
is a button the owner must press, not automatic. Names leave the device inside the link when the player shares it with WhatsApp or
others. Fix: add these to the text, and put a yearly reminder for the clean-up in the calendar.

## Notes, not security holes

- The strict policy of the live dashboard page blocks `setAttribute('style', …)` (measured). `admin/components/line-chart.ts:56, 81-83`
  uses it, so the lines probably have no colour in production; the office tests run without the policy. Fix: `element.style.setProperty`.
- `shared/analytics/environment.ts:39`: `t\.co` and `x\.com` also match pinterest.com, reddit.com and netflix.com, which are then
  counted as "X" (from reading the code). Fix: `/(^|\.)(t\.co|x\.com)$|twitter/i`.
- `tools/quality/check-secrets.mjs:16` only knows addresses ending in .com, .org, .net, .tech and .io.
- One invented play can add 100 false "shares". A player can rewrite the own finished play for six hours.
- The open CodeQL alert at `testing/live/visit.mjs:12` is in a test script and harmless.

## Not tested, and limits of this review

- How the real database behaves when the quota ends, and real floods. The quota end was simulated.
- Whether the rules running at Google are the same as the file in the repository.
- The real sign-in settings and user list, and whether the owner has already signed in.
- Excel itself, `npm audit signatures` (never finished), the owner's other websites, and games still being edited.
- Even with all fixes, about 2500 hostile requests could use up the 50 000 reads of a day (calculated), because refused requests are
  charged for look-ups too. Only App Check makes that clearly harder.

Sources: [quotas](https://firebase.google.com/docs/firestore/quotas), [what counts as a read](https://firebase.google.com/docs/firestore/pricing),
[address protection](https://docs.cloud.google.com/identity-platform/docs/admin/email-enumeration-protection), [sessions](https://firebase.google.com/docs/auth/admin/manage-sessions)
