# Assets and licences

Everything a player sees and hears was made for this project, except the three fonts and two libraries below. No stock pictures,
no foreign sounds, no downloaded models are part of the website.

## Made for this project

| What | How it was made | Source in this repository |
| --- | --- | --- |
| All pictures: villages, characters, cards, previews | Built and rendered from Python scenes in Blender 4.5 | `years/<year>/modeling/`, with shared parts from `tools/modeling/` |
| 3D models in the games (`.glb`) | The same Python models, exported and packed | `tools/modeling/pack-models.mjs` |
| Wax seal, icons | Blender scene, hand-written SVG | `shared/assets/`, `shared/components/icons.ts` |
| Music of the games, the letter and the clip | Written as notes in code, played by instruments made in code, saved as `.mp3` by `npm run songs` | `years/<year>/music/`, `shared/audio/` |
| All sound effects | Calculated in the browser | `shared/audio/effects/` |
| Words and wishes | Written for each edition | `years/<year>/wishes/`, `years/<year>/configuration/manifest.ts` |

One melody is old: **Auld Lang Syne**, a traditional Scottish song printed in the 18th century. It is in the public domain. The
arrangement is ours.

## Made by others

| What | Version | Licence | Where from | Used for |
| --- | --- | --- | --- | --- |
| Sansita Swashed, by Omnibus-Type | Fontsource 6.0.2 | SIL Open Font License 1.1 | [Fontsource](https://fontsource.org/fonts/sansita-swashed) | Titles, the golden year |
| Alegreya, by Juan Pablo del Peral, Huerta Tipográfica | Fontsource 6.0.2 | SIL Open Font License 1.1 | [Fontsource](https://fontsource.org/fonts/alegreya) | Letters and wishes |
| Alegreya Sans, by Juan Pablo del Peral, Huerta Tipográfica | Fontsource 6.0.2 | SIL Open Font License 1.1 | [Fontsource](https://fontsource.org/fonts/alegreya-sans) | Buttons and small text |
| three.js | 0.188.0 | MIT | [threejs.org](https://threejs.org) | Drawing the 3D games |
| Firebase JavaScript SDK | 13.5.1 | Apache 2.0 | [firebase.google.com](https://firebase.google.com) | Only in the dashboard |
| Time zone database (tzdata) | from Python's `tzdata` package | Public domain | [IANA](https://www.iana.org/time-zones) | Guessing the country from the time zone |

The font licences are stored next to the fonts in `shared/assets/fonts/`. The fonts are served from our own website, so no font
company learns who visits.

## Tools that made things but are not part of the website

| Tool | Licence | Note |
| --- | --- | --- |
| Blender 4.5.9 | GPL | Pictures made with Blender belong to their maker |
| ffmpeg | LGPL/GPL | Builds the clip |
| Vite, Vitest, TypeScript, Playwright, axe-core, sharp, glTF Transform, meshoptimizer | MIT, Apache 2.0, MPL 2.0 | Building and testing |

`tools/downloads/fetch-vendor.mjs --packs` can also download three free model packs for future years: *Ultimate Animated Animals* by
Quaternius, *City Builder Bits* by Kay Lousberg and *Holiday Kit* by Kenney. All three are CC0 (public domain). **The 2027 edition
does not use them.**

## Adding something new

1. Use only things made by us, in the public domain, CC0, or with a licence that allows use on a public website.
2. Write it in the table above in the same commit: name, author, version, licence, link, use.
3. Save the licence text next to the file when the licence asks for it.
4. Serve it from our own website. The security policy blocks files from other addresses.
