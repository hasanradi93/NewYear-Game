# Wake the Snowman (2D canvas, wipe)

**Feeling:** the first bright morning after a snow storm. Something is under the snow. Every wipe is satisfying.

**Play.** A snowman sleeps at the top of the picture without his nose, hat, scarf, buttons and mittens. Below him lies a
thick field of fresh snow. Wipe it away with a finger, like cleaning a foggy window.

- The snow is the star. Wiping carves a soft track with a bluish inner edge and a small ridge, crumbs fly in the
  direction of the finger, `loop('brush')` follows the speed. Under the snow: frozen ground with grass, leaves, tiny flowers,
  ice and pebbles, painted beautifully. Use an offscreen mask plus a coarse grid to know what is uncovered.
- Hidden: **5 things that belong to him** (carrot nose, top hat, scarf, coal buttons, mittens). Small hints peek out of the
  snow. When at least 55 % is uncovered the thing hops out, spins, sparkles and flies to the snowman.
- **Each thing wakes him a little and makes him react**: the nose makes him sneeze so hard that a big part of the
  snow blows away; the hat makes him blink; the scarf makes him giggle; mittens let him wave; buttons make him stand proud.
- **4 to 5 silly surprises** that are also under the snow: a sleeping hedgehog that yawns and rolls away, a mouse in a
  teacup, a fish that says "blub", a frog with a wool hat, a boot, a mole that pops up with glasses. Tapping them is fun.
- Positions are random but always spread out and always reachable. 5 progress lights.
- Idle help after about 12 s: a robin lands next to a hidden thing and pecks, or something glitters below the snow.

**Ending (about 3 s).** Complete and awake, the snowman jumps, dances and throws snowballs that burst into "2027" made of
snow on the sky. Birds fly up. Then `complete()`.

**Pictures.** Cut-out sprites rendered in Blender (head, body, eyelids or face states, arms, every item, every
surprise with 2 states if needed), a rendered morning background with village and hills, a rendered ground picture. Warm low
sun, long blue shadows, sparkling snow crystals.

**Key art.** The happy snowman in the morning sun, half covered by snow, a carrot and a hat peeking out, a robin on
his arm.
