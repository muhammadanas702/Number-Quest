# Number Quest — Arcade Odyssey

An advanced number-guessing game with 15 individual games plus Daily Mix and Versus, a 100-level campaign
across 11 worlds, online rooms for up to 6 friends, daily quests, a weekly
leaderboard, a coin shop and an in-app Guide.

**Version: 3.1.1**

**Complete project report (purpose, how it works, architecture, deployment,
work done, what is left): [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md)**
· Project record (look, features, status): [docs/PROJECT.md](docs/PROJECT.md)

## Start in the Arcade

| Game | How to play |
|---|---|
| Dragon Raid | Match a target with two or three cards. Trade damage for protection and choose an upgrade after each of the first two bosses. |
| Comet Dash | Steer into the correct lane for 24 gates. Collect rings and earn a shield every five consecutive correct answers. |
| Gem Link | Connect equal neighbors in eight directions. Fuse for bigger gems. Chains of five or more clear a cross. |
| Echo Flip | Repeat the illuminated keys across ten waves. Every third wave reverses the order. |
| Daily Mix | Three seeded short games per local day with a bonus at 650 points. |
| Versus | Two players take turns on one device using the same starting challenge. |

On phones, tap Arcade, Originals or Puzzles, or swipe the cards. Daily opens
the spin, rewards, quests, leaderboard and weekly event. Use Hints next to
the number slots for the coach and power-ups.

Play continues the campaign. Tap the world name on Map to jump between
islands. Each island ends in a card battle. Keep 8 HP for three stars.
After level 20, each island also includes three arcade trials. Collect the
chest after clearing every level on the island.

- Use touch or a mouse. In Dragon Raid, keys 1–5 toggle cards and Enter strikes.
- In Comet Dash, tap a lane or use the arrow keys or 1–3. Rings are optional.
- In Gem Link, drag to connect or tap gems and press Fuse.
- In Echo Flip, press 1–9 or tap the pads. All cues are visible with sound off.
- Pause from the top bar or press P. Hiding the app pauses active arcade games.

Collect 15 arcade stars in Awards. Five unlock prism engines in Comet Dash.
Arcade best scores are separate from the weekly leaderboard and classic
win streak. Versus is a friendly local match without account rewards.

## Play Sky Run

Tap the star in the bottom bar. Each board hides one star. Use the higher
and lower hints to eliminate tiles before the 45-second timer runs out.
Find a star in three taps or fewer to build a multiplier up to ×4. After
two stars the board grows to 4×4. After five it grows to 5×5.
Use touch, a mouse or the arrow keys and Enter. Pause to take a break.
Your personal best appears in Awards.

## Other modes

- **Classic** — higher/lower hints (Easy, Medium, Hard, Expert)
- **Timed Rush** — three locks on one 60-second clock
- **AI Duel** — use both players’ clues to beat a rival with a variable strategy
- **Zen** — unlimited tries, relaxed play
- **Reverse** — you pick the number, the AI hunts it
- **Survival** — take an extra guess or risk a shorter round for double points
- **Hot & Cold** — no higher/lower, only hot or cold and warmer or colder
- **Detective** — find the number that fits every clue, 3 tries
- **Bomb** — take turns with the AI, whoever picks the bomb loses
- **Code Breaker** — crack a 4-digit code with bulls and cows
- **Daily Challenge** and a 100-level **Campaign**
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

Package ID: `ai.muse.numberquest.twa` — Version **3.1.1** (versionCode 53)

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

The 38 automated checks cover game rules, achievements, save compatibility,
the offline art bundle, simulations for Bomb and the leaderboard, version
consistency and UI safeguards. See [the project report](docs/PROJECT_REPORT.md)
for details.

For the separate browser checks, serve the repository root over HTTP and
open `/tests/phone-layout.html`. Each size uses its own temporary in-memory
save. Add `?cases=punch,small,corner&view=puzzles` for a visual comparison.
The test page stays outside the APK.
