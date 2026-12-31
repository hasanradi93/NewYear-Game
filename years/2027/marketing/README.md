# The stories of 2027

Three little films of fifteen seconds for Instagram stories, WhatsApp status and Facebook stories. Every story shows the game from another side.

| Post it | File in `ready-to-share/` | What it shows |
| --- | --- | --- |
| 8:00 pm | `happy-new-year-2027` | A letter falls out of the sky: five little games and a wish |
| 9:30 pm | `happy-new-year-2027-story-2` | Mice steal the year from the clock tower. Who finds it before midnight? |
| 11:00 pm | `happy-new-year-2027-story-3` | Who are you thinking of? Send a wish with their name |

| Ending | For |
| --- | --- |
| `.mp4` | Stories and status, 1080 × 1920, with music, less than 16 MB. WhatsApp allows 64 MB, but a small file is quickly sent and saved |
| `.gif` | Chats and places without video, no sound, smaller picture |
| `.png` | A still picture, 1080 × 1920 |

**From the phone:** open one of these links there, and the video is saved in full quality:
[story 1](https://github.com/hasanradi93/NewYear-Game/raw/main/years/2027/marketing/ready-to-share/happy-new-year-2027.mp4), [story 2](https://github.com/hasanradi93/NewYear-Game/raw/main/years/2027/marketing/ready-to-share/happy-new-year-2027-story-2.mp4), [story 3](https://github.com/hasanradi93/NewYear-Game/raw/main/years/2027/marketing/ready-to-share/happy-new-year-2027-story-3.mp4).
Sending it to yourself in WhatsApp makes it worse.

## Share a story on Instagram

1. New story → choose the MP4.
2. Add the **Link** sticker with `https://hasanradi93.github.io/NewYear-Game/2027/`
3. Put the sticker on the empty snow in the lower part. This place stays free in the whole film. In story 2 it lies between "Now it's your turn!" and
   the name, in story 3 above "Send yours before midnight."

In a WhatsApp status, write the link as the caption. A caption link can be pressed.

A post in a channel or a chat works best with the link alone: WhatsApp then shows our picture by itself. Paste the link and **wait two or three
seconds** until the picture appears, then send. No picture? Write the link with `?1` at the end; WhatsApp then forgets what it remembered. A video
or an Instagram sticker never shows the picture of the link.

## Change a story

Every story is a small program, so every word and every second can be changed. The stories are called `letter`, `thieves` and `names`.

```bash
npm run dev                                                         # leave it running
node years/2027/marketing/making/record-games.mjs thieves           # films the real games for this story, once on every computer
node years/2027/marketing/making/make-clip.mjs thieves              # builds the three files, 5 to 12 minutes
node years/2027/marketing/making/record-games.mjs letter --look     # one picture per second of every game, to choose a moment
```

To watch a story without building it: open <http://127.0.0.1:5270/NewYear-Game/years/2027/marketing/clip/index.html?story=thieves> and press the picture.

| In `clip/` | What it does |
| --- | --- |
| `stories/<story>/` | One folder for every story. `plan.ts` says when each part begins, `story.ts` puts the parts in order and holds the words, `song.ts` is the music, `sounds.ts` the other sounds |
| `scenes/` | Scenes that several stories use: the wish card and the finale with fireworks |
| `painting/` | Smaller pieces: words, snow, the envelope, fireworks, light, the filmed games (`film.ts`). `backdrop.ts` moves a still picture like a camera, with the help of its depth map |
| `sound/` | Mixes the music and the sounds |
| `assets/` | Pictures made with Blender. `pictures.recipe.json` says where they come from |
| `timeline.ts` | Size, length, and the areas that a story app covers |

| In `making/` | What it does |
| --- | --- |
| `record-games.mjs`, `filming/` | Plays the real games in a browser and films them picture by picture. Every story has its list of scenes |
| `make-clip.mjs` | Draws every picture of a story and builds the video, the GIF and the still picture |

The friends around the golden year are a Blender scene: `years/2027/modeling/scenes/clip/finale.py`. The large mouse, the sign and the
golden numbers come from `bash tools/modeling/render.sh 2027/mice/sprites only=n2,n0,n7,sign,mouse_giggle ppu=440 prefix=bigmice`.

## Next year

Copy this folder to `years/2028/marketing/`. Keep `timeline.ts`, `painting/`, `scenes/`, `sound/` and `making/`: they work for every year.
Then write new stories in `clip/stories/` and new lists in `making/filming/`.
