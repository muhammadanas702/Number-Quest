# Number Quest — Project Record

The single place that records what Number Quest is, how it looks, how it is built,
what has been done, and what is still to do. Keep it updated with every release.

- Repository: `muhammadanas702/Number-Quest`
- Current version: **2.21.0** (Android versionCode 34)
- Owner: Muhammad Anas (GitHub `muhammadanas702`)
- Package ID: `ai.muse.numberquest.twa`

---

Detailed documents: [ARCHITECTURE.md](ARCHITECTURE.md) (how it is built),
[DESIGN.md](DESIGN.md) (look and rules), [ROADMAP.md](ROADMAP.md) (plan and status).

## 1. What the game is

A number-guessing game that grew into a full casual game: 10 play modes, a 20-level
campaign, online rooms for up to 6 friends, daily quests, a weekly leaderboard, a shop,
and an in-app Guide. It runs as one web page (`web/index.html`) and as an Android app
(a WebView wrapper with the game bundled inside, so it works offline).

## 2. Look and theme ("Candy Pop")

- Bright, playful, rounded. Sky-blue to cream gradient page background
  (`#7fd8ff` to `#c9f1ff` to `#fff3d6`), white rounded cards, chunky 3D buttons with a
  darker bottom edge.
- Fonts (bundled, no internet needed): **Fredoka** for headings and big numbers,
  **Poppins** for body text. Licences are in `web/assets/fonts/`.
- Icons: a custom SVG sprite. Coloured icons are named `a-*` (target, clock, bot, leaf,
  online, swap, heart, gift, coin, flame, home, map, trophy, gear, lock, parity, narrow,
  plus, eye, zap) and line icons `i-*`. Professional icons, no emojis in the UI.
- Every mode has its own colour on its Home card and mode chip (`.m-<mode>`).
- Accent colours: green for Play and success, amber for rewards and coins, coral for
  danger, teal for progress.
- Optional shop themes (bought with coins): Sunset, Forest, Grape, Midnight. Badge frames:
  Fire, Ice, Rainbow, Royal.
- Layout rules we follow: no wasted empty space, everything scales from 320 px wide
  phones up, the game screen fits without scrolling on phones up to 780 px tall, a bottom
  navigation bar (Home, Map, Play, Awards, Settings) on every screen except the game
  and the Guide chat.
- Game feel ("juice"): coloured dots on the range bar for every guess, screen flash and
  jingle on win or lose, vibration, confetti, reward numbers that count up. Sound,
  vibration, animations and confetti can each be switched off in Settings.

## 3. Modes

| Mode | What it is |
|---|---|
| Classic | Higher or lower hints. Easy 1-50 (10 tries), Medium 1-100 (8), Hard 1-500 (10), Expert 1-1000 (10) |
| Timed Rush | 60 seconds on the clock |
| AI Duel | Race the AI |
| Zen | Unlimited tries, practice |
| Reverse | You pick a number, the AI guesses it |
| Survival | 3 lives for the whole run, range grows each round |
| Hot & Cold | No higher or lower. You only learn how hot or cold you are and whether you got warmer |
| Detective | A secret from 10 to 99 and 3 to 6 clues. 3 tries. Breaking a clue costs nothing |
| Bomb | Take turns with the AI picking safe numbers. Whoever picks the bomb loses. The AI plays the best move on Hard |
| Code Breaker | Crack 4 different digits in 10 tries. Bulls and cows feedback (Mastermind style) |
| Daily Challenge | Range 1-200, 8 tries, once a day |
| Campaign | 20 levels in 3 worlds, up to range 2000, stars per level |

Online rooms (2 to 6 players, 5-letter code, verified email needed): **Race**,
**Think & Guess**, **Bomb**.

## 4. Progression and rewards

- Points, coins and XP per win. XP gives levels. Ranks: Novice 1, Explorer 3, Hunter 5,
  Strategist 8, Mastermind 12, Legend 18.
- Win-streak combo: x1.5 at 3 wins, x2 at 6 wins.
- Power-ups (coins): Parity 15, Narrow 30, +1 Try 40, Reveal 60.
- 16 achievements.
- 3 Daily Quests (change every day, claim coins).
- Daily Spin: one free spin a day, 10 to 250 coins.
- Weekly event: one mode pays double coins, changes every Monday.
- 7-day win calendar and days-in-a-row count.
- Weekly Leaderboard: top 20 by points earned this week (needs an account with a username).
- Shop: 4 themes and 4 badge frames. Purchases sync with the account.
- Share result button (short text with the guess bar).
- Smart Coach (optional): shows the best guess.

## 5. Accounts, cloud and online

- Firebase project `number-quest-f8615` (Spark plan), used through REST only. Email
  verification is required. Usernames are unique.
- Cloud sync is a three-way merge of the save, so progress follows the player to any device.
  Quests, calendar and equipped shop item are per device (by design); shop ownership,
  coins and progress sync.
- Online rooms live in Firestore `rooms/{code}` with compare-and-set updates (`updateTime`
  preconditions), 1 second polling, optimistic one-call guesses.
- `firestore.rules` in the repo is the source of truth. Whenever it changes it must be
  published in the Firebase Console (Firestore Database > Rules > Publish). Blocks:
  `users`, `usernames`, `rooms`, `lb` (weekly leaderboard).

## 6. The Guide (help chat)

- Full-screen chat opened from Home or Settings. Most questions are answered instantly
  inside the app from a built-in knowledge base (English and Roman Urdu), including
  tips, stats and "how many guesses for range N" maths. Off-topic questions are refused.
- Other questions are sent to a Cloudflare Worker (`server/ai-worker.js`) that checks the
  Firebase login and streams a Gemini answer. 40 questions per player per day.
- The Gemini key lives only as the Worker secret `GEMINI_KEY`. It is never in the app or
  in this repo. Setup steps are in `server/README.md`.
- The Worker prompt does not know the newest modes yet; the in-app knowledge base does.

## 7. Code map

```
web/index.html            the whole game (HTML, CSS, JS in one file)
web/assets/               fonts, icons, logo, manifest
android/                  WebView wrapper, bundles web/ into the APK
.github/workflows/        build-apk.yml (builds on every PR, releases on merge to main)
server/ai-worker.js       Guide server (Cloudflare Worker)
firestore.rules           Firestore security rules
README.md                 short intro
WORKFLOW.md               how we work
CHANGELOG.md              every release
docs/PROJECT.md           this file
```

Main parts inside `index.html`: `MODES`, `cfg()` (per-mode settings), `newGame()`,
`doGuess()`, `winGame()`, `loseGame()`, `renderHistory()`, the online rooms module,
the Guide module, quests, shop, leaderboard, Bomb AI (dynamic-programming table for
optimal play), Detective clue generator, Code Breaker scorer.

## 8. How we work

- GitHub is the source of truth. Work happens on a branch, goes in as a pull request,
  and the owner merges it. Details in `WORKFLOW.md`.
- Each release bumps `versionCode` and `versionName` in `android/app/build.gradle`,
  `README.md`, the top of `CHANGELOG.md` and `web/assets/manifest.webmanifest`.
- Pull requests build a debug APK. Merging to `main` publishes release `v<version>`;
  installed apps then show an update popup. No manual APK build is needed.
- Commits and pull requests carry the owner's GitHub identity.
- Large jobs are split into small Parts so each fits one chat session.

## 9. Security rules

- Never commit the signing keystore, passwords, API keys or tokens.
- A new APK must be signed with the same keystore and package ID to update the old app.
- The Firebase web config is public by design. The service-account key is never used.
- The Gemini key stays only in Cloudflare.

## 10. What has been done (by version)

| Version | What |
|---|---|
| 1.x / 2.0 | Core game, modes, campaign, coins, XP, ranks, power-ups, achievements, auto-save |
| 2.1-2.5 | Icons, Android build, Candy Pop design, in-app update, rewards, UI audit |
| 2.6 | Accounts, email verification, usernames, cloud sync |
| 2.7-2.8 | Play Online (Race, Think & Guess) |
| 2.9-2.10 | AI Coach |
| 2.11 | Up to 6 players online, logic fixes (campaign level reset bug) |
| 2.12 | Faster rooms, no lost taps |
| 2.13 | "Ask the Guide" chat, instant local answers, faster AI |
| 2.14 | Hot & Cold, Detective, Bomb modes |
| 2.15 | Game feel: guess dots, flashes, jingles, count-up rewards |
| 2.16 | Daily quests, share result |
| 2.17 | Weekly leaderboard (Firestore rules changed) |
| 2.18 | Shop: themes and badge frames |
| 2.19 | Bomb online, small-screen polish |
| 2.20 | Weekly event, streak calendar |
| 2.21 | Code Breaker mode, Daily Spin |

Full detail is in `CHANGELOG.md`.

## 11. What is left to do

Owner actions
- [ ] Publish the latest `firestore.rules` in the Firebase Console (needed for the
      weekly leaderboard).
- [ ] Deploy the current `server/ai-worker.js` on Cloudflare (Cloudflare sign-in was not
      working; the app works without it, only AI answers for unusual questions are missing).
- [ ] Test online Bomb and the leaderboard with a friend on two real phones.
- [ ] Optional: rewrite old commits that still show "Claude" as author (PR 24 to 26).
      Risky on `main`; only with a safe method.

Ideas, in the order we suggest
1. First-time "How to play" tutorial for new players (research says the first minute
   decides retention).
2. Update the Worker prompt with the newer modes (Hot & Cold, Detective, Bomb, Code Breaker).
3. Daily Challenge ranking (a separate board next to the weekly one).
4. Avatars and more shop items; collectibles.
5. Achievements for the new modes.
6. Sound pack or background music with an on/off switch.
7. Code Breaker online room mode.
8. Real-device testing pass on low-end Android phones.

## 12. Known limits

- Tested in a headless browser and with mocked servers, not on many real devices.
- Quests, calendar and equipped theme are stored per device, not in the cloud.
- The leaderboard is client-reported (score only goes up, own row only), so a determined
  cheater could still inflate a score.
- The AI part of the Guide needs the Worker deployed.
