# Progress

Updated 2026-12-29.

**Goal:** make Risknote faster, safer and more robust without changing how it looks or behaves.

**Current task:** optimization pass, committed and pushed to `main`. Checked with synthetic data. No migration, RLS policy or calculation changed.

## Done

- **Security:** Next.js 16.3.0 → 16.5.3 (several critical flaws, one in the image route) and `npm audit fix`: 18 known vulnerabilities → 0. Basic security headers.
- **Data loss fixed:** "Clean unused files" deleted charts in use beyond 1000 charts; deleting a trade or a chart lost its files when the database refused.
- **Reads:** complete beyond 1000 rows (they were cut without an error), only the columns in use, signed URLs reused.
- **Saving:** the 1 MB limit of Server Actions is now 4.5 MB, with a clear message above 4 MB. The form is kept.
- **Outage:** Supabase being down no longer signs the user out nor deletes the offline copies. "Try again" reloads the data.
- Reframed charts show their new frame at once. Playbook previews are released from memory.
- `npm test` works in VS Code terminals. Unused `previous-trading-date.ts` removed.

## Measures

300 synthetic trades, 1200 charts, 40 ms per Supabase call, production build, Chrome, `main` and the branch side by side.

| Measure                                   | Before      | After      |
| ----------------------------------------- | ----------- | ---------- |
| Supabase calls, journal / calendar        | 58 / 84     | 34 / 32    |
| Charts downloaded again on a second visit | 16 / 29     | 0 / 0      |
| Page data, trades / calendar (KB)         | 4293 / 1035 | 3334 / 669 |
| Trades shown out of 1500                  | 1000        | 1500       |

## Checks

- `npm run check`: types, lint, 79 tests, build.
- Screens compared with `main` in light and dark, 1440 and 390 px: same layout; only the sharpness of some charts differs.
- In Chrome: create, frame, reframe and delete, playbook save, journal scroll, lightbox, storage cleanup, outage with and without offline copies, signed-out redirects.
- **Not tested:** real Supabase data, the Vercel deployment, Safari and a real iPhone, session refresh with a real expired token.

## Open issues

- Reframing a saved chart overwrites its file before the database is updated: if that update fails, the new frame stays. Fixing it needs a migration, since `save_trade_bundle` cannot change a path.
- A page left open for more than 45 minutes cannot load charts that it has not shown yet.
- The playbook says "15 MB max", but Vercel refuses more than 4.5 MB per save.
- New charts start at `5min` and the first instrument, since detection came from the extension.
- After a refused save, the server says "Please review the highlighted fields" but no field is highlighted.
- In dark mode, inverted charts show solid black candles as solid white. The user has yet to confirm that this reads well.
- `NEXT_PUBLIC_TRADING_EXTENSION_ID` is unused and can be removed from Vercel if it is set there.

**Needs the user's approval:** uploading images directly to Storage (no size limit per save), `getClaims()` instead of `getUser()` (fewer authentication calls), longer signed URLs.

**Blockers:** none.

**Next action:** the user reviews the branch, then commits, merges and deploys it. The Next.js update is urgent.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
