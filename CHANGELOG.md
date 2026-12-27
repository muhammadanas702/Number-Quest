# Changelog

## 3.1.1 — Android screen edges and controls (27 Dec 2026)

- Home, Map and the guessing screen use the space beside phone cameras when there is room. Hidden Android navigation bars no longer leave a blank strip below the controls.
- Short screens keep the keypad, map and arcade controls clear of the navigation bar. World paths have more space between levels.
- Delete removes one digit. Clear resets the entry. Rejected guesses free the keypad without spending a turn. Key taps respect vibration preferences.
- Timed Rush stops on Home and resumes with the remaining time. Bomb hides the coach during the AI turn.
- Reset and Restore clear stale campaign resumes. Background sync preserves the selected island and prevents duplicate world chest rewards.
- Android versionCode 53. Added browser checks for 20 display configurations and expanded the automated suite to 38 tests.

## 3.1.0 — Island campaign (27 Dec 2026)

- Phone home has five navigation buttons, three mode tabs and a Daily menu.
- The keypad has illuminated digit slots, touch feedback, larger keys and a Hints panel.
- Android disables WebView zoom and reserves the cutout and gesture areas.
- Travel through 100 levels across 11 illustrated worlds. The eight new islands each include three arcade trials and a boss. Retry a trial on the same course.
- Existing saves retain stars and chests. Players who cleared level 20 continue at 21.
- Android versionCode 52. Added campaign, trial and Android checks.

## 3.0.0 — Arcade Odyssey (27 Dec 2026)

- Fight Grub, Frostbite and Inferno with number cards in Dragon Raid. Pick upgrades between bosses.
- Fly through changing gates in Comet Dash, draw chains in Gem Link and play patterns in reverse in Echo Flip.
- Daily Mix rotates through three seeded short games each day. Versus lets two players take turns on the same device.
- Collect up to 15 arcade stars and unlock prism engines. Personal bests and the daily bonus record travel with the existing save.
- Campaign levels 7, 14 and 20 are boss battles. Timed Rush now requires three locks. AI Duel shares rival clues. Survival offers Scout or Dare after each round.
- Added illustrated local artwork, two quest types, accessible tap controls and offline English and Roman Urdu help. Original modes are available by swiping the Arcade cards.
- Web and Android version 3.0.0, Android code 51. No changes to the Worker, Firestore rules or signing.

## 2.33.0 — Sky Islands (27 Dec 2026)

- Added Sky Run, a 45-second star hunt with growing boards, a ×4 multiplier, rewards and a saved personal best. Play with touch, mouse or keyboard.
- Rebuilt Home around original floating islands, illustrated mode buttons, a new logo and a bottom bar with a Sky Run shortcut. All seven WebP files ship with the game.
- Tap or drag the range bar to choose a guess in supported modes. The crystal shows feedback and spent power-ups dim.
- Resume an unfinished round from Home during the same session. Closing Quests on a win returns to the results and Next Level.
- Open Rewards and the five-step Quick tour when you want them. The Guide answers Sky Run questions locally in English and Roman Urdu.
- Updated dialog focus, reduced motion and compact layouts. Added six tests for scoring, progression, saves and bundled assets.
- Android versionCode 50 bundles the new game. Firestore rules and the Cloudflare Worker are unchanged.

## 2.32.0 — Online lobby goes wild (27 Dec 2026)
- Entry screen: a radar hero with pulsing rings and friends orbiting the globe, three mode cards (Race, Think & Guess, Bomb), and a shiny Create room button.
- Join with five code boxes that fill as you type, with a key-pop animation and sound; they turn green when the code is complete.
- Lobby: the room code is a ticket with five big tiles that pop in, plus Copy and a new Share button (system share sheet on phones).
- Players get coloured avatars, a crown for the host, a pop-in when someone joins, and dashed "Waiting..." slots for friends still to come.
- Mode picker with icons and a tick on the chosen one; the Start button shines when you can start.
- In a match: your turn is a pulsing green pill, the active player glows, guess history is colour-coded (higher/lower/hit) and slides in. Bomb matches get a red pulsing range card, Think & Guess a purple one.
- Winning an online match shows spinning golden rays behind the trophy.
- Game logic, Firestore and rules are unchanged. All motion obeys Settings > Animations and reduced-motion.

## 2.31.0 — Settings redesign (27 Dec 2026)
- Profile hero on top: level badge with an XP ring, name, rank, coins, wins and best streak. Tap it to open the Rank ladder.
- Preferences: tap anywhere on a row to flip it. The icon wiggles and you get live feedback: a chime for Sound, a buzz for Vibration, confetti for Animations, a toast for Coach. Bigger, smoother switches.
- Help is now four colourful tiles (How to Play, Ask the Guide, Pro Strategy, Install).
- Save & Data grouped in one card with short descriptions; Danger zone below.
- Reset All Progress is now safe: it needs a second tap, and an "Undo reset" button brings everything back (on this device).
- The footer shows the real version number (it said v2.7). Tap it five times for a surprise.

## 2.30.0 — Awards come alive (27 Dec 2026)
- Tap any award: a detail sheet opens with a big medal, an animated progress ring and bar, the reward, and a "Play <mode> now" button that starts the right mode. Unlocked awards celebrate with confetti and a jingle.
- "Next up" card on top of Awards: the award you are closest to; tap it for details.
- Tap the rank card: Rank ladder with every rank, where you are, and how many levels to the next ones. The level badge bounces.
- Rings animate from zero and Stats numbers count up when you open the page or switch tabs.
- New award unlock popup (drops from the top with confetti and coins) wherever you are in the game, instead of a plain toast. Several unlocks queue one after another.
- Sparkles twinkle on the rank card. All motion obeys Settings > Animations and reduced-motion.

## 2.29.0 — Awards, Stats and Scores redesign (27 Dec 2026)
- Rank card: big level badge with an XP ring, rank name, shimmering XP bar.
- Awards: summary card (percent unlocked, coins earned from awards), filter chips (All / In progress / Unlocked), progress ring around each award icon, closest-to-done awards first, golden shimmering cards for unlocked ones.
- Stats: colour-coded cards with icons, a win-rate ring, and a new Campaign stars card.
- Scores: gold, silver and bronze medals, nicer empty state, and a Weekly leaderboard button.
- All motion obeys Settings > Animations and reduced-motion.

## 2.28.1 — campaign reset is safe now (26 Dec 2026)
- Reset campaign needs a second tap ("Tap again to confirm"); it cancels itself after a few seconds.
- Before resetting, your progress is saved on the device. A green "Restore Level N · X stars" button appears on the Map; tapping it brings back your levels and stars (and keeps anything new you earned since).
- Fixed: a reset on a guest (not signed in) device was not always saved to storage; it is now.

## 2.28.0 — Campaign map: scenery and life (26 Dec 2026)
- Every world now has its own scenery: drifting leaves (World 1), embers (World 2) and crystals (World 3) over soft hills.
- Quick stat chips under the hero card: perfect (3-star) levels, levels left to unlock, and stars left for the next chest.
- Cleared worlds get a gold border and a shine; done nodes shimmer; the current node has a spinning dashed ring; stars pop in.
- Locked worlds show a "Clear level N" gate. Tapping a locked level now shakes and tells you which level to clear first.
- Small-phone (320 px) banner fixes. All motion obeys Settings > Animations and reduced-motion.

## 2.27.0 — Campaign map: adventure path (26 Dec 2026)
- Map screen rebuilt as an adventure path: a hero card with progress ring, stars and a big Continue button, then three themed worlds (Warm-Up, Hunter, Expert).
- Levels are round nodes on a winding road; the road fills with colour up to your current level. Done = green with stars, current = pulsing orange with a PLAY bubble, locked = grey. Level 7, 14 and 20 are BOSS nodes.
- Each world banner shows stars earned and its chest (tap when ready to claim).
- Opening the map scrolls to your current level. Motion is transform/opacity only and obeys Settings > Animations and reduced-motion.

## 2.26.0 — wow layer: motion and celebration (26 Dec 2026)
- Floating bubbles and twinkling sparks drift behind every screen.
- Logo waves and shines; PLAY button has a shimmer sweep and a nudging arrow; mode icons bob; the Daily Spin tile wiggles when a spin is ready; the weekly event strip shimmers.
- Game orb sends a ripple ring on every guess and a triple gold burst when you win.
- Result sheet: rotating light rays behind the trophy, stars pop in one by one, rewards rise in.
- All motion is transform/opacity only and is switched off by Settings > Animations and by the system reduced-motion setting.

## 2.25.1 — first-run flow and result sheet (26 Dec 2026)
- Fixed: on the very first launch the Welcome tutorial and the Daily Reward popup opened on top of each other. Now only one popup shows at a time: tutorial first, then the welcome reward.
- Result sheet: shows your next quest ("Quest: Win 2 games (1/2)") and turns gold with "A quest is ready" when you can claim; tap it to open Quests.
- Result sheet buttons: Play Again, then Share and Home side by side. On short phones the sheet is compacted so every button is visible without scrolling.

## 2.25.0 — cleaner, shorter Home (26 Dec 2026)
- Home is now grouped into Today, Game modes and More, and is about 45% shorter (847 px instead of 1525 px), so almost everything is reachable without long scrolling.
- Today row: Daily Challenge, Daily Spin and Quests as three tiles with red dots when something is ready. Quests open in a sheet.
- Weekly event is a slim strip; tapping it starts that mode.
- Modes are split into two tabs: Classic (6) and Brain twists (4), with a small slide-in animation.
- The four big banners became one row of quick buttons: Online, Leaderboard, Shop, Guide.
- Candy Pop colours, buttons and all game features are unchanged.

## 2.24.1 — Candy Pop look restored (26 Dec 2026)
- The flat grey "clean interface" restyle from 2.24.0 is removed. The colourful Candy Pop look is back: sky-blue background, chunky 3D buttons, colour-coded mode cards, big orb. All 2.22 to 2.23.1 features, speed and layout fixes are kept.

## 2.23.1 — screenshot-check fixes (26 Dec 2026)

Headless-Chrome screenshot check of v2.23.0 (portrait 390x844, small 360x740,
tiny 320x640, landscape 844x390, tablet 768x1024; Home, game, Levels, Awards,
Settings, Shop) found and fixed:

- **Awards rank XP bar was invisible:** it still carried inline `width:0%`,
  which overrode the v2.23.0 `transform: scaleX` bar rule. Now
  `transform:scaleX(0)` like every other bar, with a regression guard in
  `tests/run-tests.js`.
- **Touch targets:** Daily Spin button raised to 44 px tall; Settings switches
  keep their 56x34 look but gained an invisible 44 px-tall hit area.
- **320 px HUD:** rank name no longer truncates ("Guest · Expl…") — tighter
  avatar/pills/name at <=340 px.
- **Landscape home:** content column capped at 780 px instead of stretching
  full-width; the two-column game screen and fully visible keypad unchanged.
- **Achievement cards:** reward pinned to the card bottom so rows align.
- Verified: zero horizontal overflow and zero console errors at every
  viewport above; landscape keypad fully visible (keys 125x30 px — wide but
  shorter than 44 px so the game fits 390 px height without clipping).
  No game rules or features changed.

## 2.23.0 — fast, responsive, animated, UI polish (26 Dec 2026)

Owner request: "make it fast, responsive, add animations for more interactions, fix ui".
No game rules, modes, online/Firestore behaviour or Guide integration changed.

- **Faster:** saves are coalesced — a burst of HUD updates (win, achievements, quests)
  becomes one `localStorage` write instead of blocking every tap, flushed on
  pagehide/hidden so nothing is lost. The HUD only writes values that changed, and
  shop-theme application is skipped when nothing changed. All progress bars (XP,
  campaign, rank, quests, achievements, proximity meter, timer, possible-range)
  animate with GPU-friendly `transform: scaleX` instead of layout-triggering width.
  Removed backdrop blur from the opaque HUD/bottom nav (it cost GPU on every scroll
  frame), screen switches scroll instantly instead of smooth-scrolling a fresh
  screen, re-tapping the current tab no longer re-renders it, confetti is built in
  one fragment append, and the two main fonts are preloaded.
- **Responsive:** landscape phones now get a two-column game screen that fits the
  short height (before, a forced 500 px minimum clipped the keypad). Small phones
  (<=380 px, <=340 px) get a tighter HUD and roomier mode grid; tablet portrait
  (600-859 px) uses a wider column with 3-column achievements; large screens show
  the 10 modes as a clean 5x2 grid. Every tappable control is at least 44 px.
- **Animations/interactions:** consistent motion language — 150 ms press feedback on
  every button/card/chip, staggered card entrances on Home/Levels/Awards, latest
  guess chip pops in, coin pill pops when coins increase, typed digits pop, nav icon
  lifts on the active tab, reward cards stagger in, and sheets now slide/fade both
  opening and closing. All transform/opacity only, and fully disabled by the in-app
  Animations switch and the system `prefers-reduced-motion` setting.
- **UI fixes:** page meta description corrected to 10 modes, visible keyboard focus
  on all controls, no horizontal overflow, switch knob animates with transform.
- **Tests:** 12 automated tests, all passing (new responsive/motion/perf guard test).

Also included since 2.22.0 (PR #44, 25 Dec 2026 — all remaining issues closed):

- CI: tests now run on every push/PR via the Gradle `runGameTests` task in the Build APK workflow (issue #39).
- Firestore rules verified already published/live via unauthenticated REST probes; no account access used (issue #40).
- Gemini key converted to a Cloudflare Secret (issue #41).
- Two-player online Bomb + leaderboard automated simulation tests added (issue #42).


## 2.22.0 — tutorial, new achievements, tests
- First-time tutorial: new players get a short 4-step welcome (how to guess, guess the middle, coins/XP/ranks, the 10 modes) with Skip; it shows once and existing players are not interrupted.
- 4 new achievements for the newer modes: Temperature Tamer (Hot & Cold), Master Detective, Bomb Defuser and Code Cracked — 20 achievements in total. Wins in those modes are now tracked in the save and cloud sync.
- How to Play now also explains Hot & Cold, Detective, Bomb and Code Breaker.
- Guide server prompt updated with all modes (Hot & Cold, Detective, Bomb, Code Breaker, online Bomb) plus quests, spin, weekly event, leaderboard and shop. Deployed live to Cloudflare (`number-quest-ai`) and verified.
- Automated tests added (`tests/run-tests.js`, 9 tests, all passing locally). The CI workflow file still needs to be added on GitHub by the owner (exact content in docs/PROJECT_REPORT.md §11.1).

## 2.21.0 — Code Breaker and Daily Spin
- New mode Code Breaker (Bulls and Cows): crack a secret code of 4 different digits in 10 tries. Bulls are right digit in the right place, cows are right digit in the wrong place.
- Daily Spin: one free spin every day (10 to 250 coins), inside the Daily Quests card.
- Code Breaker joins the weekly double-coins rotation and the twist-mode quest.

## 2.20.0 — weekly event and streak calendar
- Each week one mode gives double coins (it changes every Monday). The banner on Home shows which one.
- The Daily Quests card now has a 7-day calendar of the days you won, with a days-in-a-row count.

## 2.19.1 — small-screen polish
- Game screen now fits phones up to 780 px tall without the Guess button dropping off the bottom (it was cut off on 740 px screens).
- Extra compact layout on very small phones (under 640 px tall): tighter keypad, power-ups and header.
- Detective clue list is more compact on small screens.

## 2.19.0 — Bomb online
- New online room mode "Bomb" for 2 to 6 friends: a bomb hides in the range, everyone takes turns picking a safe number, and each safe pick shrinks the range. Whoever picks the bomb (or is left with only the bomb) loses; everyone else wins.
- A shared pick feed shows what each player chose and whether the bomb is higher or lower.
- No Firestore rules change needed.

## 2.18.0 — shop
- New Shop card on Home: spend coins on 4 themes (Sunset, Forest, Grape, Midnight) and 4 badge frames (Fire, Ice, Rainbow, Royal).
- Purchases sync with your account, so they follow you to every device. Which one you use is chosen per device.

## 2.17.0 — weekly leaderboard
- New "Weekly Leaderboard" card on Home: top 20 players by points earned this week. Resets every Monday.
- Needs a signed-in, verified account with a username. Your score only ever goes up.
- Firestore rules changed: publish the new `firestore.rules` (adds the `lb` block).

## 2.16.0 — daily quests and share
- Home shows 3 Daily Quests that change every day (win games, win fast, win on Hard, try a new twist mode). Finish one and tap Claim for coins.
- New "Share result" button on the result screen: shares or copies a short result line with a bar of your guesses.

## 2.15.0 — game feel
- Every guess now drops a coloured dot on the range bar (cold blue to hot red), so you can see your search close in.
- Win and lose now flash the screen and play a short jingle, with stronger vibration.
- Points, coins and XP on the result screen count up with a pop.

## 2.14.0 — three new twist modes
- Hot & Cold: no higher or lower. You only see how hot or cold you are and whether you got warmer than your last guess.
- Detective: a secret from 10 to 99 with 3 to 6 clues (odd or even, divisible by, digit sum, prime and more). You get 3 tries, and a guess that breaks a clue costs nothing.
- Bomb: you and the AI take turns picking safe numbers in a shrinking range. Whoever picks the bomb loses. The AI plays the mathematically best pick on Hard, and the coach shows you the best pick too.
- Fixed: Zen and Bomb no longer add a huge bonus for unused tries.

## 2.13.0 — Ask the Guide chat, faster AI
- New "Ask the Guide" card on Home (and in Settings): a full-screen chat for tips and how to play.
- Common questions (how to play, strategy, power-ups, modes, ranks, coins, online rooms, your own stats, how many guesses a range needs) are answered instantly inside the app, with no server, no sign-in and no waiting. It understands English and Roman Urdu.
- Other game questions go to the AI, and the answer now streams in word by word. The server answers from the fastest model first and gives up on a slow one after 3.5 seconds.
- Questions that are not about Number Quest are politely refused.
- Removed the other AI options: AI Coach buttons on result screens, Rival Bot line, and the own-key setting. The game itself is unchanged.
- Re-paste `server/ai-worker.js` into your Cloudflare Worker to get the streaming Guide.

## 2.12.1 — faster online rooms
- Guess no longer needs repeated presses: a background refresh could silently swallow the tap. Taps are now always accepted.
- Your guess shows up instantly and is saved in the background (one server call instead of two). If someone wrote at the same moment, it retries by itself.
- Rooms refresh every second instead of 1.5 seconds, and an old refresh can no longer overwrite your newest move.
- AI errors now show a short reason in brackets so problems are easy to find.

## 2.12.0 — Rival Bot and Ask the Guide (Part 14)
- Result screen now has a Rival Bot line that reacts to your game. Everyone gets instant local lines; signed-in players (or players with their own key) get a fresh AI line.
- New Settings > Ask the Guide: a small chat that answers only about Number Quest (modes, power-ups, ranks, online play, strategy). Off-topic questions get a polite refusal.
- The server only receives numbers for Rival Bot, and a strict game-only rule for the Guide. Daily limits: 15 coach tips, 25 Guide questions, 60 Rival Bot lines.
- Re-paste `server/ai-worker.js` into your Cloudflare Worker to turn the new features on for everyone.

## 2.11.2 — faster, more accurate AI Coach
- The AI Coach now answers much faster: "thinking" is switched off and the fastest models are tried first, with a short time limit per model.
- The game works out the numbers (biggest mistake, ideal guess) itself, so the AI only words them and cannot get the maths wrong.
- Re-paste `server/ai-worker.js` into your Cloudflare Worker to get this on the shared server.

## 2.11.1 — logic fixes
- Fixed: a background cloud sync in the middle of a game wiped the current Campaign level. That made valid guesses show "Out of range! Pick between 1 and 50", the screen say "Campaign null", the result screen show a wrong range, and the AI Coach fail.
- Campaign levels, sign out and reset can no longer leave the game in a level-less Campaign mode (it falls back to Classic).
- The AI Coach now uses the exact range the game was played in.

## 2.10.0 — AI Coach for every player

## 2.11.0 — up to 6 players online (Part 13)
- Online rooms now take 2 to 6 players. Host starts when at least 2 have joined.
- Race: everyone guesses the same number in fair rotating turns; the round finishes for all, so ties share the win.
- Think & Guess: every player sets a number once while the others guess; fewest total guesses wins.
- If a player leaves mid-match, the game goes on without them; the last player standing wins. Rematch keeps whoever stayed.
- New Firestore rules for rooms (players list) must be published.

## 2.10.0 — AI Coach for every player
- Signed-in players can use the AI Coach without their own key. A small free server holds the Gemini key (see `server/`).
- Each player gets a daily limit of tips. Players can still add their own key in Settings > AI Coach for unlimited use.

## 2.9.0 — AI Coach (Part 12)
- "Ask AI Coach" on the result screen of solo games and online matches. Gemini reviews your guesses and gives 3 short tips.
- Uses your own free Gemini key, entered in Settings > AI Coach and stored only on the device (never in the repo or the cloud).
- Friendly messages for a rejected key, the free limit, or no internet.

## 2.8.0 — Think & Guess online mode (Part 11)
- The host can pick a mode in the room lobby: Race, or Think & Guess.
- Think & Guess: one player secretly picks a number, the other guesses; then roles swap. Fewer guesses wins, same count is a draw.
- The setter watches the guesser's tries live. The secret is hidden while typing.
- Rematch alternates who sets first.

## 2.7.0 — Play Online (Part 10)
- New "Play Online" on the home screen: create a room, share the 5-letter code, a friend joins.
- Race duel: both players guess the same secret number, turn by turn. Each player sees only their own range and guess history.
- Fair ending: if the first player finds it, the other still gets the equal last turn (same round = draw).
- Host picks the range; rematch alternates who starts; leaving a match counts as a forfeit.
- Needs a signed-in, verified account with a username. Winners earn coins and XP.

## 2.6.3 — restore opens where you saved
- "Restore Save File" opens the file picker in the Downloads folder (where Save Files are written) and then remembers the last folder you picked from.

## 2.6.2 — sign out when sync is blocked
- If an account cannot sync (for example an unverified email), Sign out now offers "Sign out anyway" instead of getting stuck.

## 2.6.1 — accounts: verification, usernames, safe sync
- Optional account: register, sign in and "forgot password". Guests still play without any account.
- Email must be verified (link sent on register) before the account can sign in or sync.
- Unique username per player, shown in the header. Chosen once, checked for duplicates.
- Signing in on a device loads the account's saved progress; the device's guest progress is not added on top.
- A new account keeps the progress the device already has.
- Safe parallel play: each sync is a read, merge and compare-and-set write that retries on conflict. Two devices earning coins at the same time both keep their changes.
- "Reset All Progress", "Reset Campaign" and "Restore Save File" replace the cloud copy and other devices follow.
- Sign out first syncs, then clears the device; progress stays in the account.
- Tap the level badge in the header to open Settings.

## 2.6.0 — accounts and cloud progress
- First version of optional register / sign in / forgot password with cloud progress.

## 2.5.3 — UI audit
- Result popup: icons on points, coins and XP; star pop animation.
- Strategy tips as cards; removed "NEW" tags from How to Play.
- Reverse buttons larger; toasts no longer cover popups.

## 2.5.2 — less empty space at the top
- The header sits closer to the top edge; only half of the notch height is reserved.

## 2.5.1 — update check fix
- The update check no longer uses the GitHub API (which can be rate-limited or blocked); it reads the public latest-release link instead.
- If it still fails, the message now says why.

## 2.5.0 — Part 7: full screen, new logo, UI structure
- No black strip at the top: the app draws into the notch area and keeps clear of it.
- System bars stay hidden after dialogs; layout scales with screen height and ignores system font zoom.
- New logo and adaptive launcher icon.
- Awards screen split into Awards / Stats / Scores tabs.
- Game picker with icons; coloured icon tiles in Settings.

## 2.4.0 — Part 6: rewards
- Daily login reward with a 7-day cycle.
- Reward chest for completing each campaign world, and star totals on the map.
- 16 achievements with coin prizes and progress bars.

## 2.3.0 — Part 5: in-app update
- The Android app checks GitHub Releases and shows an "Update available" popup; "Update now" downloads and installs it.
- "Check for updates" button in Settings.
- Signed builds on `main` are published as releases automatically.
- The app now asks for internet and install-package permissions, used only for updates.

## 2.2.0 — Part 4: Candy Pop design
- New bright theme across every screen.
- Game dashboard: level badge, big Play button (continues the campaign), Daily Challenge and six mode tiles.
- New colour icons for modes, navigation, power-ups, coins and locks.
- Campaign levels as candy buttons with stars.
- Removed marketing and filler text.

## 2.1.0 — Part 3: icons and Android build
- New logo, web install icons and Android launcher icons.
- The APK build copies `web/` automatically.
- GitHub Actions builds the APK.
- Version 2.1.0 (versionCode 4). Parts 1 and 2 below are included in it.

## Unreleased — Part 2: UI redesign
- New dark arcade theme.
- Play screen fits on one screen on phones (keypad and Guess always visible); two columns on desktop.
- Mode and difficulty moved into a "Choose your game" sheet, opened from the mode name.
- Restart, Give Up and Sound moved into the Pause sheet.
- Reverse mode shows large Higher / Correct / Lower buttons instead of the keypad.
- Compact mode cards and stats; campaign level rows fill the full width.

## Unreleased — Part 1: bug fixes and auto-save

### Progress
- Progress now saves automatically on the device (localStorage).
- Restoring a damaged save file can no longer freeze or crash the game.

### Fairness and rules
- Daily Challenge, campaign levels 19–20 and Survival from round 4 now always give enough tries to win.
- Daily Challenge is one attempt per day.
- Restarting or quitting a round after guessing now ends the win streak.
- Reverse: false answers are rejected, and ratings and the achievement are now reachable. Quick AI wins no longer build the streak.
- Power-ups (except +1 Try) work once per round; Narrow now really narrows the range.

### Bugs
- Survival: no extra life lost or stray round during the pause between rounds.
- Timed Rush: the clock stops when the game is not on screen.
- "Quit to Home" no longer leaves the next game frozen.
- Campaign: losing a replayed level no longer skips to the next one.
- Daily Challenge: efficiency and scores use the 1–200 range; no false Expert achievement.
- Mode chips show the real mode; difficulty chips hide where they do not apply.
- Enter key no longer guesses behind a popup; toasts no longer cut each other short.
- Survival end screen shows coins and XP earned, and the run is added to Top Scores.
- Broken logo image replaced.

### Android
- Save file download no longer crashes below Android 10.
- No blank screen when the system recreates the app.
- Back button closes popups and returns to Home before exiting.
- Removed unneeded file-URL access permissions.
