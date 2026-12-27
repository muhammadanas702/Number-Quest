# Number Quest — Architecture

How the pieces fit together. Companion to `PROJECT.md` (overview) and `DESIGN.md` (look).

## 1. Big picture

```
 Player phone
 +--------------------------------------------+
 | Android app (WebView wrapper, offline)      |
 |   loads bundled  web/index.html             |
 |   saves to  localStorage on the device      |
 +------+---------------------+---------------+
        | Firebase REST        | HTTPS (stream)
        v                      v
 Firestore (Spark)       Cloudflare Worker  --->  Gemini API
  users, usernames,       verifies Firebase        (key only in
  rooms, lb               login, rate limit         Worker secret)
        ^
        | GitHub Actions builds the APK, publishes a release on merge to main;
        | the app checks the latest release and shows an update popup
```

- **No game server.** The game logic runs entirely in the page. Firebase is used only
  for accounts, cloud save, online rooms and the leaderboard. The Worker is used only
  for AI answers in the Guide.
- **Offline first.** The web files are inside the APK. Internet is needed only for
  accounts, sync, online rooms, leaderboard, Guide AI and update checks.

## 2. The web app (`web/index.html`)

One static page loads local styles and scripts. The main page contains the
original game, screens and overlays. `sky.css` adds the responsive scene and
controls. The two backgrounds, logo and four icon sheets in `assets/sky/`
are bundled with the game. No framework or build step is required.

Screens (`#screen-*`): `home`, `game`, `sky` (Sky Run), `arcade`, `levels` (campaign map), `stats` (Awards),
`settings`, `online`, `chat` (Guide).
Overlays (`#*Overlay`): `result`, `pause`, `mode`, `reward`, `auth`, `info`, `install`,
`update`, `lb` (leaderboard), `shop`, `spin`.
`showScreen(name)` switches screens. It has been wrapped to add behaviour: leaving an
online room, and hiding the bottom nav in the Guide chat (`body.chatting`).

### Arcade Odyssey

The page loads `arcade-rules.js` before the main script so save validation
can initialise `player.arcade`. The controller in `arcade.js` loads last.
The normalised record contains five personal bests, a local date key and the
best Daily Mix score for that day. Merge takes each maximum and the latest
date. The 75-coin daily bonus is granted when a saved daily score first
crosses 650. The three-way merge subtracts duplicate new star and daily bonuses
when both branches carry the same earned reward. Only the latest daily
record is retained, so this does not reconcile older dates once either
device has moved on to a later challenge.

A run uses a new seed for solo games, the local calendar date for Daily Mix
and a shared seed for both Versus turns. The controller owns the animation
frame, cancels it on pause or exit and resumes from the same elapsed time.
Game rules have no DOM dependencies. The same raid engine handles individual
campaign bosses. Stars never decrease on replay.

### Sky Run

`sky-run.js` loads after the main game helpers. Its pure `SkyRules` functions
also run in the Node tests. The browser controller uses a separate round
object and a monotonic deadline. Leaving cancels the animation frame.
Hiding the document pauses an active run. The controller awards coins and XP
once at timeout and records `player.bestSky`. Old saves default to zero and
the three-way cloud merge takes the larger best. The core game state,
weekly score and streak stay independent.

### Game state
- `G`: the current round (mode, difficulty, secret, low, high, tries, guesses, input,
  pending timer, flags like `paused` and `over`).
- `cfg()`: returns the rules of the current mode (min, max, tries, label, base points,
  coins, xp). Adding a mode starts here.
- Round flow: `setMode` -> `newGame` -> `doGuess` (repeat) -> `winGame` or `loseGame`.
  `later(fn, ms)` schedules delayed actions (AI turns) and stores the timer in
  `G.pending` so it can be cancelled.
- Per-mode hooks live inside `newGame`, `doGuess`, `renderHistory`, `winGame`,
  `loseGame`, `updateCoach`. Body classes `nodir` and `nometer` hide the range bar and
  the temperature meter for modes that must not show direction.

### Mode specific logic
- **Hot & Cold:** `hcTemp`, `hcFeedback` (temperature bands by distance, warmer or colder
  than the last guess).
- **Detective:** `genDetective` builds 3 to 6 clues greedily until at most 2 numbers
  remain; a guess that breaks a clue does not cost a try.
- **Bomb:** `bombTab` precomputes the optimal win probability for every range size with
  dynamic programming; `bombAI` plays the best pick with a probability that depends on
  difficulty.
- **Code Breaker:** `cbSecret` (4 different digits, no leading zero), `cbScore`
  (bulls and cows), `cbValid`.
- **Reverse, Duel, Survival, Timed, Campaign, Daily:** their own branches in the same
  functions.

### Local storage keys
| Key | Content | Synced to cloud |
|---|---|---|
| `numberQuestSave` | player, settings, campaign, meta (see below) | yes |
| `nqAuth` | signed-in account (id token, refresh token, uid, username) | no |
| `nq_quests` | today's 3 quests and progress | no |
| `nq_days` | last 60 days with wins (calendar) | no |
| `nq_week` | this week's leaderboard score and wins | no (score goes to the leaderboard) |
| `nq_equip` | equipped theme and badge frame | no |
| `nq_spin` | date of the last Daily Spin | no |

Save shape: `player` (coins, xp, level, score, played, won, streak, bestStreak, fastest,
totalWinGuesses, flags for achievements, bestSurvival, `unlocked` map that holds
achievements and `shop_<kind>_<id>` purchases), `settings` (sound, vibrate, anim,
confetti, coach), `campaign` (unlocked, stars, level), `meta` (dailyDate, rewardDate,
rewardDay, chests, epoch).

## 3. Accounts and cloud sync

- Firebase Auth through the Identity Toolkit REST API. Email verification is required
  before sync or online play.
- Username: unique through the `usernames/{name}` document, created in the same
  transaction as `users/{uid}.username` (rules enforce it).
- Cloud save: `users/{uid}` holds `data` (the save as a string), `updatedAt`, `username`.
  `schedSync` debounces uploads after every `persist()`.
- `mergeSaves(local, cloud, base)` is a three-way merge so two devices never overwrite
  each other: numbers take the larger or the changed side, `unlocked` is a union,
  campaign takes the furthest progress and best stars. The `epoch` field lets a restore
  from a backup win deliberately.
- Lesson learned: a merge bug once reset the campaign level; the fix keeps the level
  field from being overwritten by an older cloud copy.

## 4. Online rooms

Document `rooms/{CODE}` (5 characters from `A-Z2-9`):
`host` (uid), `players` (array of uid, 2 to 6, index 0 is the host), `s` (the whole game
state as a JSON string, under 12,000 characters), `updatedAt`.

State `s`: `n` (change counter), `mode` (`race`, `set`, `bomb`), `max`, `tries`,
`status` (`lobby`, `play`, `done`), `secret`, `turn` (seat index), `names`, `g` (guesses
per seat), `tot`, `left` (who left), `winners`, `why`, and for Bomb `lo`, `hi`, `feed`,
`loser`.

- All writes go through `roomTx`: read the room, apply a pure function to the state, then
  write with an `updateTime` precondition (compare and set). On conflict it re-reads and
  retries, so two people tapping at once never corrupt the game.
- Clients poll every second. A separate `pollBusy` flag and a sequence counter
  (`actSeq`) stop stale poll results from overwriting newer taps. A guess is applied
  locally first (optimistic) and confirmed by one write.
- Rules let anyone verified read a room by code (no listing), only the host create or
  delete, joining only by adding yourself, and only members update.

## 5. Weekly leaderboard

`lb/{Monday-date}/scores/{uid}` with `name`, `score`, `wins`, `updatedAt`. The date is the
Monday of the current week (UTC). Reading is a Firestore `runQuery` on the week's
`scores` collection ordered by `score` descending, limit 20 (a single-field index, so no
manual index is needed). Rules: own row only, name must equal the account's username,
score only increases and stays below 200,000.

## 6. The Guide

1. `chLocal` tries the built-in knowledge base (`GKB`, English and Roman Urdu keywords),
   tips, personal stats and the "guesses for range N" calculator.
2. If nothing matches, the question goes to the Worker with the Firebase ID token.
3. The Worker (`server/ai-worker.js`) verifies the token (Google JWKS, RS256, project
   and issuer, `email_verified`), enforces 40 questions per player per day, calls Gemini
   (`gemini-2.5-flash-lite`, then `2.5-flash`, then `2.0-flash`, thinking off, 3.5 s
   first-byte timeout each) and streams plain text back. `GUIDE_SYS` keeps it on topic.
4. Errors return `{error, detail}` and the app shows the reason.

## 7. Android wrapper

`android/` is a small WebView app (`MainActivity.java`, package `ai.muse.numberquest.twa`)
that copies `web/` into the APK at build time and runs it full screen. It handles the
update check and install prompt. Signing uses repository secrets
(`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`); without them CI
builds a debug APK.

## 8. CI and release

`.github/workflows/build-apk.yml`:
- Pull request: builds an APK and uploads it as an artifact; the `release` job is skipped.
- Push to `main`: builds the signed APK and publishes release `v<versionName>`.
- Every release must raise `versionCode` and `versionName` in `android/app/build.gradle`.

## 9. How to add a new mode (checklist)

1. `MODES` name and `cfg()` rules.
2. Secret generation and any state in `newGame()`.
3. Validation and feedback in `doGuess()`.
4. History chip text in `renderHistory()`.
5. Texts in `winGame()` and `loseGame()`; hide power-ups, difficulty chips and coach if
   they do not apply.
6. Home card and mode chip (`.m-<mode>` colour).
7. Guide knowledge base entry, weekly event list, quest definitions.
8. Whitelist the mode name in the cloud-save mode list.
9. Test in a headless browser, bump the version, update README and CHANGELOG.

## Mobile campaign

The Android wrapper passes the top cutout bounds and safe edges to
`web/insets.js` in CSS pixels. On Android 11 and later the edges include
visible system bars. Hidden bars reserve no extra swipe area. The Home, Map and
guessing headers can split around a narrow cutout or shift past a corner
camera. Rotation, wide notches and visible status bars use the safe edges.
`web/mobile.css` uses the remaining height to size the game and navigation.
`web/mobile.js` moves the existing controls between the page and sheets at
the compact breakpoint. `web/worlds.js` draws one island at a time.
`web/arcade-rules.js` defines the campaign boundaries, generated ranges,
trial seeds and star progression shared by guessing and arcade rounds.
A version 2 save with level 20 unlocked and a star on that level opens at
level 21. The save format and Firestore paths stay the same.
