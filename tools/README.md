# Tools

| Folder | What it does |
| --- | --- |
| `vite/` | Builds one real page per link, with preview picture and security policy |
| `modeling/` | Blender scenes written in Python: the welcome picture, key art, sprites and 3D models |
| `art/` | Turns big renders into light web pictures and packs sprites |
| `audio/` | Records the written songs: `npm run songs` |
| `data/` | Builds the list that connects time zones with countries |
| `quality/` | `check-file-length`, `check-secrets` and `check-links`, used by `npm run check` |
| `publishing/` | Keeps the files of earlier versions online for people who are playing. Runs on GitHub after the build |
| `vendor/` | Blender and free model packs. Not in the repository: `node tools/downloads/fetch-vendor.mjs --packs` |

## Make a picture again

```bash
node tools/downloads/fetch-vendor.mjs                                               # once
bash tools/modeling/render.sh letter/welcome width=1000 height=1500 samples=64   # -> tools/modeling/out/
node tools/art/publish.mjs years/2027/assets/art-recipe.json                    # -> .webp in the right folder
```

Only one render runs at a time; others wait. A graphics card with 4 GB is enough. Every scene is a file in `modeling/scenes/` with a
function `run(out, **options)`. Shapes, materials, snow, light and camera come from `modeling/kit/`, finished things from
`modeling/models/`. The colours are the ones in [ART-DIRECTION.md](../documentation/design/ART-DIRECTION.md).

## Make a 3D model again

```bash
bash tools/modeling/render.sh road/models only=car                        # -> tools/modeling/out/*.glb
node tools/modeling/pack-models.mjs years/2027/games/winter-road-trip/assets road_car.glb
node testing/tools/look-models.mjs car years/2027/games/winter-road-trip/assets/road_car.glb
```
