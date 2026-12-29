# Progress

Updated 2026-12-30.

**Goal:** make Risknote faster, safer and more robust without changing how it looks or behaves.

**Current task:** optimization pass, committed and pushed to `main`. Checked with synthetic data. No migration, RLS policy or calculation changed.

## Done

- **Edit form (2026-12-30):** a saved chart can be removed while editing a trade. It is deleted only once the trade is saved. New charts take the position after the last one: the count could clash with a chart after a deletion. Save action checked with an in-memory Supabase, not yet in a browser.
- **Calendar (2026-12-30):** same layout for every month, P&L switch, results that follow the mode. Measured on 10 months, 3 modes and 6 screen sizes: one layout per size.
- **Security:** Next.js 16.3.0 → 16.5.3 (several critical flaws, one in the image route) and `npm audit fix`: 18 known vulnerabilities → 0. Basic security headers.
- **Data loss fixed:** "Clean unused files" deleted charts in use beyond 1000 charts; deleting a trade or a chart lost its files when the database refused.
- **Reads:** complete beyond 1000 rows (they were cut without an error), only the columns in use, signed URLs reused.
- **Saving:** images go straight from the browser to Storage, 10 MB per chart and 15 MB per slide, with no limit per save. The form is kept when a save is refused.
- **Session:** reads check its signature without calling Supabase; mutations still ask it.
- **Signed URLs:** 24 hours instead of one.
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

- `npm run check`: types, lint, 91 tests, build.
- Screens compared with `main` in light and dark, 1440 and 390 px: same layout; only the sharpness of some charts differs.
- In Chrome: create, frame, reframe and delete, playbook save, journal scroll, lightbox, storage cleanup, outage with and without offline copies, signed-out redirects.
- **Not tested:** real Supabase data, Safari and a real iPhone.

## Open issues

- Reframing a saved chart overwrites its file before the database is updated: if that update fails, the new frame stays. Fixing it needs a migration, since `save_trade_bundle` cannot change a path.
- If the browser closes between sending the images and saving, their files stay in Storage. Settings removes the charts, but nothing removes playbook images.
- New charts start at `5min` and the first instrument, since detection came from the extension.
- After a refused save, the server says "Please review the highlighted fields" but no field is highlighted.
- In dark mode, inverted charts show solid black candles as solid white. The user has yet to confirm that this reads well.
- `NEXT_PUBLIC_TRADING_EXTENSION_ID` is unused and can be removed from Vercel if it is set there.

**Blockers:** none.

**Next action:** on the live site, the user saves a trade with a new chart, reframes a chart and saves a playbook slide. In Supabase, **JWT Keys** tells whether the project uses an asymmetric key, which the session check needs to save calls.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
