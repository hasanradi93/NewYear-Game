# The Song of the Stars (2D sky, music, trace)

**Feeling:** lying in the snow with someone you love and looking up. The most emotional game of the five. The player
performs *Auld Lang Syne* without knowing it, until they recognise it.

**Play.** A huge winter sky above a small camp fire where two friends sit. Some stars pulse softly. **Trace from star to star.** Every
star plays the next note of the song, a line of light follows the finger, and the finished shape comes alive.

- Four pictures, each one phrase of the song (F major, public domain):
  1. House, "home": `C5 F5 F5 F5 A5 G5 F5 G5` (8 stars)
  2. Lantern, "light": `A5 F5 F5 A5 C6 D6` (6 stars)
  3. Heart, "love": `D6 C6 A5 A5 F5 G5 F5 G5` (8 stars)
  4. Bird, "peace": `A5 F5 D5 D5 C5 F5` (6 stars)
- The next star is always the brightest, with a slow ring around it. Touching near it is enough (large magnetic radius). Dragging in one line, or
  tapping star after star, both work. Keyboard: action or arrow keys move to the next star.
- When a picture is complete: it fills with soft colour and moves (smoke rises from the house, the lantern swings, the heart
  beats, the bird flies across the sky), the phrase plays again with harmony, and the aurora becomes stronger.
- Between pictures the sky turns slowly like a planetarium. Shooting stars. The friends look up, one points.
- 4 progress lights.
- Idle help after 8 s: a tiny comet flies from the last star to the next one.

**Ending (about 4 s).** All stars of all pictures fly together and form 2027. The aurora dances across the whole sky,
the last phrase sounds once more with full harmony, snow begins to fall. Then `complete()`.

**Pictures.** The sky is drawn with code: a WebGL (or canvas) aurora with soft curtains, star field with depth and
twinkle, milky way. The foreground (snow hill, pines, camp fire, two friends seen from behind, dog) is rendered in Blender
with transparent sky, warm fire light on snow. The pictures in the sky are drawn as glowing hand-drawn lines with soft
inner light, never as thin technical lines.

**Key art.** Two friends and a dog by the camp fire under a gigantic aurora with a glowing heart constellation.
