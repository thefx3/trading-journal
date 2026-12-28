# Progress

Updated 2026-12-28.

**Goal:** make Risknote standalone, lean and easy to develop with Claude Code and Codex.

**Current task:** none. The standalone cleanup and the trade post redesign are merged into `main` and pushed. No work branch is open and no migration is pending from this work.

## Done

- Standalone cleanup: browser extension and dead code removed; docs, agents, skills, hooks and `npm run check` added.
- Trade post redesign: one header and one chart panel per trade (desktop journal), swipeable charts under a fixed header (mobile), new profile grid. Rules in `DESIGN.md`, reasons in `DECISIONS.md`.
- New charts are stored without title, date or margins; the bands of older charts are hidden on display.
- The "Other" timeframe is removed.

## Checks

- `npm run check` passes on `main`: types, lint, 41 tests, build.
- Browser check in Chrome with a fake Supabase and synthetic data: journal with 0 to 4 charts at 1440 and 1280 px, home and profile at 390 and 360 px, light and dark, amber palette. Swipe, chart buttons, enlarging, editing, reframing and import pass.
- **Not tested:** real Supabase data and real charts, thumbnails through `/_next/image`, the Vercel deployment, Safari and iPhone, the installed PWA, blue and sage palettes with the new posts, the Trades "Cards" view, the compact profile, playbook saving, deletions, storage cleanup, Codex.

## Open issues

- In the two-column trade form, the context and timeframe selects of a chart are too narrow to show their value.
- The right-hand panels of the journal overflow their column by about 35 px at 1440 px. This predates the redesign.
- New charts start at `5min` and the first instrument, since detection came from the extension.
- In dark mode, inverted charts show solid black candles as solid white. The user has yet to confirm that this reads well.
- The PWA has only `favicon.ico`; 192 px and 512 px PNG icons are recommended for installation.
- `/journal` loads every trade summary on each visit; reconsider if the history makes it slow.
- Unknown: whether `NEXT_PUBLIC_TRADING_EXTENSION_ID` is set on Vercel; it is unused and can be removed there.

**Blockers:** none.

**Next action:** fix any problem the user reports from the live version. Otherwise, widen the context and timeframe selects in `src/components/trades/trade-form.tsx`, for new and existing charts. Done when both values are readable at 1440, 1280 and 390 px without horizontal scroll. Work on a new branch.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
