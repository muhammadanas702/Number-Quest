# Number Quest — Sky Islands

An advanced number-guessing game with 11 play modes, a 20-level campaign
across 3 worlds, online rooms for up to 6 friends, daily quests, a weekly
leaderboard, a coin shop and an in-app Guide.

**Version: 2.33.0**

**Complete project report (purpose, how it works, architecture, deployment,
work done, what is left): [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md)**
· Project record (look, features, status): [docs/PROJECT.md](docs/PROJECT.md)

## Play Sky Run

Tap the star in the bottom bar. Each board hides one star. Use the higher
and lower hints to eliminate tiles before the 45-second timer runs out.
Find a star in three taps or fewer to build a multiplier up to ×4. After
two stars the board grows to 4×4. After five it grows to 5×5.
Use touch, a mouse or the arrow keys and Enter. Pause to take a break.
Your personal best appears in Awards.

## Other modes

- **Classic** — higher/lower hints (Easy, Medium, Hard, Expert)
- **Timed Rush** — 60 seconds on the clock
- **AI Duel** — race the AI
- **Zen** — unlimited tries, relaxed play
- **Reverse** — you pick the number, the AI hunts it
- **Survival** — endless chain, 3 lives, growing ranges
- **Hot & Cold** — no higher/lower, only hot or cold and warmer or colder
- **Detective** — find the number that fits every clue, 3 tries
- **Bomb** — take turns with the AI, whoever picks the bomb loses
- **Code Breaker** — crack a 4-digit code with bulls and cows
- **Daily Challenge** and a 20-level **Campaign**
- **Online rooms** (2 to 6 players): Race, Think & Guess, Bomb

Plus: Daily Quests, Daily Spin, weekly double-coins event, 7-day win calendar,
Weekly Leaderboard, Shop (themes and badge frames), share result, **Ask the Guide**
chat, Smart Coach, combo streaks, a Novice-to-Legend rank system and 20 achievements.

## Play on the web

Open `web/index.html` in a browser, or serve the `web/` folder with any
static server:

```bash
cd web
python3 -m http.server 8000
```

Progress auto-saves on the device and can be backed up from inside the game with
**Download Save File** / **Restore Save File**. With a verified account, progress
also syncs to the cloud (Firestore) and follows you across devices; online rooms
and the weekly leaderboard need that account.

## Build the Android app

`android/` is a standalone WebView wrapper. The game is bundled in the APK and
supports offline play. Accounts, rooms, rankings, cloud sync, AI answers and updates need internet access.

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

Package ID: `ai.muse.numberquest.twa` — Version **2.33.0** (versionCode 50)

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

## Tests

```bash
node tests/run-tests.js
```

The 18 automated checks cover game rules, achievements, save compatibility,
the offline art bundle, simulations for Bomb and the leaderboard, version
consistency and UI safeguards. See [the project report](docs/PROJECT_REPORT.md)
for details.
