# Tools

| Folder | What it does |
| --- | --- |
| `setup/` | `npm run setup`: is this computer ready, and what is missing? Brings back `.env.local` |
| `vite/` | Builds one real page per link, with preview picture and security policy |
| `modeling/` | Starts Blender and holds the shared building kit: shapes, materials, snow, light, houses, trees, the wax seal. The scenes of a year are in `years/<year>/modeling/` |
| `art/` | Turns big renders into light web pictures and packs sprites |
| `audio/` | Records the written songs: `npm run songs`. Its test checks the songs of all years |
| `data/` | Builds the list that connects time zones with countries |
| `quality/` | `check-file-length`, `check-years`, `check-secrets`, `check-links` and `editions.test.ts` (is every year complete?), used by `npm run check`. By hand: `node tools/quality/find-copies.mjs` finds copied code |
| `publishing/` | Keeps the files of earlier versions online for people who are playing. Runs on GitHub after the build |
| `vendor/` | Blender and free model packs. Not in the repository: `node tools/downloads/fetch-vendor.mjs --packs` |

## Make a picture again

```bash
node tools/downloads/fetch-vendor.mjs                                               # once
bash tools/modeling/render.sh 2027/letter/welcome width=1000 height=1500 samples=64   # -> tools/modeling/out/
node tools/art/publish.mjs years/2027/assets/art-recipe.json                    # -> .webp in the right folder
```

Only one render runs at a time; others wait. A graphics card with 4 GB is enough. Every scene is a file in `years/<year>/modeling/scenes/`
(or here in `modeling/scenes/`, when all years use its picture) with a function `run(out, **options)`. Shapes, materials, snow, light and
camera come from `modeling/kit/`, finished things from the two `models/` folders. The colours are the ones in [ART-DIRECTION.md](../documentation/design/ART-DIRECTION.md).

The render script works on Windows with the Blender of `fetch-vendor.mjs`, and with an installed Blender 4.5 on a Mac or on Linux (written for them, but
tried only on Windows). Changed something in `kit/` or `models/`? This loads every scene and model of a year in ten seconds and names the broken ones:

```bash
bash tools/modeling/render.sh 2027/checks/load_all
```

## Make a 3D model again

```bash
bash tools/modeling/render.sh 2027/road/models only=car                        # -> tools/modeling/out/*.glb
node tools/modeling/pack-models.mjs years/2027/games/winter-road-trip/assets road_car.glb
node testing/tools/look-models.mjs car years/2027/games/winter-road-trip/assets/road_car.glb
```
