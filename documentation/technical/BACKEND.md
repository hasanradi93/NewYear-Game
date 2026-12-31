# Backend

A free Firebase project, `newyear-game-razov` (Spark plan, no card stored, so it cannot cost money). The database is in
`europe-west1`, Belgium. There are no servers and no cloud functions: [firestore.rules](../../backend/policies/firestore.rules) decides
about every single read and write, whatever a browser sends.

## Records

```
editions/2027                  name, games (the only accepted ones), open (counting on or off)
  sessions/<random 20>         one visit: visitor, visit number, device, browser, os, lang, ref, country, at
  plays/<session>_<0-29>       one opened letter: game, how, state, ms, wish, reaction, log, at, endAt
  comments/<session>_<0-4>     one message: name, text, status, at
admins/<e-mail>                who may open the dashboard (only the owner)
audit/<id>                     the diary of the dashboard, can only grow
archives/<year>                the stored totals of a year
```

- `visitor` is a random number made by the browser. Automatic tests start with `qa`, people who asked not to be counted never
  appear, and their messages come from a new `guest…` number.
- `visit` counts the visits of one browser over **all** years. So "Came back" in the dashboard of 2028 also counts people who played in 2027.
- `state` moves only forward: `chosen`, `started`, then `completed` or `skipped`.
- `log` lists what happened and after how many milliseconds: `chosen:0 started:3415 completed:58020 share-whatsapp:63110`.

## Who may do what

| | Player | Anyone signed in | Owner |
| --- | --- | --- | --- |
| Add an own visit, play or message, in exactly the right form | yes | yes | yes |
| Read anything | no | no | yes |
| Change or delete records | own play only, forward, for 6 hours | no | yes |
| Pause counting, store summaries | no | no | yes |
| Change who is an administrator, change the diary | no | no | no, only with the Firebase console or the script |

The owner is recognised by a verified Google sign-in **and** a record in `admins`. Both are checked by the database, so knowing the
address of the dashboard or changing its code gives nothing.

## Free limits

| | Per day | Used by |
| --- | --- | --- |
| Writes | 20 000 | about 5 per visit, so 3 000 to 4 000 visits |
| Reads | 50 000 | one per record the dashboard has not seen yet; it remembers the others |
| Storage | 1 GB in total | about 2 KB per visit |

When the daily limit is reached, the database refuses new records until 10:00 Beirut time. Games, cards and sharing do not notice.
If a year becomes much bigger, the pay-as-you-go plan charges a small amount per 100 000 extra writes (see Google's
current price list). That is a decision for the owner; nothing here switches it on.

## Set up again, or for another project

```bash
npm install -g firebase-tools
firebase login
firebase projects:create my-project          # then put its name in .firebaserc and shared/configuration/backend.ts
firebase apps:create WEB "New Year"
firebase deploy --only firestore             # database, rules, indexes
node backend/provision/provision.mjs --admin you@example.com
```

The [script](../../backend/provision/provision.mjs) switches on Google sign-in, allows only our website, limits the web key to our website
and to five Google services, and stores the editions and the owner. It uses the session of the Firebase tool. There is no key file.

## Everyday work

| Task | How |
| --- | --- |
| Change the rules | Edit, `npm run test:rules` (needs Java), then `firebase deploy --only firestore` |
| A new year, or a new game in a year | `node backend/provision/provision.mjs --skip-sign-in` adds it to the list of games that the database accepts |
| Another owner account | `node backend/provision/provision.mjs --admin new@example.com --skip-sign-in`, then delete the old record in `admins` in the [console](https://console.firebase.google.com/project/newyear-game-razov/firestore) |
| Someone floods the statistics | Dashboard → Data and safety → **Pause counting** |
| Delete the test visits before a year starts (only with the owner's yes, it cannot be undone) | `node backend/provision/clear-visits.mjs 2028 2027-12-30T18:00` counts, with `--delete` it deletes |
| Work on the dashboard without real data | `npm run office:local`, then open the printed address |
| Is counting still working? | `node testing/live/visit.mjs magical-wish`, then `node testing/live/records.mjs` |

## Why there is no `functions` folder

Cloud functions need the paid plan. Validation, limits and permissions are in the rules, and the dashboard calculates its numbers
in the owner's browser. If one day a job has to run by itself (for example a yearly clean-up), it belongs in `backend/functions/`.
