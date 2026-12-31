# Emergency: something is broken now

First breathe. The games do not need the database, and the last good version is always in git. **First let people play again, then look for the cause.**

## 1. What is broken?

Open <https://hasanradi93.github.io/NewYear-Game/> on a phone **without** Wi-Fi.

| What you see | Go to |
| --- | --- |
| The page does not open at all, also other GitHub pages do not | Look at <https://www.githubstatus.com>. Wait. Nothing can be done from here |
| It works for you, but **one friend** sees a white page or cannot play | [Only one friend](#only-one-friend-has-the-problem). Change nothing |
| It was good an hour ago, and we published something since then | [Go back](#2-go-back-to-the-last-good-version) |
| The games work, but the dashboard is empty or says "too many requests" | The free day is used up. It goes on at 10:00 in the morning (Beirut). Nobody notices except you |
| The numbers in the dashboard explode, or ugly messages arrive | [Flood](#3-somebody-floods-the-database) |
| You cannot open the dashboard any more | [Sign-in](#4-the-owner-cannot-open-the-dashboard) |
| GitHub sends e-mails about failed runs | [Publishing failed](#5-publishing-failed). The website itself still shows the old version |

### Only one friend has the problem

This is the most likely message of the evening, and it is almost never the website. Send this:

> Please press the three dots and choose "Open in browser" (Chrome or Safari). If it stays white, close the page and open the link again with mobile
> data instead of Wi-Fi. Still white? Send me a picture of the screen and tell me which phone you have.

Two friends with the same kind of phone and the same picture: then it is worth looking for the cause. Until then nothing is published.

## 2. Go back to the last good version

```bash
git pull
git log --oneline -10                    # find the last good commit
git restore --source=<good> --staged --worktree .      # every file as it was then
git commit -m "Back to <good>"                          # a new commit, nothing is lost
git push                                                # GitHub checks and publishes, a few minutes
```

Never use `git push --force`: the main branch refuses it, and history must stay. Notes and documents go back too. Bring them again later with
`git restore --source=<commit from before> CHANGELOG.md .memories .planning years/2027/notes`.

Without a computer (not tried yet): GitHub app or website → **Actions → Check and publish** → open the last run that was good → **Re-run all jobs**. It
builds and publishes that old version again. Repair the code later on a computer, otherwise the next push brings the mistake back.

## 3. Somebody floods the database

1. With a computer: `npm run emergency:close`. From now on players can store nothing, the games go on. It needs `firebase login` with the owner's account and
   works even when the free day is used up. Without a computer: dashboard → **Data and safety → Pause counting**.
2. Dashboard → **Data and safety → After a flood**: deletes everything from a chosen time.
3. `npm run emergency:open` when it is quiet again.

It can never cost money: the free plan has no bank card and simply stops. More: [SECURITY.md](../../documentation/technical/SECURITY.md#if-something-looks-wrong).

## 4. The owner cannot open the dashboard

| Reason | Repair |
| --- | --- |
| Wrong Google account in the browser | Sign out, choose the right one |
| The window for the sign-in is blocked | Allow pop-ups for the page. Not inside WhatsApp or Instagram: use Chrome or Safari |
| The record of the administrator is gone, or another account should be used | `firebase login`, then `node backend/provision/provision.mjs --admin you@example.com --skip-sign-in` |
| The Google account is lost | First [Google's way back](https://accounts.google.com/signin/recovery). Really gone? Then nobody can reach the old statistics any more, but the games go on. A new database for the next year takes an hour: [set up again](../../documentation/technical/BACKEND.md#set-up-again-or-for-another-project) |

## 5. Publishing failed

Actions → open the red run → open the red step → read the **last** lines.

| Step | Usually |
| --- | --- |
| `npm run check` | The text says which file and which rule. Run the same command at home |
| Database rules | A rule and its test do not fit together. `npm run test:rules` |
| Keeping older files, or the publishing step itself | GitHub or the website did not answer. Start the run again |
| Browser tests | They do not stop the publishing. Read which game and which browser. If it is only one browser and only once: start again |

## 6. A key or a password was published by mistake

1. **First make it useless** at the place where it comes from (new password, new key). Deleting the file is not enough: git remembers everything, and robots
   read public repositories within minutes.
2. Then remove it from the file and push.
3. The web key of Firebase (`AIza…`) is no secret. It may be seen, nothing has to be done in a hurry.

## 7. The whole repository is gone

1. Take the copy from the disk at home ([once a year](accounts.md#once-a-year)) or any computer that has the folder.
2. Make a new public repository with **the same name** in the same account and push everything: `git push --mirror`.
3. Settings of GitHub again: [list](accounts.md#settings-at-github-that-are-in-no-file). The addresses are then the same as before.

## 8. New Year's Eve, one hour before midnight

Do not repair anything small. Only: does not open, cannot be played, or shows something wrong about a person. Everything else can wait until tomorrow.
