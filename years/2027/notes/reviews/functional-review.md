# Functional review, 31 December 2026

Independent test of the finished website, by somebody who did not build it. The question was: what breaks for real players?
Nothing in the product was changed. The findings describe the state **before** any fixes.

## What was done (31 December 2026, by the author of the code)

The reviewer has not looked at the fixes. They were checked by the tests named here and by playing.

| Finding | State |
| --- | --- |
| High 1 | Fixed. "From" is the person who got the letter, "To" is empty. The received card keeps its names. Test: `testing/e2e/troubles.spec.ts` |
| High 2 | Fixed. After four seconds the card comes without the picture, with a painted night sky. Test: `troubles.spec.ts` |
| High 3 | Fixed. The ticket stays, says that there is no connection, and offers "Try again". Tests: `troubles.spec.ts`, `boarding.test.ts` |
| High 4 | Fixed with `tools/publishing/`: files of earlier versions stay online for three days. The loading text offers "Try again" after twelve seconds |
| Medium 1 | Fixed. A game is only marked when the website answers and the game still fails twice |
| Medium 2 | Fixed. The running game is never the next surprise. Test: `troubles.spec.ts` |
| Medium 3 | Fixed. One sound button in the same corner from the letter to the card. Test: `troubles.spec.ts` |
| Low 1 | Fixed. The view stops at the edge of the picture |
| Low 2 | Fixed. "Just a moment…" after a third of a second, and a sentence about the slow connection after eight seconds |
| Low 3 | Fixed. Help closes and its button disappears when a game has ended |
| Low 4 | Fixed. The link appears as text, already selected |
| Low 5 | Fixed. The sixth message gets a friendly thank-you, also when the fifth is still on its way. Tests: `troubles.spec.ts`, `tracker.test.ts` |
| Low 6 | Fixed. The page opens again for the new letter. Test: `troubles.spec.ts` |
| Low 7 | Fixed. Letter and card use the same rule; brackets, flags and skin colours are allowed |
| Low 8 | Fixed. The picture is painted with the names at the moment of sending |
| Low 9 | Fixed. Old browsers get a simple full-screen view |
| Notes | Browsers inside Android apps now show the card to press and hold; "on its way to your downloads" instead of "saved"; the sound button says "pressed" when the sound is on. Open: a try with real phones |

## Verdict

**All five games can be played to the wish.** They also survive wrong taps, five fingers at once, doing nothing, turning the phone,
answering a message in the middle, and missing sound or statistics. No game crashed. Every address works, and the data for the link previews is right.

**The weak points are around the games, not in them:**

1. Somebody who receives a personal letter and sends it on, sends it with the wrong names.
2. A lost picture or a lost connection can leave the player on a screen without any way out.
3. Every new version that is published breaks the site for people who are playing at that moment.

No finding is Critical. Four are High, three are Medium, nine are Low.

## What was tested, and how

- Chrome on Windows with real touches, mouse and keys, in the sizes phone 390 x 760, iPhone 390 x 664, small phone 320 x 568, phone on
  its side, tablet 820 x 1180 and computer 1440 x 900. About 90 short visits. Statistics were answered by the test tool, so
  nothing reached the real database.
- Two places: the build of version 921c187 on this computer, and the published site. At the start both were the same page, and
  the songs (.mp3) were there. **The published site was replaced at least twice during the test.** Only the results marked "published"
  come from there.
- Low speed, no connection, blocked files, old browsers and in-app browsers were **imitated**, not tried on real phones.
- The computer was busy with other work. No finding below depends on speed, except where it says so.

## What was not tested

- **Real phones.** No real iPhone, no real Android phone, no real WhatsApp or Instagram window. Only their names (user agents) and missing
  functions were imitated.
- **Safari and Firefox.** They are not installed here. GitHub tests them.
- **Whether sound may start** after the first tap. The test browser allows sound always, so this rule was not checked.
- Sending a real message through WhatsApp, Telegram, Facebook, X or e-mail. The addresses were read, not opened.
- How the preview looks inside a chat. The tags, the pictures and their size were checked.
- "Back" with the page kept in memory, as phones do it. The test tool switches this off.
- The dashboard behind the sign-in, and real delivery of reactions and messages.
- How the wishes sound to native speakers. Only simple English and typing mistakes were checked.

**Check again after the newest changes:** slow taps now count up to 1.2 seconds, 3D sharpness ignores the first 3 seconds, and there is a new
shared helper for graphics. The tests with wild tapping, turning the phone and lost graphics ran on the older build.

## High

### High 1. A letter that is sent on carries the wrong names

Where: `shared/components/share-sheet.ts:35`, `shared/experience/experience.ts:36`

1. Open `/2027/#to=Mama&from=Karim`. This is what Mama gets from Karim.
2. Play, then press "Send it to someone".
3. The fields are already filled: To "Mama", From "Karim". Press "Send on WhatsApp".

What happened: the message says "**Mama**, I have a little New Year surprise for you", and the link opens a letter for Mama from Karim.
Mama is sending this to somebody else.

Should be: "To" is empty and "From" is Mama, or both are empty. Names that the player typed should stay.

How often: 2 of 2 tries with different names, on phone and computer, also published. The names stay in the fields for the next game too.
This is the main way the surprise travels, so it can reach many people.

### High 2. The wish never comes when the picture of the game cannot be loaded

Where: `shared/experience/greeting.ts:36`, called in `shared/experience/experience.ts:81`

1. Block the picture of the game (`art-….webp`), as a lost connection does.
2. Play, or press Help and "Just show me my wish".

What happened: the fireworks end, and the game picture stays. No wish, no message, for as long as the test waited (15 to 20 seconds).
Help still opens, but "Open another letter" and "Just show me my wish" do nothing. When the pictures worked again, it still
did not continue. Only a refresh helps.

Should be: the card appears without the picture, or a message with a "Try again" button.

How often: 3 of 3, in three different games, on phone and computer, also published. The same happens when the picture never answers.
Normally the picture is already there from the ticket, so this needs a bad connection.

### High 3. An empty screen when the connection is lost on the ticket

Where: `shared/experience/experience.ts:91` to `93`

1. Open the letter. Lose the connection before a game is loaded.
2. Press Play. Another ticket appears, with "That game could not start here, so this is another surprise."
3. Press Play on each new ticket.

What happened: after the fifth ticket, a short note says "Please check your connection and open the link again." It disappears after a
few seconds. Then there is only the blurred village. No button, no text.

Should be: the last ticket stays, with the note and a "Try again" button. The first note should also name the real reason: it says that
the game cannot start "here", but the connection is the problem.

How often: 2 of 2, on phone and computer, on the build on this computer. The cause is clear in the code.

### High 4. Publishing a new version breaks the site for people who are playing

Where: `.github/workflows/publish.yml:74` (only the newest files are uploaded)

Every version has files with new names, and the old files are deleted at once. Browsers may keep the old page for 10 minutes.
**Seen on the published site today:** the main file and the game files of the version that was live at the start answered "404, not found"
about one hour later.

What a player sees (imitated with the same 404 answers):

- He opens the link again within those 10 minutes: "Your letter is on its way…" and nothing more. Waited 8 seconds, 2 of 2, on phone and computer.
- He has the page open: games that are not loaded yet "could not start", and in the end High 3 can follow.

Should be: keep the files of the last versions when publishing. **Until then: do not publish while people are playing tonight**, or
as rarely as possible. A page that cannot load its main file could also refresh itself once.

## Medium

### Medium 1. A short break in the connection removes games for the whole visit

Where: `shared/experience/surprises.ts:35`

A game that could not load is marked as broken and never offered as a surprise again, also when the connection is back.

What happened: after a short break, the next six letters were only two games in turn (Secret Winter Box, Song of the Stars). In two more
visits, published, one game was missing in one of them, and none in the other. A refresh repairs it.

Should be: forget the mark when the connection is back. Only games that this device cannot draw should stay out.

### Medium 2. "Open another letter" in the Help window can bring the same game

Where: `shared/experience/experience.ts:80` and `134`

Press Help in a game, then "Open another letter". The new letter should be another game. In 48 presses the **same** game came 8 times.
The code avoids the last *finished* game, not the one that is running. From the wish page it works correctly.

### Medium 3. No sound button on the letter, the ticket and the wish page

Where: the button exists only in the game, `shared/components/hud.ts:41`

Music plays from the seal until the end, and on the wish page it is loudest (measured). Someone in a quiet room can only switch it off during
a game. The switch itself works and is remembered after a refresh. 2 of 2, also published.

Partly taste, but for a link that is opened at midnight next to sleeping children it matters.

## Low

| | What happens | Where |
| --- | --- | --- |
| Low 1 | **Orange strip under the village.** In "Who Hid the New Year?", drag up a little: an orange strip shows below the snow until the finger leaves. About 32 points high on the phone. Phone (also published), tablet and computer, every time. The picture ends there | `years/2027/games/find-missing-year/player/camera.ts:11` |
| Low 2 | **Play looks dead on a slow connection.** At 400 kbit/s Play turns pale for 16 to 19 seconds, and nothing says that the game is loading. At 1500 kbit/s it is 3.5 seconds. Two games tried at the low speed | `shared/experience/experience.ts`, `createTicket` |
| Low 3 | **Help stays on the screen during the fireworks.** Opened there, it covers the wish with "How to play", and its button "Open another letter" does nothing. 2 of 2 | `shared/experience/game-session.ts:44` |
| Low 4 | **"Copying is blocked here. Press and hold to copy."** There is nothing on the screen to press and hold. Show the link as text. Only where copying is forbidden | `shared/components/share-sheet.ts:56` |
| Low 5 | **The sixth message to Hassan** says "was not sent. Please try again." Trying again never helps, because five is the limit for one visit. 2 of 2, also published | `shared/components/love-sheet.ts:51`, `shared/analytics/tracker.ts:37` |
| Low 6 | **A second personal link in the same tab** still shows the first names. Only the part after "#" changes, and the page does not notice. 2 of 2, on phone and computer, also published. Chats mostly open a new tab | `shared/experience/experience.ts:36` |
| Low 7 | **Card and letter show different names.** Flags, brackets and skin colours are on the card, but the letter drops them: "👍🏽 Mum (home)" becomes "👍 Mum home" | `shared/security/sanitize.ts:5` |
| Low 8 | **A card without the new name.** Type a name and press "Send the card picture" within a third of a second: the text has the name, the picture does not. 2 of 2, also published | `shared/components/share-sheet.ts:39` |
| Low 9 | **Old phones** without the newer window function (older than about 2022): touching the card does nothing. Help and sharing do work there. 2 of 2, also published, with the function taken away in a new browser | `shared/components/wish-view.ts:61` |

## Notes, not counted as findings

- **In-app browsers.** For Instagram and Facebook the site shows the card to press and hold. WhatsApp and unknown in-app browsers get a normal download and
  "Your card is saved". Whether the file really arrives there must be tried on a real phone. If not, that sentence is wrong.
  (`shared/sharing/actions.ts:2`)
- **The Back button** leaves the website at every step, and coming back starts at the letter. The card is then gone. The stamps stay.
- **A phone turned on its side** in "Who Hid the New Year?": the sled can be half cut by the lower edge. It can still be tapped. The footprints then
  point to the side although it is already in the picture. The automatic player
  waited there for ever in 7 of 9 tries. A direct tap on the visible part did work, so this is a limit of the test player. Please try it once by hand.
- **Without fonts** (connection lost before the first wish) the card uses a plain font. It stays readable.
- **For screen readers** the sound button says "pressed" when the sound is *off*.
- A wild player finishes "Wake the Snowman" in about 25 seconds, not one minute. Taste.

## What works

| Area | Result |
| --- | --- |
| All five games to the wish, published | phone, iPhone, small, on its side and computer: 8 of 8, no message in the console |
| 14 seconds of wild tapping with up to five fingers, then playing on | 5 of 5 games |
| Doing nothing for 70 to 95 seconds | every game gives help by itself; the car even drives home alone |
| Turning five times, hiding and showing the page | 4 of 5 games finished by the automatic player; the fifth is explained in the notes. Nothing moves while hidden |
| Graphics taken away by the browser for a moment | 4 of 4 games come back |
| Less motion switched on | 5 of 5 games, on computer, tablet and small phone |
| Keyboard only | 5 of 5 games, and the focus is in the right place at every step |
| Quick double and triple taps on every main button | nothing opens twice |
| Help in the ending of a game | pauses and continues correctly |
| Storage, songs or statistics blocked | everything can be played; the progress is then kept for this visit only |
| Returning player | five visits brought five different games; all five wishes of a game come before one repeats; stamps are right |
| Names | long, Arabic, emoji and HTML are safe and readable on the saved picture; the envelope shortens very long names |
| Saved picture | opened and looked at: 1080 x 1350, correct |
| Share addresses | WhatsApp, Telegram, Facebook, X, e-mail, "More apps" and both copied links are correct, apart from High 1 |
| Sound | the switch is remembered; silent while the page is hidden, back afterwards |
| Clock | correct before midnight, at midnight and after it |
| Addresses | 15 opened and refreshed, published; wrong ones lead to a friendly page, 2028 says that its letter is still being written |
| Link previews | title, text and picture for all seven addresses; pictures 80 to 95 KB |
| Privacy page | the switch works and is remembered |
| English | simple and clear; no typing mistakes found. Only the two notes in High 3 and Low 4 do not make sense |
