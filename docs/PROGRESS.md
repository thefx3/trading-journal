# Progress

Updated 2026-12-28.

**Goal:** make Risknote standalone, lean and easy to develop with Claude Code and Codex.

**Current task:** "Épure" redesign of every screen, merged into `main` locally, not pushed. Complete and checked with synthetic data; awaiting the user's review with real data. No migration, Server Action or calculation changed.

## Done

- Standalone cleanup, then the trade post redesign (merged into `main`).
- Épure redesign: top bar, journal feed that scrolls through every day, calendar with charts, trades, trade form and detail, playbook, settings, sign-in, mobile home and profile. Rules in `DESIGN.md`, reasons in `DECISIONS.md`.
- Shared components replace the per-page ones: `components/ui`, `components/charts`, `layout/page.tsx`, `hooks/`. The old journal, header and mobile components are removed.
- Fixed: choosing too many charts in the trade form emptied the ones already added, so they would not have been saved.

## Checks

- `npm run check` passes: types, lint, 67 tests, build.
- Browser check in Chrome with a fake Supabase and synthetic data, at 1440, 1280, 1024, 768, 390 and 360 px, light and dark: no horizontal scroll and no console error. Every page was also opened with `next dev`, which reports errors that a production build hides (such as a resized `fill` image).
- Used in the browser: modes, scrolling through the journal, week and month navigation, a failed chart loading, charts enlarged without cropping or distortion, date pickers, every kind of filter, full-screen charts, mode comparison, trade create, edit, reframe and delete, chart delete, playbook reading and saving, theme, palette, clock, contexts, empty days, password mismatch, sign out, infinite mobile feed.
- **Not tested:** real Supabase data and real charts, thumbnails through `/_next/image`, the Vercel deployment, Safari and iPhone, the installed PWA, storage cleanup, a real password change, sign-up, Codex.

## Open issues

- New charts start at `5min` and the first instrument, since detection came from the extension.
- After a refused save, the server says "Please review the highlighted fields" but no field is highlighted.
- In dark mode, inverted charts show solid black candles as solid white. The user has yet to confirm that this reads well.
- The PWA has only `favicon.ico`; 192 px and 512 px PNG icons are recommended for installation.
- `/journal` loads every trade summary on each visit and renders them all in one feed; reconsider if the history makes it slow.
- Unknown: whether `NEXT_PUBLIC_TRADING_EXTENSION_ID` is set on Vercel; it is unused and can be removed there.

**Blockers:** none.

**Next action:** the user reviews `main` with real data on a computer and an iPhone, then decides on the push, which may deploy. Fix what they report.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
