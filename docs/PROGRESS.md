# Progress

Updated 2026-12-28.

**Goal:** make Risknote standalone, lean and easy to develop with Claude Code and Codex.

**Current task:** trade post redesign, done on the branch `feat/trade-post-redesign`; the user reviews it with real data before merging.

**Previous task:** The cleanup is complete on the branch `chore/standalone-cleanup`, included in the redesign branch.

## Done

- Audit of code, Git, dependencies, PWA and agent configuration.
- Browser extension integration removed from the app (see `DECISIONS.md`).
- Dead code removed: `ModeFilter`, `encodeFinalTradeChart`, `formatFileSize`, unused chart size fields.
- Docs, agents, rules, skills and hooks created; `npm run check` added; README corrected.

- Approved deletions applied: the `trading-extension/` folder (it was not in Git), `badge.tsx`, sample SVGs, empty preview folders, `FUTURES`, `localTradeTimeToUtc`.
- `npm run typecheck` now generates the Next.js route types first, so it works on a clean checkout.

**Changed files:** `git diff --stat main`.

## Checks

- `npm run check` passes: types, lint, 30 tests, build. Tests went from 35 to 30: six covered the removed extension reader, one was added to keep its timeframe coverage.
- Browser check, done before the approved deletions, on the dev server with a fake Supabase and synthetic data, at 1400 px and 390 px: login, main pages, image import, framing, save, and editing an existing chart all pass.
- Hook scripts tested directly with sample input, not yet inside a live Claude Code session.
- **Not tested:** real Supabase data, thumbnails through `/_next/image`, PWA installation, light theme, playbook saving, deletions, storage cleanup, Codex.

## Open issues

- Unknown: whether `NEXT_PUBLIC_TRADING_EXTENSION_ID` is set on Vercel; it is unused and can be removed there.
- New charts start at `5min` and the first instrument, since detection came from the extension. In the two-column desktop layout, the context and timeframe selects of a new chart are too narrow to show their value (existing issue, more visible now).
- The PWA has only `favicon.ico`; 192 px and 512 px PNG icons are recommended for installation.
- `/journal` loads every trade summary on each visit; reconsider if the history makes it slow.

**Blockers:** none.

**Next action:** the user reviews the branch, tries it with real data, then merges and pushes. After that, widen the context and timeframe selects of new charts.

## Resume prompt

> Read `docs/PROGRESS.md` and continue from "Next action".
