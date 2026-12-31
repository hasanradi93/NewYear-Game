# Roadmap

[x] done and checked · [~] works, something is still open · [ ] not started

Last change: 31 December 2026. Details of the current state: [STATUS.md](years/2027/notes/status/STATUS.md)

## 1. Foundation

- [x] One repository, folder structure, one folder per year in `years/` with everything of that year
- [x] Rules checked by the computer: 200 lines per file, no secrets, strict types
- [x] Art direction: The Winter Post
- [x] Shared parts: letter, ticket, help, pause, fireworks, card, sharing, sound, statistics
- [x] Real pages for every link, previews for WhatsApp and others

## 2. The 2027 edition

- [x] Home Before Midnight
- [x] Wake the Snowman
- [x] Who Hid the New Year?
- [x] The Secret Winter Box
- [x] The Song of the Stars
- [x] 25 wishes
- [x] Music for the letter and every game, sound effects
- [x] Surprise link that brings new games first, and one link for every game

## 3. Database and dashboard

- [x] Free Firebase project, rules that check every record
- [x] Anonymous visits, plays, reactions, private messages
- [x] Google sign-in for one owner
- [x] Filters, charts, games, visitors, messages, year comparison, exports, clean-up, diary
- [x] The owner opened the dashboard with the real account
- [ ] Optional: Firebase App Check, for even better protection against robots

## 4. Quality

- [x] Unit tests, database rule tests, browser tests in Chrome, Firefox and Safari's engine
- [x] Automatic accessibility checks
- [x] Independent review: does everything work? All findings fixed
- [x] Independent review: look and feel. All findings fixed, some matters of taste left open
- [x] Independent review: security. All findings fixed
- [ ] The owner looks once at the user list in the Firebase console: nobody else may be there
- [x] Speed measurements on the published website, with a slowed-down processor and connection
- [ ] Try it with a real iPhone and a real Android phone, inside WhatsApp and Instagram

## 5. Publishing

- [x] Public repository, automatic checks and publishing with every push
- [x] <https://hasanradi93.github.io/NewYear-Game/>
- [x] Three stories for the evening as video, animated picture and still picture ([guide](years/2027/marketing/README.md))
- [x] A new version never takes files away from people who are playing
- [x] The front door adds the year to its address, so copied links last
- [ ] Address `razov.tech` (only when the owner says so)
- [x] Everything for a new computer and a new Claude is in the repository: `CLAUDE.md`, `.planning/`, `.memories/handover/`, `npm run setup`

## 6. After New Year's Eve

What happens in which month, with lists: [calendar](.planning/next-year/calendar.md).

- [ ] January: look at the numbers together, store the year summary, note what people liked
- [ ] January: delete single visits of 2027 when they are no longer needed (dashboard, Data and safety)
- [ ] Spring: update libraries, close old Dependabot requests

## 7. Edition 2028

- [x] Tried out with a small 2028, one year early: [nothing in the common folders has to move](.planning/history/trial-of-2028.md)
- [ ] October: ideas, new look
- [ ] November: games, following [the guide](documentation/guides/ADD-A-NEW-YEAR.md)
- [ ] December, second week: tests with real phones
- [ ] 27 December: clip
- [ ] 30 December: `/` opens 2028

Ideas for later: [ideas](.planning/next-year/ideas.md).
