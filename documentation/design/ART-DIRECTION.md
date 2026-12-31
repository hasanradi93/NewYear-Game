# Art direction: The Winter Post

Every edition is a letter from the new year. The player breaks a wax seal, plays inside a tiny handmade
winter world, and receives a postcard with a wish. Everything should feel like it was made by hand by
someone who loves the player.

## The world

- A miniature toy village: painted clay and wood, rounded edges, **thick soft snow** on everything that looks up.
- Light tells the story: cool blue shadows, warm windows and lamps. Never grey, never pure black, never flat.
- Shapes are simple and chubby. Proportions are toy-like: big heads, short legs, fat snow, small houses.
- Small imperfections are welcome: a crooked fence, a leaning chimney, a snowman with an odd hat.

## Colours

| Use | Colours |
| --- | --- |
| Night sky | `#0b1431` `#14245a` `#2c4391` |
| Dusk horizon | `#ffab7c` `#d97f8f` `#5a58a8` |
| Snow | `#eef4ff`, shadows `#a9bdea` to `#7d8fd0` |
| Paper | `#fff8ea`, ink `#1d2440` |
| Accents | berry `#c8283f`, gold `#f2b53f`, pine `#1f6b55`, coral `#e77a5f`, mustard `#e2a33a`, mint `#7fb8a4`, plum `#6a4a7c` |
| Warm light | `#ffb45c` windows, `#ffc06a` lamps |

The Blender names for these colours are in [materials.py](../../tools/modeling/kit/materials.py).

## Movement

- Everything alive squashes, stretches and overshoots a little (`easeOutBack`, `easeOutElastic`).
- Something always moves: snow falls, lights twinkle, smoke rises, tails swing.
- Every touch gets an answer in the same frame: a sound, a squash, a puff of snow or a sparkle.
- With reduced motion, keep the information and remove big camera moves, shaking and flashing.

## Words

Simple English that a child or a grandparent understands. Short. Warm. No jargon, no exclamation storms.
Games show almost no text: one short hint is enough.

## Never

- Generic flat vector icons, emoji as graphics, plain gradients as backgrounds, default blue buttons.
- Neon glow on everything, glass cards, business dashboards, stock looks.
- Losing, punishing, scary faces, timers that stress people.
