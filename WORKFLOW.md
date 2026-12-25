# Number Quest — Development Workflow

GitHub is the source of truth for Number Quest. No change goes live
anywhere before it is on GitHub.

## The rule

1. **Code first goes to GitHub** — every improvement, fix or new feature
   goes to `muhammadanas702/Number-Quest` on a branch, as a pull request,
   and the owner merges it into `main`.
2. **Version control lives on GitHub** — history, versions and releases
   are tracked there, not in chat or in local files alone.
3. **Deploy only from GitHub code** — the web version, the APK, or
   anything else is built from the code that is already on GitHub.
   Nothing is deployed from an unpushed local copy.

## Versions

- Versions use `MAJOR.MINOR.PATCH`, e.g. `2.0.0`.
  - `MAJOR` — big changes that break old saves or change the game a lot
  - `MINOR` — new modes, features or worlds
  - `PATCH` — small fixes
- The web game version and the Android `versionName` move together.
  The Android `versionCode` goes up by 1 on every release.
- A release is a GitHub tag like `v2.0.0` on the commit that was built.

## Release checklist

1. Make the change and test it.
2. Push a branch, open a pull request, owner merges to `main`.
   Record what was done and how in `docs/PROJECT_REPORT.md` /
   `docs/PROJECT.md` and `CHANGELOG.md`; file remaining work as GitHub Issues.
3. Tag the release (`vX.Y.Z`).
4. Build the APK **from the tagged GitHub code**, signed with the same
   retained keystore (`ai.muse.numberquest.twa`) so it updates over the
   old app.
5. Share the new APK / link only after steps 1–4 are done.

## Never commit

- Signing keystore (`.keystore`) and its passwords
- APK / AAB files
- `local.properties` and build outputs

See `README.md` for how to play the game and build the Android app.
