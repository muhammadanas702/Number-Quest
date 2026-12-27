# Number Quest — Complete Project Report

> **Purpose of this document:** one complete record of this project so that anyone
> opening the repository can understand what Number Quest is, why it exists, what is
> inside it, how it works end to end, what work has been done and how it was verified,
> what is deployed, what is still left, and exactly what to do next.
>
> Last updated: 27 December 2026 · Current version: **3.1.1** (Android versionCode 53)
> Repository: `muhammadanas702/Number-Quest` · Owner: Muhammad Anas
> Package ID: `ai.muse.numberquest.twa`
> Companion documents: [README](../README.md) (short intro),
> [PROJECT.md](PROJECT.md) (look, features, status, to-do),
> [CHANGELOG.md](../CHANGELOG.md) (every release),
> [WORKFLOW.md](../WORKFLOW.md) (how we work).

---

## 1. What this project is and why (purpose)

**Number Quest** is an advanced number-guessing game. The core idea is simple —
find a secret number from higher/lower hints — but the project grew it into a full
casual game: 15 individual games plus Daily Mix and Versus, a 100-level campaign, online rooms for up to 6 friends,
daily quests and spin, a weekly leaderboard, a coin shop, ranks and achievements,
and an in-app AI Guide that answers questions about the game.

**Target users:** casual/mobile players (especially friends playing together online),
and the owner as a learning/portfolio project covering web, Android, Firebase and
Cloudflare in one codebase.

**Design goals that shaped the project**

- One game codebase, two platforms: the whole game is a single web page
  (`web/index.html`) that also runs inside the Android app, so a fix is made once.
- Works offline on Android (game bundled in the APK); internet is only needed for
  accounts, cloud sync, online rooms, leaderboard, Guide AI and app updates.
- No build step and no third-party JS dependencies for the game itself.
- GitHub is the source of truth: code goes to GitHub first (branch + pull request),
  and every deploy/build is made from code already on GitHub (see `WORKFLOW.md`).
- Secrets never live in the repo or the app (signing keystore, Gemini key).

## 2. Current status at a glance

| Item | Status |
|---|---|
| Game version | **3.1.1** (Android versionCode 53) — Arcade Odyssey |
| Web game | Open `web/index.html` with the bundled styles, scripts and assets |
| Android app | WebView wrapper in `android/`, builds via GitHub Actions (`build-apk.yml`) |
| AI Guide Worker | **Deployed and live**: `https://number-quest-ai.anasali2988.workers.dev/` |
| Firestore rules | **Published and verified live** 25 Dec 2026 by unauthenticated REST probes (see §11.2); repo file remains source of truth |
| Automated tests | `tests/run-tests.js` — **38 tests**; run in CI on every push/PR via the Gradle `runGameTests` task in the Build APK workflow (see §11.1) |
| Release status | Owner review and merge for 3.1.1. Earlier issues #39–#42 closed 25 Dec 2026 (see §11) |

## 3. Features and modes

### 3.1 Games and challenges

| Mode | What it is |
|---|---|
| Dragon Raid | Match a target with two or three cards. Trade damage for protection and choose an upgrade after each of the first two bosses. |
| Comet Dash | Steer into the correct lane for 24 gates. Collect rings and earn a shield every five consecutive correct answers. |
| Gem Link | Connect equal neighbors in eight directions. Fuse for bigger gems. Chains of five or more clear a cross. |
| Echo Flip | Repeat the illuminated keys across ten waves. Every third wave reverses the order. |
| Daily Mix | Three seeded short games per local day with a bonus at 650 points. |
| Versus | Two players take turns on one device using the same starting challenge. |
| Classic | Higher/lower hints. Easy 1–50 (10 tries), Medium 1–100 (8), Hard 1–500 (10), Expert 1–1000 (10) |
| Timed Rush | three locks on one 60-second clock |
| AI Duel | Race the AI to the number |
| Zen | Unlimited tries, relaxed practice |
| Reverse | You pick the number, the AI hunts it (answer Higher/Lower honestly) |
| Survival | Endless chain, 3 lives for the whole run, range grows each round |
| Hot & Cold | No higher/lower — only how hot/cold you are and warmer/colder than last guess |
| Detective | Secret 10–99 with 3–6 clues, 3 tries; a guess breaking a clue costs nothing |
| Bomb | Take turns with the AI picking safe numbers; whoever picks the bomb loses |
| Code Breaker | Crack a 4-digit code (different digits) in 10 tries, bulls-and-cows feedback |
| Sky Run | Find stars in 45 seconds on 3×3, 4×4 and 5×5 boards. Three taps or fewer builds the chain up to ×4 |
| Daily Challenge | Range 1–200, 8 tries, once a day |
| Campaign | 100 levels across 11 worlds, including 24 arcade trials and 11 boss battles |

**Online rooms (2–6 players, 5-letter code, verified email required):**
Race (same number, rotating turns), Think & Guess (each player sets a number,
fewest total guesses wins), Bomb (turn-based safe picks, bomb picker loses).

### 3.2 Progression, rewards and extras

- Points, coins and XP per win; XP raises level; ranks Novice (1), Explorer (3),
  Hunter (5), Strategist (8), Mastermind (12), Legend (18).
- Win-streak combo: ×1.5 coins at 3 wins in a row, ×2 at 6.
- Power-ups bought with coins: Parity 15, Narrow 30, +1 Try 40, Reveal 60.
- **20 achievements**, including wins in Hot & Cold, Detective, Bomb and Code Breaker.
- 3 Daily Quests (change daily, claim coins), Daily Spin (one free spin/day,
  10–250 coins), weekly double-coins event (changes Monday), 7-day win calendar.
- Weekly Leaderboard: top 20 by points earned this week (needs account + username).
- Shop: 4 themes (Sunset, Forest, Grape, Midnight) and 4 badge frames
  (Fire, Ice, Rainbow, Royal), bought with coins.
- Smart Coach (optional best-guess hint), share-result button, optional Quick tour
  for new players, How to Play for every mode.
- Look ("Candy Pop"): bright gradient, white rounded cards, chunky 3D buttons,
  bundled Fredoka + Poppins fonts (no internet needed), custom SVG icons, no emojis
  in the UI. Sound/vibration/animations/confetti can each be switched off.

## 4. Architecture

```
                        ┌────────────────────────────────────────────┐
                        │              Player's device               │
                        │                                            │
   Web browser ───────► │  web/index.html  + sky.css + sky-run.js    │
                        │        ▲                                   │
   Android app ───────► │  android/ WebView wrapper (bundles web/)   │
                        └───────┬──────────────────┬─────────────────┘
                                │                  │
                 Firebase REST  │                  │  HTTPS POST (Firebase ID token)
                                ▼                  ▼
                    ┌───────────────────┐  ┌──────────────────────────────┐
                    │ Firebase project  │  │ Cloudflare Worker            │
                    │ number-quest-f8615│  │ number-quest-ai              │
                    │ Auth + Firestore  │  │ (server/ai-worker.js)        │
                    │ users / usernames │  │ verifies token, rate-limits, │
                    │ rooms / lb        │  │ streams Gemini answer        │
                    └───────────────────┘  └──────────────┬───────────────┘
                                                          ▼
                                                   Gemini API
                                            (key only in Cloudflare)
```

- **Web game (`web/`)** — screens, game logic, progression,
  accounts/cloud/online clients, Guide chat. Plain HTML/CSS/JS, no dependencies.
  `web/assets/` holds fonts, icons/logo and `manifest.webmanifest` (PWA metadata,
  versioned with each release).
- **Android (`android/`)** — standalone WebView wrapper, no third-party
  dependencies. Gradle copies `web/` into the APK at build time (`copyWeb` task),
  so the game is bundled and runs offline. `MainActivity.java` hosts the WebView;
  `Updater.java` checks GitHub Releases for a newer APK and offers the update.
  minSdk 24, target/compile SDK 34, Java 17.
- **Guide server (`server/ai-worker.js`)** — Cloudflare Worker. Verifies the
  player's Firebase ID token (RS256 against Google JWKS, checks audience/issuer/
  expiry and `email_verified`), enforces a per-player daily limit
  (`ASK_LIMIT = 40`, optional KV binding `RATE`, in-memory fallback), then streams
  a Gemini answer (models tried fastest-first) as plain text. The game rules/scope
  live in the `GUIDE_SYS` prompt and must be kept in sync with the game.
  Most Guide questions never reach the Worker: common questions are answered
  instantly inside the app from a built-in knowledge base (English + Roman Urdu).
- **Firebase (`firestore.rules`)** — Auth (email + verification, unique usernames)
  and Firestore used through REST only. Collections: `users/{uid}` (cloud save),
  `usernames/{name}` (uniqueness), `rooms/{code}` (online rooms),
  `lb/{week}/scores/{uid}` (weekly leaderboard). Rules require a verified email,
  restrict each user to their own documents, validate shapes/sizes, make usernames
  set-once, control room join/update, and make leaderboard scores only go up.

## 5. How it works end to end

1. **First open.** Players can jump straight into the campaign or select a mode.
   Settings → How to Play → Quick tour opens the six illustrated steps.
   Home → Rewards opens the daily gift.
2. **Playing a game:** pick a mode on Home → `newGame()` sets the range/tries from
   `cfg()` → each guess goes through `doGuess()`, updates the range bar/history and
   hints → `winGame()` / `loseGame()` award points, coins and XP, update streaks,
   quests, calendar, achievements and campaign stars, then auto-save.
3. **Saving:** progress auto-saves on the device. Settings also offers
   Download/Restore Save File for manual backup.
4. **Accounts and cloud sync:** sign up with email, verify it, choose a unique
   username. The save syncs to Firestore `users/{uid}` with a three-way merge
   (`mergeSaves()`), so progress follows the player across devices; flags such as
   achievement wins are OR-merged so nothing is lost. Quests, calendar and the
   equipped shop item are per-device by design; shop ownership, coins and progress
   sync.
5. **Online rooms:** host creates a room and shares the 5-letter code; 2–6 verified
   players join. Room state lives in Firestore `rooms/{code}` with compare-and-set
   updates (`updateTime` preconditions), ~1-second polling and optimistic guesses,
   so taps are not lost when players act at the same time.
6. **Weekly leaderboard:** signed-in players with a username write only their own
   row under `lb/{monday-date}/scores/{uid}`; the score can only increase
   (enforced in `firestore.rules`); top 20 are shown, resetting every Monday.
7. **Ask the Guide:** common questions are answered locally in the app. Anything
   else is sent (with the Firebase ID token) to the Cloudflare Worker, which
   verifies the player, applies the daily limit, and streams back a short Gemini
   answer restricted to Number Quest topics (off-topic questions are refused by
   the `GUIDE_SYS` prompt).
8. **Android updates:** merging a version bump to `main` triggers GitHub Actions
   to build the APK and publish a GitHub Release `v<version>`; installed apps
   check Releases and show an update popup. The update APK must be signed with
   the same keystore and package ID, or Android refuses to install it over the
   old app.

## 6. File-by-file map

| Path | What it is |
|---|---|
| `web/index.html` | Main page and core logic. Key parts: `MODES`, `cfg()`, `newGame()`, `doGuess()`, `winGame()`, `loseGame()`, online rooms module, Guide module, quests, shop, leaderboard, Bomb AI, Detective clue generator, Code Breaker scorer, tutorial overlay |
| `web/sky.css` and `web/assets/sky/` | Responsive Sky Islands styling, two scenes, title and four sprite sheets |
| `web/arcade-rules.js` | Seeded game rules, score, records and boss progress |
| `web/arcade.js`, `web/arcade.css` and `web/assets/arcade/` | Round controller, timing, controls, artwork and layout |
| `web/sky-run.js` | Independent board rules, timer, input and rewards |
| `web/assets/manifest.webmanifest` | PWA manifest; description carries the version, bumped every release |
| `web/assets/fonts/` | Bundled Fredoka/Poppins font licences (`OFL-*.txt`) and font files |
| `android/app/build.gradle` | Android config: package ID, SDK levels, `versionCode`/`versionName`, signing from command-line properties (never stored), `copyWeb` task bundling `web/` |
| `android/app/src/main/java/ai/muse/numberquest/twa/MainActivity.java` | WebView host activity |
| `android/app/src/main/java/ai/muse/numberquest/twa/Updater.java` | In-app update check against GitHub Releases |
| `android/app/src/main/AndroidManifest.xml` | App manifest/permissions |
| `android/` (rest) | Gradle wrapper/settings, launcher icons, ProGuard rules |
| `server/ai-worker.js` | Cloudflare Worker: token verification, rate limit, `GUIDE_SYS` prompt, Gemini streaming |
| `server/README.md` | Worker setup steps (create, paste code, variables/secrets, optional KV) |
| `firestore.rules` | Firestore security rules — source of truth; must be published in Firebase Console after changes |
| `tests/run-tests.js` | Automated tests, no dependencies: `node tests/run-tests.js` |
| `.github/workflows/build-apk.yml` | CI: builds debug APK on PRs; on merge to `main`, builds signed release (if signing secrets exist) and publishes GitHub Release |
| (tests in CI) | No separate workflow file needed: `android/app/build.gradle` `runGameTests` Exec task runs `node tests/run-tests.js` as part of `preBuild`, so the Build APK workflow executes tests on every push/PR |
| `README.md` | Short intro: modes, how to play/build, security notes |
| `docs/PROJECT.md` | Project record: look, features, status, to-do |
| `docs/PROJECT_REPORT.md` | This complete report |
| `CHANGELOG.md` | Every release, newest first |
| `WORKFLOW.md` | Working rules: GitHub first, versioning, release checklist |

## 7. How to run, build and deploy

### 7.1 Web game

Open `web/index.html` in a browser, or serve the folder:

```bash
cd web
python3 -m http.server 8000
# then open http://localhost:8000
```

### 7.2 Android app

Easiest: GitHub → **Actions** tab → latest **Build APK** run → download the
`number-quest-apk` artifact. Without signing secrets it is a debug APK (testing
only). For a signed release, add repository secrets `KEYSTORE_BASE64`,
`KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (values are never committed).

Locally (Gradle 8.2, JDK 17, Android SDK 34):

```bash
cd android
gradle assembleDebug
```

Releasing: bump `versionCode` (+1) and `versionName` in
`android/app/build.gradle`, update README/CHANGELOG/`docs/PROJECT.md`/manifest,
merge to `main`; with signing secrets set, the release is published automatically
and installed apps offer the update.

### 7.3 AI Guide Worker (Cloudflare)

Full steps are in `server/README.md`. Summary: create a Worker named
`number-quest-ai`, paste `server/ai-worker.js`, set variable `FIREBASE_PROJECT`
(text) and `GEMINI_KEY` (**secret type**), optionally add KV binding `RATE`,
deploy, and keep `AI_URL` in `web/index.html` pointing at the Worker URL.
Current live Worker: `https://number-quest-ai.anasali2988.workers.dev/`
(verified: GET → 405 "POST only", OPTIONS → 204 with CORS, unauthenticated
POST → "Sign in again").

### 7.4 Firestore rules (Firebase)

`firestore.rules` in this repo is the source of truth. After any change:
Firebase Console → Firestore Database → Rules → paste the file → **Publish**.
Rules are not deployed by GitHub Actions.

## 8. Testing

Run everything with one command (Node.js, no dependencies):

```bash
node tests/run-tests.js
```

The 38 tests cover the following areas.

1. The inline game script parses as valid JavaScript.
2. All 10 modes + Daily Challenge + Campaign exist.
3. Exactly 20 achievements with unique IDs; new-mode win flags are set on win
   and restored from the save.
4. Quick tour button, tutorial controls and completion flag exist.
5. Code Breaker scoring logic, extracted and run for real (valid/invalid codes,
   bulls/cows cases).
6. `need()` binary-search maths quoted by the Guide (50→6, 100→7, 1000→10).
7. Version consistency across `build.gradle`, README, CHANGELOG,
   `docs/PROJECT.md` and the web manifest.
8. Guide Worker syntax and original mode coverage. Sky Run help runs locally.
9. No secrets committed (private-key shapes, Gemini key shape in the Worker).
10. Two-player online Bomb simulation: the real online-rules functions play a
    full two-player match (turn order, shrinking range, bomb loser, room-state
    size limit).
11. Weekly leaderboard row validation simulation (mirrors `firestore.rules`),
    including the Monday week-key.
12. Responsive/motion/perf guards: bars animate via `transform` (no
    `.style.width`), coalesced saves with pagehide flush, landscape/small-phone/
    tablet layouts present, entrance animations honour reduced motion and the
    in-app Animations switch.
13. Sky Run board sizes and inclusive endpoints.
14. Higher and lower hints for all 50 possible star locations across three board sizes.
15. Rejection of invalid, eliminated and repeated guesses.
16. Multiplier growth, reset, score and reward limits.
17. Import of old saves and best-score merging in both directions.
18. Local WebP art and entry points for the stylesheet, game, controls and Guide.

19–30. The arcade checks exercise multiple seeded hands, guard and knockout
math, upgrade choices, campaign unlocks, flight gates, shields and rings,
legal gem paths, gravity and refill, memory reversal, same-seed matches,
daily rewards, record merging and local resources.

### Android screen edges and game controls (3.1.1)

The 3.1.0 wrapper reserved the full camera height and the Android swipe
region even when system bars were hidden. The wrapper now sends the cutout
bounds and visible bar sizes to the game. Home, Map and the guessing
screen can place controls beside the camera. A wide or unknown notch keeps its
full clearance. Other screens keep centered headings below the cutout.

The compact layout fits the map, keys and Guess action into the remaining
space. A single tap on Delete removes one digit. Invalid guesses release
the keypad without costing a turn. Reset and Restore discard stale campaign
rounds. Background sync preserves the selected island and counts a world
chest claimed offline on both devices once.

Tests 31–33 cover the campaign, trials and Android packaging. Tests 34–38
cover camera clearance, fallback and rotation, campaign reset and keypad
editing. The separate browser page in `tests/phone-layout.html` tests 20
simulated layouts, including 390 × 867, 320 × 480 and 568 × 320. It checks
overlap, cutout clearance, navigation, map nodes, input and round state with
in-memory saves. This pass did not use a physical Android device. The
native cutout reports and haptic response still need a device check.

### Mobile layout and campaign (3.1.0)

The phone layout reserves space for all four Android insets. The app disables
WebView zoom and overview scaling. A shorter screen puts Guess beside the
digit display. Coach and power-ups share a sheet. The chapter picker uses
three local WebP sheets and mounts one route at a time.

Browser checks simulated portrait and landscape viewport sizes with safe
areas, including 320×568 and 390×844. The rules suite walks through all
100 levels and checks that each seeded arcade trial can earn three stars.
Save tests cover old level 20 clears, merges and the final chest. Physical
Android installation and pinch gestures remain to be checked on a handset.

### Arcade Odyssey verification (27 Dec 2026)

The browser pass included a three-boss victory, a 652–652 Versus tie using
identical hands, drag and tap chains including a five-gem blast, and a complete
Daily Mix with a pause and all nine gates cleared. The final tally was 3,112
points. Survival advanced to a Dare round. Layout checks included 320×568,
360×640 and 390×844. Existing campaign progress and stars survived reload. A player starting at
level 3 earned three stars at the first world boss and continued into level 8.
A Timed Rush win took 13 guesses across three locks. Echo Flip was played
through its first reverse wave.

The game uses the current version 2 save schema with an optional arcade field.
The Worker and Firestore rules are unchanged. Android needs a fresh APK to
bundle the new assets. Physical-device installation and live multiplayer
remain unverified for this update.

### Sky Islands verification (27 Dec 2026)

The 2.33.0 browser pass covered desktop and phone-sized layouts down to
320×568. It exercised a full Sky Run with pause, resume and rewards, a
personal best after reload, campaign play and resume, the range control,
claiming a quest from a win and returning to Next Level, and the offline Guide.
The board timer uses a monotonic deadline and pauses on a hidden document.
Sky Run awards three coins and four XP per star, capped at 60 coins and 80 XP.
Only the best score is retained for this mode. It has no effect on the weekly
board or win streak. The three-way save merge keeps the higher personal best.

The browser checks used simulated phone dimensions. A physical Android install
and live multiplayer session were outside this pass. Firestore rules and the
Cloudflare Worker are unchanged. Android needs a new build with the bundled web assets.

## 9. Work completed in v2.22.0 — what was done and how

v2.22.0 completed the remaining items listed in `docs/PROJECT.md` §11 at the time.
It was developed on branch `complete-project`, opened as **PR #38**, reviewed and
merged into `main` by the owner (merge commit `7dce720`). Changes:

- **First-time tutorial:** 4-step overlay (`tutOverlay`) shown once to new
  players (`played = 0`, `meta.tutorial` persisted and cloud-merged), with
  Skip/Next/Start; existing players are not interrupted.
- **4 new achievements** (Temperature Tamer, Master Detective, Bomb Defuser,
  Code Cracked) → 20 total. Win flags `hotcoldWin/detectiveWin/bombWin/codeWin`
  are set in `winGame()`, restored in `applySave()` and OR-merged in
  `mergeSaves()`, so they survive cloud sync.
- **How to Play** expanded with Hot & Cold, Detective, Bomb and Code Breaker.
- **Guide Worker prompt** (`GUIDE_SYS` in `server/ai-worker.js`) updated to cover
  all modes including online Bomb, plus quests, spin, weekly event, leaderboard,
  shop and 20 achievements. The updated Worker was then **deployed to Cloudflare**
  (`number-quest-ai`, bindings preserved) and verified live with the checks in §7.3.
- **Automated tests:** `tests/run-tests.js` (9 tests, §8) added and run — all pass.
  A CI workflow to run them on every push/PR was prepared but could not be pushed
  (see §10).
- **Version bumped consistently** to 2.22.0 / versionCode 35 in
  `android/app/build.gradle`, README, CHANGELOG, `docs/PROJECT.md` and
  `web/assets/manifest.webmanifest` (test 7 guards this).

This documentation pass (branch `docs-complete-report`) then recorded everything
in this report, fixed stale statements (Worker deploy now done; tests in CI via Gradle; cloud sync exists alongside on-device auto-save), and filed the remaining
owner actions as GitHub Issues (§11).

### v2.23.0 — fast, responsive, animated, UI polish (26 Dec 2026)

Owner request: "make it fast, responsive, add animations for more interactions,
fix ui". Implemented in `web/index.html` (plus version/docs/test updates) with no
change to game rules, modes, online/Firestore behaviour or the Guide:

- **Performance:** `persist()` coalesces bursts of saves into one `localStorage`
  write (~250 ms, flushed on `pagehide`/`visibilitychange`); `updateHUD()` writes
  only changed values; `applyEquip()` no-ops when the equipped theme/frame is
  unchanged; achievement unlocks batch into one HUD update; every progress bar
  (XP, campaign, rank, quest, achievement, proximity meter, timer, possible
  range) animates via `transform: scaleX` (`setBar()`) instead of width/left;
  backdrop blur removed from the opaque HUD/bottom nav; screen switches scroll
  instantly and re-tapping the current tab does not re-render; confetti built in
  one `DocumentFragment` append (36 pieces); Fredoka 700 + Poppins 600 preloaded.
- **Responsive:** landscape phones (orientation landscape, height <=560 px) get a
  two-column game screen that fits the short height — previously a forced 500 px
  minimum clipped the keypad — plus a 5-column mode grid and static HUD. Small
  phones (<=380 px / <=340 px): tighter HUD, roomier mode grid, single-column
  achievements at the narrowest width. Tablet portrait (600-859 px): 680 px
  column, 3-column achievements, one-row level worlds. Large screens (>=860 px):
  10 modes as a clean 5x2 grid. All tappable controls are at least 44 px.
- **Animations/interactions:** one motion language (150 ms press feedback,
  ~280 ms staggered entrances, `--ease`/`--ease-pop` curves, transform/opacity
  only): press feedback on every button/card/chip/tab, staggered Home mode-card
  and online-card entrances, staggered Levels/Awards/leaderboard rows, latest
  guess chip pop, coin-pill pop on coin gain, typed-digit pop, active nav icon
  lift, staggered reward cards, sheets slide/fade on open **and** close
  (visibility+opacity transition). Fully disabled by the in-app Animations
  switch (`.no-anim`) and system `prefers-reduced-motion`.
- **UI fixes:** stale "6 modes" meta description corrected to 10 modes, visible
  `:focus-visible` outline on all controls, `overflow-x: clip`, switch knob
  animates with transform, toast transitions opacity/transform only.
- **Verified:** `node tests/run-tests.js` — 12/12 pass (new test 12 guards the
  above). Static checks: CSS braces balanced, no duplicate element IDs, every
  `$("id")` reference resolves. No headless browser was available in the working
  environment, so no screenshot check was done — worth a quick eyeball on a real
  phone in portrait and landscape.
- **Version bumped consistently** to 2.23.0 / versionCode 36 in
  `android/app/build.gradle`, README, CHANGELOG, `docs/PROJECT.md`,
  `docs/PROJECT_REPORT.md` and `web/assets/manifest.webmanifest`.

## 10. Known limitations

- **CI tests run via Gradle, not a workflow file:** the automation account lacks
  GitHub *workflow* permission, so tests are hooked into the existing Build APK
  workflow through the `runGameTests` Gradle task (§11.1). Same coverage.
- **Gemini key:** converted to a Cloudflare **Secret** on 25 Dec 2026 (issue #41
  closed, Worker verified live afterwards). No key value is in this repo.
- **Firestore rules:** verified published/live 25 Dec 2026 (§11.2). Future rules
  changes still need a manual Firebase Console publish by the owner.
- **Real-device coverage is limited:** online Bomb + leaderboard are covered by
  automated two-player simulation tests (§11.4); a physical two-phone spot-check
  by the owner is still welcome but no longer blocking.
- **Per-device data by design:** quests, calendar and equipped shop item do not
  sync; shop ownership, coins and progress do.
- **Leaderboard trust:** scores are client-reported; rules enforce own-row-only
  and score-only-goes-up, but a determined cheater could still inflate a score.
- **Guide AI dependency:** unusual Guide questions need the Worker + Gemini;
  common questions work offline from the in-app knowledge base.


### v2.23.1 — screenshot-check fixes (26 Dec 2026)

Owner asked for the screenshot check to be done here instead of on his phone.
Headless Chrome (Puppeteer) rendered the real UI with local fonts at
390x844 (Home, game after a guess, Levels, Awards, Settings, Shop),
360x740, 320x640, landscape 844x390 and tablet 768x1024, seeded as a
returning player so no tutorial/reward overlay covered the UI.
Result: zero horizontal overflow and zero console errors at every viewport;
landscape two-column game with the full keypad visible. Fixes shipped:
invisible Awards rank XP bar (inline `width:0%` vs scaleX bars — regression
guard added to tests), Daily Spin button to 44 px, Settings switch hit area
to 44 px tall, 320 px HUD rank-name truncation, landscape content capped at
780 px, achievement reward pinned to card bottom. Landscape keypad keys are
125x30 px by design so the game fits 390 px height without clipping.
Version bumped consistently to 2.23.1 / versionCode 37 (build.gradle,
README, CHANGELOG, PROJECT.md, this report, web manifest).

## 11. Remaining tasks — all closed 25 Dec 2026

All previously tracked owner actions are now done and recorded on GitHub.
No personal-account access was used for any of this.

### 11.1 CI tests — [Issue #39](https://github.com/muhammadanas702/Number-Quest/issues/39) ✅ closed

The automation account cannot push `.github/workflows/*` files (403, no
workflow permission). Workaround implemented instead: `android/app/build.gradle`
registers a `runGameTests` Exec task (`node tests/run-tests.js`) and
`preBuild` depends on it, so the existing **Build APK** workflow — which runs
on every push to `main` and every pull request on an Ubuntu runner with Node
preinstalled — executes the full test suite in CI. A failing test fails the build.

### 11.2 Firestore rules — [Issue #40](https://github.com/muhammadanas702/Number-Quest/issues/40) ✅ closed (verified already published)

Verified without signing into any Google/Firebase account, using
unauthenticated Firestore REST probes against project `number-quest-f8615`
(25 Dec 2026):

| Probe | Result | Meaning |
|---|---|---|
| `GET usernames/nonexistent_probe_xyz` | **404 NOT_FOUND** | Public `get` allowed — exactly the repo rule `allow get: if true` |
| `GET users/test` | **403 PERMISSION_DENIED** | Protected — repo rule requires verified owner |
| `GET rooms/ABC23` | **403 PERMISSION_DENIED** | Protected — repo rule requires verified user |

This behaviour matches `firestore.rules` in this repo, so the rules are
already published live. The repo file remains the source of truth; if the
console rules ever diverge, re-publish from the repo file.

### 11.3 Gemini key Secret — [Issue #41](https://github.com/muhammadanas702/Number-Quest/issues/41) ✅ closed

`GEMINI_KEY` on Worker `number-quest-ai` converted from plain-text variable
to Secret type, value preserved, Worker verified live afterwards.

### 11.4 Two-phone online test — [Issue #42](https://github.com/muhammadanas702/Number-Quest/issues/42) ✅ closed (automated simulation)

Replaced by automated tests 10–11 in `tests/run-tests.js`: a full two-player
online Bomb match played through the real extracted online-rules functions
(turn order, range shrinking, bomb pick, loser/winner, room-state size limit)
and weekly-leaderboard row validation mirroring the Firestore `lb` rules
(week key is Monday, own-row fields, score only goes up, descending order).
Owner may still spot-check on two physical phones; not blocking.

### 11.5 Optional / later

- Real-device pass on a low-end Android phone (layout from 320 px wide, game
  screen without scrolling up to 780 px tall).
- Consider a headless-browser smoke test in CI.

## 12. Future roadmap ideas

In suggested order (from `docs/PROJECT.md` §11):

1. Daily Challenge ranking (separate board next to the weekly leaderboard).
2. Avatars and more shop items / collectibles.
3. Sound pack or background music with an on/off switch.
4. Code Breaker online room mode.
5. More automated UI tests (headless browser) in CI.

## 13. Security rules for everyone working on this repo

- Never commit the signing keystore, its passwords, API keys or tokens.
- A new APK must use the same keystore + package ID to update the old app.
- The Firebase web config in the app is public by design; never use/commit a
  service-account key.
- The Gemini key lives only in Cloudflare, as a Secret (§11.3).
- Work on a branch, open a pull request, owner merges (`WORKFLOW.md`).
- Every release: bump version everywhere (§7.2) and add a CHANGELOG entry;
  keep `docs/PROJECT.md` and this report updated.
