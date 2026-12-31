# Design review, 31 December 2026

Independent review of look, use and game feel. The reviewer did not build the website and changed no code.
The findings describe the finished build on the test address (port 5271) this afternoon. The source has moved on since then.
Line numbers are from the source at the time of writing.

## What was done (31 December 2026, by the author of the code)

The reviewer has not looked at the fixes. They were compared in new pictures of all scenes.

| Finding | State |
| --- | --- |
| High 1 | Fixed as suggested: 3.8 seconds of happy end, a tap brings the card sooner, early rockets, the game fades behind the card, late bursts |
| High 2 | Fixed as suggested: the view follows the thief and comes back, a sliding hand in the hint, earlier help, larger and darker footprints |
| Medium 1 | Fixed. The sheet of paper unfolds into the ticket while the envelope sinks away. The old card fades before the next ticket |
| Medium 2 | Fixed. One sound button from the letter to the card, remembered |
| Medium 3 | Fixed. Full strength with a close dark shadow, larger on the card, and "Made with love" directly under the card |
| Medium 4 | Fixed. Shorter sentence with a name, long names smaller and on two lines, dark glow behind the clock, the golden year stays free |
| Medium 5 | Fixed. The hint stands beside the box, the box is larger, the golden number stands in front of the blue lid |
| Medium 6 | Fixed. A small live card beside the names, and the new sentence |
| Low 1 to 13 | Fixed. The three wishes have new texts and new ids: `star-6`, `box-6`, `year-6` |
| Matters of taste | Done: words for people with a mouse, shorter chat title. Not done: a new envelope before each ticket, the card flying out of the gift, snow on the buttons of the paper pages |

## Verdict

**This is a beautiful, warm and surprising gift, and it already feels premium.** The pictures, the letter, the card and the chat
previews are the strongest parts. The five games are really different from each other, and nobody can lose.

**The weak point is the seams between the scenes.** The fireworks start too late and nobody sees them. The happy end of each game
is cut away. The letter disappears before the ticket comes. These are short moments, but they are the moments people remember.
They all come from one file and are small to repair.

2 high, 6 medium and 13 low findings, plus matters of taste.

| Part | Verdict |
| --- | --- |
| Letter, seal, ticket | Clear and inviting in two seconds, also on a slow connection. One hard cut after the seal |
| Home Before Midnight | The most complete game: story, changing light, a village, northern lights, a real arrival. About 75 seconds for everybody |
| Wake the Snowman | The funniest. Every find changes his face. Shows by itself what to do after 3 seconds. The shortest: 25 to 45 seconds |
| Who Hid the New Year? | The loveliest world and the best finale, with its own fireworks. On a phone it does not show that you can look sideways |
| The Secret Winter Box | A real little puzzle with a clear reward. 35 to 60 seconds. Small on a phone held sideways |
| The Song of the Stars | The most magical. The best climax of all: the bird writes 2027. 55 to 80 seconds |
| Card and sharing | The card makes people want to send it. Good order of buttons |
| Privacy page, lost page, closed office page | Same family, warm words. One small layout fault |

## What was looked at

- Every game was played to the end on a phone (390 x 760) with pictures during play, and watched for 25 seconds without touching it.
- Four games were also played by a "newcomer" who taps the wrong places. In every case something friendly happened.
- The last seconds of all five games and the opening of the letter were filmed picture by picture, on the phone size only.
- Other screens, by game (P played to the end, W watched for 25 seconds):

| | Small phone 320 x 568 | Phone sideways 844 x 390 | Tablet 820 x 1180 | Computer 1440 x 900 |
| --- | --- | --- | --- | --- |
| Home Before Midnight | not looked at | W | P | not looked at |
| Wake the Snowman | P | W | not looked at | P |
| Who Hid the New Year? | P | W | not looked at | P |
| The Secret Winter Box | P | P, W | not looked at | not looked at |
| The Song of the Stars | not looked at | W | P | not looked at |

- The letter with and without names on phone, iPhone size, phone sideways and computer. On the tablet only without names, on the small
  phone only with long names.
- The card, the share note and the message note on small phone, phone, phone sideways and tablet.
- Slow connections: about 3 Mbit/s and 0.7 Mbit/s with a four times slower processor. The letter was there after 1.7 and 2.7 seconds.
- Contrast was measured in the pictures. 4.5 is the usual minimum for small text, 3 for large text. Shadows behind letters are not
  counted, so the real impression is a little better than the number.

## What could not be judged

- **Sound.** Pictures have no sound. Music, effects, loudness and timing need a person with ears.
- **Real phones.** All sizes were emulated in Chrome. Not seen: Safari, the browsers inside WhatsApp and Instagram, phones with a
  notch (the safe areas are always zero here), real smoothness and heat.
- **Real newcomers.** The times are estimates from test players with long thinking pauses.
- **Slow taps.** All taps were short. The new rule for long presses (up to 1.2 seconds) is not in the build that was tested.
- **iPhone size:** only the letter was looked at, no game and no card.
- **All fields marked "not looked at" in the table above.** Nothing is known about those games on those screens.
- Not looked at: the published website, pausing or leaving during a game, rotating the phone during a game, playing a whole game with the keyboard, the light version for weak phones,
  the page after all five letters are opened, and what the apps show after pressing a share button.
- Reduced motion: only the letter, the start of Who Hid the New Year? and the end of Wake the Snowman.
- The lost page was opened directly as a file. Its text for future years was not seen.
- This computer was busy. Speed and dropped pictures were not judged.

## High

### High 1. Nobody sees the fireworks, and the happy end is cut away

Where: the end of all five games. Filmed on the phone; the same code runs on every screen. `shared/experience/experience.ts:110`, `:120`, `:128`, `shared/animations/fireworks.ts:58`

What is seen: a rocket needs about 1.6 seconds to climb and burst. The card also comes after 1.6 seconds, so the first burst happens
behind it. On the phone and on the computer only faint sparks show beside the card. In the same moment the game vanishes from one picture to the next, and
an empty, blurred village stands there for about a quarter of a second. Only Who Hid the New Year? has a visible firework, its own.

Why it hurts: this is the reward. The player has just woken the snowman or come home, and the scene is gone before the smile is over.
In Home Before Midnight the gift bursts into confetti only 1.4 seconds before the cut.

Suggestion:

- Wait 3.8 seconds instead of 1.5 before the card comes. Let a tap anywhere bring it sooner.
- Start the first two rockets at half height, so the first burst comes after 0.4 to 0.6 seconds.
- Keep the game alive behind the card, let the dark background fade in over 0.7 seconds, and only then remove the game.
- Let two or three late bursts appear above the dark background, beside and behind the card.
- Who Hid the New Year? already has fireworks. Start the shared ones about one second later there.
- With reduced motion the card comes after only 0.3 seconds (seen in Wake the Snowman). Give the happy last picture 1.5 seconds there too.

### High 2. Who Hid the New Year? does not show that the village goes on to the sides

Where: phone held upright, first 20 seconds. `years/2027/games/find-missing-year/story/story.ts:110-114`, `story/help.ts:8`

What is seen: one clock tower in the middle of the screen. The hint says "Look around. Where are 2, 0, 2 and 7?", but it does not say
how. No arrow, no hand, no movement of the view. After 25 seconds without touching, and also after seven taps, the view was still the
same and none of the numbers was on the screen. "Follow the little footprints" comes after 20 seconds, and the footprints are tiny.
The ticket does show a sliding hand, but it is gone after pressing Play. On a phone held sideways and on a computer the problem is much
smaller, because a number is already visible. The tablet was not looked at.

Why it hurts: a grandmother or a child who does not read English taps the tower, the door and the bell, enjoys it for a moment and
then thinks the game is stuck. This is the only one of the five games where that can happen.

Suggestion:

- After the last mouse runs away, let the view follow it to the side by about half a screen and come back, 1.8 seconds in all.
- If nobody has dragged after 3 seconds, show the hand from the ticket sliding once across the lower part. Repeat after 8 seconds.
- Change the hint to "Slide to look around. Find 2, 0, 2 and 7."
- Send the first helping mouse after 6 seconds instead of 10. Make the footprints about twice as large and darker.

## Medium

### Medium 1. The letter never becomes the ticket

Where: right after breaking the seal, and again after "Open another letter". Filmed on the phone. `experience.ts:157` and `:136`

What is seen: the seal breaks beautifully, the flap opens, a white sheet slides half out. Then envelope, sheet and words disappear in
one picture. The village stands empty for a moment (up to a quarter of a second here), and the ticket flies in from below. The same
hard cut happens between the card and the next ticket. The line "Tap the seal to open" stays until the cut, long after the tap.

Why it hurts: everybody sees it. The magic of "what is in my letter?" breaks exactly when the answer comes.

Suggestion: show the ticket first and remove the envelope 0.45 seconds later while it sinks and fades. Let the ticket start at the
place of the white sheet, so that it seems to come out of the envelope. Fade the prompt when the seal breaks. Let the old card slide
up or fade for 0.3 seconds before the next ticket.

### Medium 2. The music cannot be switched off on the letter, the ticket and the card

Where: all screens. The sound button belongs to the game only, `shared/components/hud.ts:41`

What is seen: no sound button on the ticket and none on the card, checked in the page. The code starts music on both.

Why it hurts: people open this tonight at a party table, in bed or beside a sleeping child. If they want silence, they close the page,
also on the card, where they should be sharing.

Suggestion: keep the round sound button in the upper right corner from the moment the seal is broken until the end, always in the
same place, and remember the choice.

### Medium 3. The credits are nearly invisible

Where: "RAZOV.tech Solutions" during play, "Made with love by Hassan Radi" on the card page. `shared/styles/welcome.css:93`,
`shared/sharing/card-painter.ts:150-153`

What is seen: measured contrast of the studio name on a phone: 1.0 on the snow of Wake the Snowman (it can only be guessed), 1.6 in
Home Before Midnight, 1.7 in Who Hid the New Year?, 2.3 in The Song of the Stars. Only the Winter Box is fine with 5.9.
On the card page, "Made with love" is about 9 pixels high on a phone inside the card. The larger line is below the edge of the
screen on phones and on a computer, and the computer shows no scroll bar (`shared/styles/wish.css:7`).

Why it hurts: the owner asked for both, and most people will see neither.

Suggestion: in games, use full strength and a soft dark shadow close to the letters, or dark ink on snow. On the card, raise the
signature from 29 to 38 and the studio from 25 to 30. The free space at the bottom left is large enough. On the page, move "Made
with love" above the stamps, or directly under the card.

### Medium 4. The letter is crowded on small phones with a name, and on a phone held sideways

Where: `shared/styles/welcome.css:27` and `:101-121`, `shared/styles/envelope.css:77`

What is seen: at 320 x 568 with a long name the headline has five lines. It covers the golden 2027, and the clock stands in front of the
bright houses (contrast 1.9). The envelope says "For Grandmother A...". On a phone held sideways the headline also runs over the
2027. With ordinary names on a normal phone the letter is lovely, although the clock has only 2.7.

Why it hurts: the personal letter is the best idea of the product, and a cut name feels less personal.

Suggestion: on screens under 360 wide or 600 high, use a shorter sentence after the name ("a surprise is waiting") and a smaller size.
Let the name on the envelope shrink from 1.45 to 1.05 rem before it is cut, and allow two lines. Sideways, move the background so that
the 2027 stands between words and envelope, or leave the clock out. Put a soft dark glow behind the clock everywhere.

### Medium 5. On a phone held sideways the Winter Box is small and its hint covers tiles

Where: first garden, 844 x 390. `years/2027/games/secret-winter-box/story/story.ts:113`

What is seen: the box uses about a third of the width. The hint covers the lower edge of the bottom row, where the fox sits, during the
first 10 seconds. At the end the golden 2027 floats over glowing yellow tiles and is hard to read. The second garden is fine.

Why it hurts: the player should see the start of the road and gets a note on top of it.

Suggestion: put the hint beside the box on low screens, crop the picture in the lid more and draw the box about 20 percent larger.
Let the tiles become darker, or the number rise higher, in the finale.

### Medium 6. Names in the share note give no sign that they work

Where: "Send it to someone", phone. `shared/components/share-sheet.ts`

What is seen: the names are painted on the card, but the note covers the card. The text says "Add names and the letter opens just for
them", not that the picture changes too. On the small phone the last options (Email, More apps) are below the edge.

Why it hurts: the nicest feature stays a secret, and people skip the fields.

Suggestion: show a small live card (about 90 pixels wide) beside the two fields. Say "Add names. They appear on the letter and on the
card."

## Low

1. **The close button is squeezed.** When the title has two lines, the round button becomes an egg: 43 x 48 on a phone, 34 x 48 on the
   small phone. Fix: `flex: none` for `.sheet__head .round-button`.
2. **The short confirmation has no visible box on the card page.** "Wish copied" is a dark note on a dark background (contrast 1.0), so
   only white words float over the buttons. Fix: use the paper look of the hints. `shared/styles/sheet.css:155`
3. **The hint in Home Before Midnight goes too early.** It shows for 4 seconds, but the car film takes about 2.4 to 3 of them. Steering
   starts and the hint leaves a second later. Fix: show it when steering begins, for 5 seconds or until the first slide.
   `years/2027/games/winter-road-trip/index.ts:83`
4. **Card and letter are small on a tablet.** The card is 368 wide on an 820 wide screen, the envelope 336. The lower part stays empty,
   and the studio name stands in the middle of the height instead of the bottom. Fix: up to 30 rem for the card and 27 rem for the
   envelope on high screens, and push the last lines down. `shared/styles/wish.css:24`, `envelope.css:3`
5. **The last lines of the card page are hidden on a computer.** At 1440 x 900 the stamps are cut and nothing shows that the page goes
   on. Fix: card on the left and buttons on the right, as on a phone held sideways, or show the scroll bar.
6. **Privacy page: "Last changed" sticks to the button.** The rule `.letter p` is stronger than `.letter__footer`, so its space is lost.
   Fix: `.letter .letter__footer`. `shared/styles/paper-page.css:74`
7. **Some touch areas are under 48 pixels.** "Play this again", "Send Hassan some love" and the text links in the share note are 44 high,
   "X" is only 37 wide, "Privacy" is 49 x 41. Fix: 3 rem high and at least 3 rem wide.
8. **Three wishes only make sense for the player.** "You played the song one note at a time", "You kept turning until the road appeared"
   and "You found the new year" also go out as a picture to friends who did not play, and to people who skipped the game. Fix: turn
   them into wishes, for example "May 2027 bring you one good note after another". Ids: `star-4`, `box-1`, `year-1`.
9. **The first hint in the Song of the Stars is long** and leaves "next one" alone on a second line on phones. Fix: "Draw from star to
   star", and `text-wrap: balance` for all hints. `years/2027/games/magical-wish/story/story.ts:99`
10. **The lights at the top get lost.** Unlit bulbs over the wooden lid of the Winter Box, and over the bell of the tower on a phone held
    sideways, can hardly be seen. Fix: a soft dark glow behind the string.
11. **The golden focus ring is weak on paper** (contrast 1.7, on the night 8.3, calculated from the colours; not seen in a note). Keyboard users lose their place in the notes. Fix: berry
    red ring inside notes. `shared/styles/base.css:56`
12. **Button text is a little weak at the top edge.** Cream on light berry measures 3.7, good for the large buttons, not for the small ones
    such as "Send message". Fix: start the colour of small buttons one step darker.
13. **Very long sender names touch the wax seal** on cards with four lines ("With love, Christopher & Maximilian"). Fix: allow 60 less
    width for this line. `shared/sharing/card-painter.ts:143`

## Matters of taste

- "Open another letter" goes straight to the ticket. A half-second of a new envelope would keep the promise of the words.
- In Home Before Midnight the great gift opens, but only confetti comes out. The card itself could fly out of it.
- "Press and hold the card" does not fit a computer with a mouse. "Right-click to save" would. (Read in
  the code. The large card was not opened on the computer.)
- The chat title says "New Year" twice: "Happy New Year 2027 · A New Year surprise is waiting for you". "Happy New Year 2027 · A surprise
  is waiting for you" is shorter.
- The buttons on the privacy page and the lost page have no snow. A small cap would tie them to the letter.

## What is very good and should stay

- **The chat previews.** All six pictures are clear and lovely at 400 pixels wide, and even as a small square.
- **The opening.** Something beautiful to look at in under three seconds, also on a slow connection.
- **Every wrong tap gets an answer**: a puff of snow, a bell, a mouse, a ringing star.
- **The snowman shows the game by himself.** A brush cleans the first hole after 3 seconds, and the robin helps those who only watch.
- **Middle parts with change**: jumps, penguins and a village on the road, the snow slide in the garden, the growing northern lights.
- **The card.** Clear order, lovely letters, Arabic names look right, and the first button is the right one.
- **The words.** Warm, short, simple. No typing mistakes were found.
- **Reduced motion** keeps the charm in the parts that were seen.
