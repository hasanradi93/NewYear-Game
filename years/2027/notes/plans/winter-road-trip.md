# Home Before Midnight (3D, steer)

**Feeling:** the last drive of the year. You are nearly home, there is a huge present on the roof, and the
whole countryside is glowing. Cosy, bouncy and funny.

**Play.** A chubby little red car with an oversized gift tied to its roof drives by itself along a winding snowy
road. Drag anywhere (or hold the left/right half, or use the arrow keys) to steer across the road. The car leans, hops and
wobbles; the gift swings on its ropes.

- The logical road is straight (distance along z, offset x). A **curved world** in the vertex shader bends it down and
  sideways, so it feels like driving on a tiny planet with gentle turns.
- Three parts, about 60 to 70 s together: pine forest at blue dusk → sleepy village → hill with the family home.
- **Follow the stars**: lines of glowing stars invite the player to steer. Each star plays the next note of a rising
  melody (use a pentatonic scale) and lights something beside the road: lamps, trees, windows. Missing stars is fine.
- **Funny bumps**, never harmful: snowmen (the head pops off, spins, *boing*), piles of snow (white puff, the car
  wears a snow hat for a while), penguins crossing in a line (automatic honk, they panic-waddle away), a gift box that
  bursts into confetti, a small ramp of snow that makes the car jump. Bumps slow the car for a moment.
- 8 progress lights by distance. Speed grows softly. A star or gift combo gives a short sparkle trail.
- Idle help: if the player has not steered for 6 s, the star line shifts and an arrow made of light appears on the road.

**Ending (about 3 s).** The home on the hill appears with dark windows. The car slides to a stop, honks twice, all
windows and the tree light up one after another, the door opens and golden light spills out. Then `complete()`.

**Pictures.** Models from Blender: car (body, wheels, gift with ropes as separate parts), 2 to 3 pines, 3 houses,
street lamp, fence, snowman (body and head separate), penguin, sign, bridge or arch with lights, family home with a
door that opens. Vertex colours with baked soft shadow, `InstancedMesh` for repeated things, chunks recycled in front of
the car. Gradient sky with stars, moon and far hills, coloured fog, soft blob shadows, additive glow sprites for lamps
and headlights on the snow. Engine sound with `loop('engine')`, pitch follows speed.

**Key art.** The red car driving towards us through the snowy village at dusk, headlights on, gift on the roof,
snow in the air. Funny and warm.
