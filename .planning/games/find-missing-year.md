# Who Hid the New Year? (2D panorama, look and tap)

**Feeling:** a clever picture book at night. The clock is about to strike, but the four numbers of the year have been stolen by
cheeky mice. Playful, full of little stories.

**Play.** A wide village at night, about four phone screens long. Drag to look around with soft inertia and parallax. The
clock tower has an empty sign with four hooks. Find **2, 0, 2 and 7**, disguised as ordinary things:

- `2`: a swan on the frozen pond, a curled cat's tail, a sled runner, a bent chimney pipe.
- `0`: a wreath, a round window, an ice-fishing hole, a barrel ring, a skating track.
- `7`: a street lamp arm, a candy cane, a weather vane, a ski leaning on the wall, a roof corner icicle.
- For each number choose one hiding place per game (`context.random`), spread over the four parts of the village.

A number that is found wobbles, laughs, pops out of the disguise, turns into a golden number and flies to the clock
tower sign. 4 numbers + the clock = 5 progress lights, or 4 if that is clearer.

- **Everything else is alive too**: at least ten things answer a tap. The cat meows, the owl turns its head and
  hoots, windows switch on and show silhouettes, the bell rings, snow slides from a roof onto a snowman, a
  penguin on skates falls and gets up, a mailbox spits out letters, a chimney blows a smoke heart, the baker's door opens.
- **The thieves**: small mice in Santa-like scarves peek from behind things, giggle and run. Tapping one makes it squeak
  and drop glitter that points towards a hidden number.
- Idle help: after 10 s a mouse peeks next to a hidden number; after 20 s the number itself glints and wiggles, and an
  arrow of footprints shows the direction if it is off screen.

**Ending (about 3 s).** The view glides to the tower. The clock strikes twelve, the sign shows golden 2027, the mice climb out, one holds a
tiny flag, all windows light up, fireworks behind the roofs. Then `complete()`.

**Pictures.** The village is rendered in Blender as 3 parallax layers (far hills and sky, village, near snow bank with
trees), sharp enough for phones but light (webp, together about 450 KB). Interactive things are sprites on top.
Moonlight, warm windows, lanterns, reflections on the pond, light fog. Night snow falling.

**Key art.** A mouse in a red scarf running over a snowy roof with a golden "7" on its back, the clock tower and the
moon behind.
