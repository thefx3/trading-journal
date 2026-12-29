# Progress

Updated 2026-12-29.

**Goal:** make Risknote standalone, lean and easy to develop with Claude Code and Codex.

**Current task:** new logo and offline reading, pushed to `main`. Complete and checked with synthetic data; awaiting the user's review with real data. No migration or calculation changed.

## Done

- Standalone cleanup, then the trade post redesign (merged into `main`).
- Épure redesign: top bar, journal feed that scrolls through every day, calendar with charts, trades, trade form and detail, playbook, settings, sign-in, mobile home and profile. Rules in `DESIGN.md`, reasons in `DECISIONS.md`.
- Shared components replace the per-page ones: `components/ui`, `components/charts`, `layout/page.tsx`, `hooks/`. The old journal, header and mobile components are removed.
- Mobile home: swipe the week strip to reach older trades, Home goes back to the latest trade. Desktop journal: link back to the latest day.
- One `PageHeader` for every title: same position and baseline on all pages. Settings is aligned left like the others.
- Five charts per trade instead of six; older trades keep theirs. `loadOlderMobileFeed` removed, unused.
- Logo, home screen icons and offline reading (`public/sw.js`), with a choice of playbook chapters and sections to keep.
- Fixed: choosing too many charts in the trade form emptied the ones already added, so they would not have been saved.

## Checks

- `npm run check` passes: types, lint, 69 tests, build.
- 2026-12-29, with the fake Supabase: touch swipes on the strip and the feed, Home, day taps and mode changes in Chrome at 390 and 412 px; strip, feed and Home also in WebKit, with scripted scrolls only. Title positions measured on every page at 360, 390, 768 and 1440 px.
- Offline, in Chrome with a production build and the server stopped: journal, profile, playbook, an opened trade and chapter with all their images, even the slides never displayed, the offline page, a refused save, the return of the network, and copies deleted after sign-out.
- "Save offline", same conditions: section, chapter, whole playbook, clearing a chapter that was opened, chapters never opened read offline, a refused download, no network.
- Browser check in Chrome with a fake Supabase and synthetic data, at 1440, 1280, 1024, 768, 390 and 360 px, light and dark: no horizontal scroll and no console error. Every page was also opened with `next dev`, which reports errors that a production build hides (such as a resized `fill` image).
- Used in the browser: modes, scrolling through the journal, week and month navigation, a failed chart loading, charts enlarged without cropping or distortion, date pickers, every kind of filter, full-screen charts, mode comparison, trade create, edit, reframe and delete, chart delete, playbook reading and saving, theme, palette, clock, contexts, empty days, password mismatch, sign out, infinite mobile feed.
- **Not tested:** real Supabase data and real charts, thumbnails through `/_next/image`, the Vercel deployment, Safari and swiping on a real iPhone, the installed PWA, offline mode on an iPhone, storage cleanup, a real password change, sign-up, Codex.

## Open issues

- New charts start at `5min` and the first instrument, since detection came from the extension.
- After a refused save, the server says "Please review the highlighted fields" but no field is highlighted.
- In dark mode, inverted charts show solid black candles as solid white. The user has yet to confirm that this reads well.
- `/journal` loads every trade summary on each visit, for both feeds; reconsider if the history makes it slow.
- Unknown: whether `NEXT_PUBLIC_TRADING_EXTENSION_ID` is set on Vercel; it is unused and can be removed there.

**Blockers:** none.

**Next action:** the user reviews `main` with real data on a computer and an iPhone, after the push. Fix what they report.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
