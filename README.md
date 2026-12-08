# Number Quest — Advanced Guessing Game

An advanced number-guessing game with 6 modes, a 20-level campaign across
3 worlds, coins, XP, ranks, power-ups and achievements.

**Version: Advanced v2.0**

## Modes

- **Classic** — guess the number with higher/lower hints
- **Timed Rush** — 60 seconds on the clock
- **Zen** — unlimited tries, relaxed play
- **AI Duel** — play against the AI
- **Reverse** — you pick the number, the AI hunts it
- **Survival** — endless chain, 3 lives, growing ranges

Plus: **Smart Coach** (shows the optimal midpoint guess and why),
combo streaks (x1.5 at 3 wins, x2 at 6 wins), a **Novice-to-Legend**
rank system, efficiency scoring vs optimal binary-search play,
Daily Challenge, quests and 12 achievements.

## Play on the web

Open `web/index.html` in a browser, or serve the `web/` folder with any
static server:

```bash
cd web
python3 -m http.server 8000
```

Progress can be backed up from inside the game with **Download Save File**
and restored with **Restore Save File**. The game auto-saves on the device, not to a
server.

> Note: `web/assets/` only contains `manifest.webmanifest` in this repo.
> The PNG icons (`logo.png`, `icon-192.png`, `icon-512.png`,
> `icon-maskable-512.png`, `apple-touch-icon.png`) are binary files and
> were not included in the initial push — add them to `web/assets/`
> via the GitHub web upload if you want the logo and install icons back.

## Build the Android app

`android/` is a standalone WebView wrapper — no remote URL is ever loaded,
so the app works fully offline and never shows a browser address bar.
It has **no INTERNET permission** in its manifest.

1. Copy the game into the wrapper before building:

   ```bash
   cp web/index.html android/app/src/main/assets/index.html
   mkdir -p android/app/src/main/assets/assets
   cp web/assets/manifest.webmanifest android/app/src/main/assets/assets/
   # also copy web/assets/*.png into android/app/src/main/assets/assets/
   ```

2. Add launcher icons under `android/app/src/main/res/mipmap-*/`
   (`ic_launcher.png` and `ic_launcher_round.png`).

3. Build with Android Studio or Gradle 8.2, JDK 17, Android SDK 34
   (`compileSdk 34`, `minSdk 24`, `targetSdk 34`):

   ```bash
   cd android
   ./gradlew assembleRelease \
     -PstoreFile=/path/to/numberquest-release.keystore \
     -PstorePass=... -PkeyAlias=numberquest -PkeyPass=...
   ```

   Package ID: `ai.muse.numberquest.twa`
   Version: **2.0.0** (versionCode 3)

## Security — read this

- The **signing keystore and its passwords are never committed** to this
  repo. Keep `numberquest-release.keystore` private. A future APK must be
  signed with the **same keystore and package ID** to install over the
  old app as an update; a different key means Android will refuse the
  update and the old app must be uninstalled first.
- No APK (`.apk` / `.aab`) is committed either — build it from source.
- No API keys, tokens or passwords are stored in this repo.

## Development workflow

GitHub is the source of truth: code goes to GitHub first, version
control lives on GitHub, and every deploy (web or APK) is built from
the code already on GitHub. See `WORKFLOW.md` for the full rule.
