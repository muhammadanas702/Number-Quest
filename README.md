# Number Quest — Advanced Guessing Game

An advanced number-guessing game with 6 modes, a 20-level campaign across
3 worlds, coins, XP, ranks, power-ups and achievements.

**Version: 2.21.0**

## Modes

- **Classic** — guess the number with higher/lower hints
- **Timed Rush** — 60 seconds on the clock
- **Zen** — unlimited tries, relaxed play
- **AI Duel** — play against the AI
- **Reverse** — you pick the number, the AI hunts it
- **Survival** — endless chain, 3 lives, growing ranges

Plus: **Ask the Guide** (chat with tips and how to play; common questions answer instantly, the AI streams answers for the rest), **Smart Coach** (shows the optimal midpoint guess and why),
combo streaks (x1.5 at 3 wins, x2 at 6 wins), a **Novice-to-Legend**
rank system, efficiency scoring vs optimal binary-search play,
Daily Challenge, quests and 16 achievements.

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

## Build the Android app

`android/` is a standalone WebView wrapper. The game is bundled in the APK and
runs offline; internet is used only to check for and download updates.

The build copies `web/` into the APK by itself, so there is nothing to copy by hand.

**Easiest: GitHub Actions.** Open the repo's **Actions** tab, pick the latest
**Build APK** run and download the `number-quest-apk` artifact.

- Without signing secrets the artifact holds a **debug APK**, for testing only.
- For a signed release APK, add these repository secrets: `KEYSTORE_BASE64`
  (the keystore file, base64 encoded), `KEYSTORE_PASSWORD`, `KEY_ALIAS`,
  `KEY_PASSWORD`.

**Locally:** Gradle 8.2, JDK 17 and Android SDK 34:

```bash
cd android
gradle assembleDebug
```

**Releasing an update:** raise `versionCode` and `versionName` in
`android/app/build.gradle` and merge to `main`. With the signing secrets set,
the release is published and installed apps offer the update.

Package ID: `ai.muse.numberquest.twa` — Version **2.21.0** (versionCode 34)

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
