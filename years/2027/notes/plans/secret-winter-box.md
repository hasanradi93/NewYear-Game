# The Secret Winter Box (3D diorama, turn)

**Feeling:** a precious wooden music box with a tiny winter garden inside. Quiet wonder, then a big smile. The clever
game of the five, but nobody gets stuck.

**Play.** The lid opens and a small snowy garden rises. A little fox with a lantern wants to bring light to the
gift on the other side. The path is broken into round-cornered tiles. **Tap a tile to turn it** a quarter. Every tile that is
connected to the fox lights its lanterns, step by step, with rising notes. When the light reaches the gift, the fox runs.

- Tiles: straight, curve, a few crossings, and decoration tiles (pond, pine, snowman, cabin) that cannot turn.
- Round 1: 3 × 3, solved with 2 to 4 taps, teaches everything without words. Round 2: about 4 × 5 with a longer path and
  2 to 3 false paths. A round is always solvable, generated from a real path with `context.random`, never solved at the start.
- Tiles rise a little, turn with a wooden *clunk* and a puff of snow, and settle with overshoot. Many taps in a row feel good.
- 8 progress lights: lit path of both rounds.
- Idle help: after 10 s a wrong tile that matters shivers; after 25 s a firefly lands on it and shows the turn. Three
  wrong turns in a row also call the firefly.
- Between the rounds the fox trots along the lit path (Walk, then Gallop), hops onto the next platform, and the garden
  folds over into the bigger one.

**Ending (about 3 s).** The fox reaches the gift, sits, the ribbon opens, the lid jumps, golden light and stars rise from
the box, and a small golden 2027 turns inside the light. Then `complete()`.

**Pictures.** Models from Blender with vertex colours and baked soft shadow: carved wooden box with brass corners and lid, snow
tiles with a packed path, lanterns (off and on), pines, bridge, gift (box and lid separate), firefly. The fox is the CC0 model
by Quaternius (`tools/vendor/quaternius-animals`), recoloured to our palette, with a lantern in its mouth or on its back.
Soft directional light, warm point lights near the lit path (or additive glow sprites), snow falling only inside the box,
a dark velvet blue room around it with bokeh lights.

**Key art.** The open wooden box from a three-quarter view with the glowing garden, the fox with its lantern and the
gift, magic dust rising.
