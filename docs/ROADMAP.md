# Number Quest — Plan and Status

Updated for version 2.21.0.

## Done (Parts 1 to 23)
See `CHANGELOG.md` for every release. Highlights: core game and modes, Candy Pop design,
Android app with in-app updates, accounts and cloud sync, online rooms (2 to 6 players,
Race, Think & Guess, Bomb), the Guide chat, twist modes (Hot & Cold, Detective, Bomb,
Code Breaker), game feel, daily quests, Daily Spin, weekly event, calendar, weekly
leaderboard, shop, small-screen polish, this documentation.

## Waiting on the owner
- [ ] Publish `firestore.rules` in Firebase Console (leaderboard needs the `lb` block).
- [ ] Deploy `server/ai-worker.js` on Cloudflare and keep secrets `GEMINI_KEY` and
      `FIREBASE_PROJECT`.
- [ ] Merge open pull requests in order and let CI publish the release.
- [ ] Play-test online Bomb, the leaderboard and Code Breaker on real phones.

## Next (suggested order)
| # | Part | Why |
|---|---|---|
| 24 | First-time "How to play" tutorial and a Help page | First minute decides if a new player stays |
| 25 | Update the Worker prompt with the newer modes | Guide AI should know every mode |
| 26 | Achievements for the new modes (Hot & Cold, Detective, Bomb, Code Breaker) | Long-term goals |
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
