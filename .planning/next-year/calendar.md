# Calendar until the next New Year's Eve

The example is 2028. Every line has a prompt in [prompts.md](prompts.md) that you can paste into Claude. Real hours of 2027: platform 1, five games 4,
database and dashboard 2, reviews and repairs 3, clip 3, order 2, all on one day and partly at the same time. Next year the platform, the
dashboard and the tests are already there.

| When | What | How long | Finished when |
| --- | --- | --- | --- |
| **2027:** first week of January | Look at the numbers and messages, store the year summary | 1 evening | The table below is filled in |
| Spring 2027 | New libraries, old automatic requests on GitHub | 1 evening | All tests are green |
| June 2027 | Is everything still online? | 10 minutes | Website, dashboard and one test visit work |
| First half of October 2027 | New libraries again, then ideas: one new world, 3 to 5 games, look, music | 2 or 3 evenings | `years/2028/notes/plans/README.md` exists |
| Second half of October 2027 | The year's folder, words, wishes, one first game | 2 evenings | `npm run dev` shows 2028 |
| November 2027 | The other games, one per week | 1 evening each, plus an evening for polish | Every game is played to the wish on five screens |
| 1 to 7 December 2027 | Reviews: security (only if `backend/` or `admin/` changed), function, look | 2 evenings | All findings are repaired |
| 8 to 20 December 2027 | **Real phones**: an old Android, an iPhone, inside WhatsApp and Instagram, with sound | 1 evening, 3 friends | A child and a grandparent have played without help |
| 21 to 27 December 2027 | Clip and stories | 2 evenings | Video, moving picture, still picture |
| 28 December 2027 | Rehearsal on GitHub with the hidden year | 1 hour | Browser tests with year 2028 are green |
| 29 or 30 December 2027 | **Publish**: `/` opens 2028 | 1 hour | [Checklist below](#the-day-of-publishing) |
| 31 December 2027 | Share. Change nothing | – | You are with your family |

## January: learn from the visitors

Dashboard: <https://hasanradi93.github.io/NewYear-Game/admin/>. Choose the year 2027.

1. Write down the numbers here, they decide what next year should be like:

   | Question | 2027 |
   | --- | --- |
   | Visitors, plays, finished games | |
   | The game that most people finished | |
   | The game that most people left, and how | |
   | How the visitors came (WhatsApp, Instagram, direct) | |
   | How many shared a card | |
   | The three nicest messages, in your own words and without names | |

2. **Data and safety → Store the year summary.** The totals stay for comparisons, also after single visits are deleted.
3. Export the visits once as CSV if you want to keep them. Keep that file on your own computer, never in this repository.
4. Delete single visits when you no longer need them. The privacy page promises 18 months at most.
5. Tick the points in [ROADMAP.md](../../ROADMAP.md).

## Spring and October: libraries

GitHub proposes new versions by itself (Dependabot). Take them together, not one by one: `npm outdated`, update, `npm run check`,
`npm run test:e2e`, `npm run test:rules`, and look at two 3D games on the screen, because three.js changes light and colours sometimes. In December
nothing is updated any more.

## Real phones before it is published

Two ways, both still untried:

1. **At home, in the same Wi-Fi.** Build with `NYG_YEAR=2028` (`npm run build`), then `npm run preview -- --host`. The computer prints an address with
   numbers; on the phone open it with `2028/?qa=1` at the end. `?qa=1` marks the visit as a test. "Copy" works a little differently there, because
   the address has no https.
2. **For friends far away.** `published: true`, but leave `currentYear` at 2027. `/2028/` then works for everybody who has the address, and `/` still
   opens 2027. The disadvantage: visitors of 2027 see a small link to 2028 at the bottom. In the middle of December that is hardly anybody.

## Before 2028 is published

- [ ] `npm run check` and `NYG_YEAR=2028 npm test` are clean (in PowerShell first `$env:NYG_YEAR = '2028'`, in a line of its own)
- [ ] `node backend/provision/provision.mjs --skip-sign-in` has added the edition 2028 to the database
- [ ] GitHub → Actions → Browser tests → Run workflow, year 2028: green in all browsers
- [ ] Every game played by a person, with sound, on a real phone
- [ ] All links and all previews looked at inside WhatsApp (send them to yourself)
- [ ] The clip shows the right year in every second

## The day of publishing

1. `currentYear = 2028` and `published: true` in `shared/configuration/editions.ts`, version `2028.0.0`.
2. Push to `main`, wait until **Check and publish** is green.
3. Open `/`, `/2028/`, `/2027/`, every game once, `/privacy/`, `/admin/` on a phone.
4. `node testing/live/visit.mjs`, then `node testing/live/records.mjs`: the visit has arrived in the database.
5. The owner plays once. Then the test visits can go, so that the dashboard starts with zero. This cannot be undone, so the owner says yes first:
   `node backend/provision/clear-visits.mjs 2028 2027-12-30T18:00` counts, and only with `--delete` it deletes. Then press **Sign out**
   in the dashboard once, because it remembers the old visits in the browser.
6. Send the link to one friend first. An hour later to everybody.

## 31 December

- The database counts about 3 000 to 4 000 visits per day for free. After that the games go on, only counting stops until 10:00 in the
  morning.
- Something is wrong? [Emergency steps](../../.memories/handover/emergency.md). The safest repair is to go back to the last good version.
- 8:00 pm, 9:30 pm and 11:00 pm were the times for the stories in 2027.
