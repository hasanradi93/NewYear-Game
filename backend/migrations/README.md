# Changes of the record format

Firestore has no tables to migrate. Instead, every player record carries its version in the field `v`, and the rules say which
version they accept. Write each change down here, newest first.

| `v` | Since | What the records look like |
| --- | --- | --- |
| 1 | 2027 edition | `sessions`, `plays` and `comments` as described in [BACKEND.md](../../documentation/technical/BACKEND.md#records) |

## How to change the format

1. Add the new field to `backend/policies/firestore.rules` and accept both versions: `data.v in [1, 2]`. Players may still have an
   old page open for hours.
2. Extend the tests in `backend/tests/` and run `npm run test:rules`.
3. Send the rules first: `firebase deploy --only firestore`. Then change `shared/analytics/tracker.ts` and publish the website.
4. Teach the dashboard (`admin/data/year-store.ts`) to read both versions. Records of earlier years are never rewritten.
5. Remove the old version from the rules a week later.
