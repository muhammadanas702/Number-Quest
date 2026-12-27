# Number Quest — Plan and Status

Updated for version 3.1.1.

## Done (Parts 1 to 23)
See `CHANGELOG.md` for every release. Highlights: core game and modes, Candy Pop design,
Android app with in-app updates, accounts and cloud sync, online rooms (2 to 6 players,
Race, Think & Guess, Bomb), the Guide chat, twist modes (Hot & Cold, Detective, Bomb,
Code Breaker), game feel, daily quests, Daily Spin, weekly event, calendar, weekly
leaderboard, shop, small-screen polish, this documentation.

## Parts 24 to 26 and subsequent updates

The tutorial, Guide updates, additional achievements, Gradle checks and
responsive game and menu updates are in place. See the project report for
the work on issues #39–42.

## Sky Islands (2.33.0)

- Original scenes and illustrated controls, an optional Quick tour, a range
  picker and in-session resume.
- Sky Run with a growing board, chain scoring and a personal best.
- Review and merge the PR to build a new Android release. The bundled web
  files have changed. Firestore rules and the Worker remain unchanged.

## Android layout fixes (3.1.1)

- Use available space around phone cameras and hidden system bars.
- Keep the keypad, map and arcade controls reachable on short displays.
- Preserve the selected island during sync and correct stale campaign resumes.

## Mobile campaign (3.1.0)

- Five mobile navigation buttons, three mode tabs, a compact keypad and safe areas.
- Eleven islands, 100 levels, 24 seeded trials, boss battles and chapter rewards.

## Arcade Odyssey (3.0.0)

Four arcade games, Daily Mix, same-device Versus, arcade stars and campaign
bosses join the existing modes. Timed Rush, AI Duel and Survival now use
different mechanics. Owner review and merge trigger the new Android release.
No Firestore rules or Worker deployment is required.

## Next (suggested order)
| # | Part | Why |
|---|---|---|
| 27 | Daily Challenge ranking (board for today) | Wordle-style daily competition |
| 28 | Avatars and more shop items, collectibles | More to earn and show |
| 29 | Code Breaker online room mode | Friends can duel on code breaking |
| 30 | Sound pack and optional music, with a switch | Feel |
| 31 | Real-device test pass on low-end Android | Stability and speed |

## Later ideas
- Seasonal themes and events (holidays).
- Friends list and challenge a friend with a daily seed.
- Hint system that costs coins in the new modes.
- Statistics page with charts (guesses per mode, win rate).
- Accessibility pass (larger text, colour-blind friendly dots).
- Localization (Urdu UI).

## Rules for every Part
1. Small enough to finish in one chat.
2. Branch, test, bump version, update README and CHANGELOG, open a pull request.
3. Say whether Firestore rules changed (and paste the full rules in the chat if so),
   whether the Worker changed, and whether a new APK is needed.
4. Update this file and `PROJECT.md` section 10 and 11.
