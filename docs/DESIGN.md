# Number Quest — Design Guide

## 1. Identity
"Candy Pop": cheerful, bright and chunky, like a modern casual mobile game. Big readable
numbers, soft rounded shapes, a little bounce on every action.

## 2. Colour
| Token | Value | Use |
|---|---|---|
| Page background | gradient `#7fd8ff` -> `#c9f1ff` -> `#fff3d6` | all screens |
| `--surface` | `#fff` | cards, sheets |
| `--surface2` | `#f3f0ff` | rows, inputs |
| `--surface3` | `#e9f7ff` | soft panels |
| `--ink` / `--ink2` | `#2b2350` / `#453b73` | text |
| `--muted` | `#6f688f` | secondary text |
| `--line` | `#e5e0f5` | borders |
| `--teal` | `#2a9df4` | progress, links |
| Amber | `#f59e0b` / `#fcd34d` | coins, rewards, main buttons |
| Green | `#22c55e` | Play, success |
| Coral | `#fb5d7a` | danger, hot |

Mode colours (Home card and chip): Classic red-orange, Rush orange, AI Duel blue,
Zen green, Reverse purple, Survival pink, Hot & Cold cyan, Detective slate blue,
Bomb near-black, Code Breaker lime. Feedback colours run cold blue to hot red
(`hsl(210 - 210 x closeness, 85%, 52%)`).

Shop themes: Sunset, Forest, Grape, Midnight (only the page background changes).

## 3. Type
- Headings, buttons, big numbers: **Fredoka** 600/700.
- Body: **Poppins** 500 to 800.
- Fonts are bundled as woff2 files, so the game looks the same offline.

## 4. Shape and depth
- Cards: radius 18, white, 1 px line border, shadow `0 4px 0` darker offset.
- Buttons: radius 14, min height 52, gradient fill with a darker bottom edge that
  presses down on tap. Variants: amber (primary reward), teal, outline, ghost, green Play.
- Sheets (overlays): centred card with title, short subtitle, content, buttons at the bottom.
- Chips for guess history: small rounded pills, colour by result.

## 5. Icons
SVG sprite in the page. Coloured set `a-*` for mode cards and cards on Home, line set
`i-*` for small UI. No emojis in the interface. Original artwork only.

## 6. Screens
- **Home (v2.25):** top bar (level badge, XP bar, streak, coins), logo, big Play button;
  "Today" row of 3 tiles (Daily Challenge, Daily Spin, Quests, with red dots when ready);
  weekly event strip (tap to play that mode); "Game modes" with two tabs, Classic (6) and
  Brain twists (4); "More" row of 4 quick buttons (Online, Leaderboard, Shop, Guide).
  About 850 px tall, so little scrolling. Quests open in a sheet.
- **Game:** mode title and range label, hero text, orb with the feedback, temperature
  meter, range bar with guess dots, hearts for tries, feedback text, clue box
  (Detective), history chips, power-ups, keypad, Guess button. The bottom nav is hidden.
- **Map:** 20 campaign levels in 3 worlds with stars.
- **Awards:** stats, achievements, local ranking.
- **Settings:** sound, vibration, animations, confetti, coach, account, save file backup
  and restore, Guide.
- **Online:** create or join a room, lobby with mode chips, play, results.
- **Guide chat:** full screen chat with quick chips.

## 7. Motion and feedback
- Orb shake on a wrong guess, pop on a win, confetti on wins and big spin prizes.
- Colour dots drop onto the range bar for each guess.
- Screen flash: green on a win, red on a loss.
- Short synthesised jingles (win, lose) and beeps; vibration patterns.
- Reward numbers count up on the result screen; Daily Spin rolls before it stops.
- Everything respects the Settings switches (sound, vibration, animations, confetti).

### Wow layer (v2.26)
Floating bubbles and twinkles behind every screen, logo wave and shine sweep, PLAY shimmer
and nudging arrow, bobbing mode icons, a wiggling Daily Spin tile when a spin is ready,
orb ripple on every guess and a triple burst on a win, rotating rays behind the result
trophy, stars that pop in one by one, rewards that rise in. All transform and opacity only,
all switched off by Settings > Animations and by the system reduced-motion setting.

## 8. Layout rules
1. No dead space: use free room for useful content.
2. Works from 320 px wide; the game screen must fit without scrolling up to 780 px tall
   (tighter layouts under 640 px tall).
3. Tap targets at least 44 px.
4. One idea per screen; extra detail goes in a sheet.
5. Text stays short; no long paragraphs in the game UI.
6. Contrast stays readable on every shop theme (Midnight gets a light title).
7. Always check every new screen at 320x568, 360x640, 360x740 and 412x915.

## 9. Voice
Friendly and short. English in the UI; the Guide also answers in Roman Urdu when asked
in it. Never blame the player; say what to do next.


## Campaign map (v2.27.0)
Adventure-path layout: hero card (progress ring, stars, Continue), per-world themed panels with banner and chest, zigzag node path with SVG road (dashed base + coloured progress), boss nodes at the end of each world, auto-scroll to the current level.

v2.28.0: per-world scenery layer (`.lv-deco`), stat chips, cleared-world gold border, locked-world gate chip, locked node shake + toast, spinning ring on current node.

v2.29.0 Awards page: rank badge with XP ring (`.rk-badge`), award summary + filters (`.aw-sum`, `.aw-filter`), ring-around-icon progress on `.ach`, colour-accent `.stat-card` with `.sc-ring`, medal rows `.lb-row.r1-r3`.

v2.30.0: award detail sheet (`#awOverlay`), next-up card (`#awNext`), rank ladder (`#rkOverlay`), ring tween + count-up (`awAnimate`), unlock popup (`awardPopup`, `.aw-pop`).

v2.31.0 Settings: profile hero (`.pf-card`), tappable preference rows with live feedback, `.set-tiles` help tiles, grouped `.set-data`, `.danger-btn` two-tap reset with `nq_all_undo` backup.

v2.32.0 Online: `.on-hero` radar, `.codebox` five slots over a transparent input, `.on-ticket` code tiles, avatar `.on-p` cards (`pCard`, `pEmpty`), per-mode `#onPlay[data-mode]` styling. Logic untouched.
