# A new computer

Windows, Mac or Linux. The steps were tried on 31 December 2026 with a fresh copy of the project on Windows. Mac and Linux were not tried.

## 1. Three programs first

| Program | Windows (PowerShell) | Mac |
| --- | --- | --- |
| Node 24 | `winget install OpenJS.NodeJS.LTS` | `brew install node@24` |
| Git | `winget install Git.Git` | `xcode-select --install` |
| GitHub tool | `winget install GitHub.cli` | `brew install gh` |

Close the window and open it again, so that the new commands are known.

**Windows only, once:** PowerShell refuses `npm` on a new computer ("running scripts is disabled on this system"). This allows it for your account:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## 2. The project

```bash
gh auth login                                              # sign in with the account hasanradi93, in the browser
gh repo clone hasanradi93/NewYear-Game
cd NewYear-Game
npm ci                                                     # the packages
npm run setup                                              # what is missing? It says so in plain words
npm run dev                                                # http://127.0.0.1:5270/NewYear-Game/
```

Downloads: about 100 MB for the project, most of it the finished stories, and 400 MB of packages. A few minutes, on a slow line 25. `npm ci` says
nothing until it is finished.

`npm run setup` can be run as often as you like. It

- brings back `.env.local` with the web key of Firebase. The key is taken from our own website, where every visitor of the dashboard gets it, or from
  the Firebase tool. It is never shown;
- sets the address in your commits to the no-reply address of GitHub, so your private address never becomes public;
- lists what is missing, what it is for, and how to get it, also when the wrong account is signed in.

## 3. The rest, when you need it

| For | What | Command on Windows |
| --- | --- | --- |
| Browser tests, songs, clip | Google Chrome | <https://www.google.com/chrome> |
| Database rules, new year, emergency | Firebase tool, sign in with the owner's Google account | `npm install -g firebase-tools`, then `firebase login` |
| Tests of the database and dashboard | Java 21 or newer | `winget install EclipseAdoptium.Temurin.25.JDK` |
| Songs and clip | ffmpeg | `winget install Gyan.FFmpeg` |
| New pictures and 3D models | Blender 4.5, comes into `tools/vendor/` | `node tools/downloads/fetch-vendor.mjs` |

Only playing, writing wishes and building 2D games needs nothing from this list except Chrome for the tests. Blender needs about 1.5 GB, and a graphics
card makes it much faster. On a Mac the script does not download Blender: install it from <https://www.blender.org>, the render script finds it.

## 4. Good to know

- Everything big that is not in the repository can be made again: [list](not-in-the-repository.md).
- `.env.local` is needed only for the dashboard on your own computer. The games work without it.
- Several computers at the same time are fine: `git pull` before you start, `git push` when you stop.
- VS Code: [.vscode/settings.json](../../.vscode/settings.json) keeps the editor away from the big folders.
