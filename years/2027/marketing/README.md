# The clip of 2027

Fifteen seconds for Instagram stories, WhatsApp status and Facebook stories.

| File in `ready-to-share/` | For |
| --- | --- |
| `happy-new-year-2027.mp4` | Stories and status, 1080 × 1920, with music |
| `happy-new-year-2027.gif` | Chats and places without video, no sound, smaller picture |
| `happy-new-year-2027.png` | A still picture, 1080 × 1920 |

## Share it on Instagram

1. New story → choose the MP4.
2. Add the **Link** sticker with `https://hasanradi93.github.io/NewYear-Game/2027/`
3. Put the sticker on the empty snow below the friends on the log. This place stays free in the whole clip.

In a WhatsApp status, write the link as the caption. A caption link can be pressed.

A post in a channel or a chat works best with the link alone: WhatsApp then shows our picture by itself.

## Change it

The clip is a small program, so every word and every second can be changed.

```bash
npm run dev                                 # leave it running
node years/2027/marketing/making/record-games.mjs --look   # one picture per second of every game, to choose a moment
node years/2027/marketing/making/record-games.mjs          # films these moments of the real games
node years/2027/marketing/making/make-clip.mjs             # builds the three files, about 3 minutes
```

The moments, and how close the camera comes, are in the list `SCENES` of `record-games.mjs`.

To watch it without building: open <http://127.0.0.1:5270/NewYear-Game/years/2027/marketing/clip/index.html> and press the picture.

| In `clip/` | What it does |
| --- | --- |
| `timeline.ts` | Length, tempo, when each part begins, safe areas |
| `clip.ts` | Puts the parts in order. The words are here |
| `scenes/` | The four scenes: letter, photos of the games, wish, finale |
| `painting/` | Pieces that several scenes use. `backdrop.ts` moves the last picture like a camera, with the help of its depth map |
| `sound/` | The music and the sounds, on the same beats as the pictures |

The last picture is a Blender scene: `years/2027/modeling/scenes/clip/finale.py`.

## Next year

Copy this folder to `years/2028/marketing/`, change the edition in `clip.ts`, the words and the scenes. Keep `timeline.ts`: the safe areas of
the story apps rarely change.
