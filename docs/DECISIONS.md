# Decisions

Newest first. Add an entry only when the reason is not obvious from the code.

## 2026-12-30 — Calendar results follow the mode

- Asked by the user: days, weeks and month use the same trades (`countedTrades`). Live and All count live trades, Study and Practice their own. This replaces the sum of every mode in a day, and the week and month totals that were always live. With All, a day without a live trade has no R, only its number of trades by mode.
- The weekly result of the desktop journal still counts live trades only.
- The P&L switch is kept in a cookie rather than in the browser storage, so that the server draws the right view and nothing moves on opening.

## 2026-12-29 — Optimization pass

- Approved by the user: images go straight to Storage, sessions are checked by signature for reads, and signed URLs last 24 hours.
- Signature check: a session revoked elsewhere can still read until its token expires, one hour at most. The database already accepts such a token, so little is lost. Mutations still ask Supabase. It saves calls only if the project signs with an asymmetric key; otherwise the library asks Supabase as before.
- 24-hour URLs: anyone who gets a copied image link can open it for that long. In exchange, a page left open for 12 hours still loads its charts.
- The storage cleanup skips files less than one hour old: they may belong to a trade being saved in another tab.
- The trade form is submitted from `onSubmit`, not `action`: React resets the form after an `action`, even when the save was refused.
- Links to a day or a trade are not prefetched: these pages have no `loading.tsx`, so a prefetch brought no data and cost one authentication call per link. The main tabs still are.
- `trade-form.tsx` was not split, for the reason given on 2026-12-28.

## 2026-12-29 — PWA rather than a native app, offline reading

The app has one user and changes often, so it stays a PWA. Capacitor would come first if a store or a native feature became necessary.

The service worker is written by hand: a library would add a build step for about 200 lines. Next.js `experimental.useOffline` is not used: it leaves a navigation waiting for the network, where a saved copy can be shown.

Offline is for reading only. Saving a trade later would need a queue for the charts and a way to settle conflicts.

## 2026-12-29 — Mobile weeks, five charts

The user asked to swipe the dates of the mobile home. The feed now holds every trade, like the desktop one, instead of loading four weeks at a time: a swipe can then reach any week at once. Weeks without a trade in the current mode are not in the strip, so the feed always has a trade to show.

The strip is `dir="rtl"` so that the browser opens it on the latest week before any script runs.

The limit went from 6 to 5 charts per trade, for new charts only: nothing stored was changed.

## 2026-12-28 — Journal order and chart size

The desktop feed runs from the oldest day to the latest, because the week panel beside it runs from Monday to Sunday: scrolling and the panel now move the same way. The mobile home and the other lists stay newest first.

Charts are enlarged to the area that is drawn. It is measured in the browser when an image loads, so existing charts benefit and no stored file is rewritten. Nothing drawn is cropped: a chart shaped differently from its card keeps some space on one side.

## 2026-12-28 — Épure design

The user rejected themed and decorative directions and chose a quiet, minimal one with small touches of blue and red. Rules are in `DESIGN.md`.

- The entry chart is shown first everywhere. It used to be the highest timeframe on mobile and in the profile.
- The desktop journal is one feed of traded days, all the charts of each trade included. Days and weeks without a trade are not in it: the week arrows skip them.
- The weekly result counts Live trades only. When every mode is shown, the R of a day in the week list counts its live trades only; the calendar keeps the sum of what it displays, as before.
- "Hide empty days" is the existing `compact_profile` column.
- The theme button left the top bar; the setting stays in Settings, where Sign out now is too.

## 2026-12-28 — Chart titles are HTML, not pixels

New charts are stored cropped, without title, date or margins (`is_composed = false`). Symbol, timeframe and date come from the trade, so editing them never rewrites a file. The 101 charts stored before this keep their white bands (`is_composed = true`): `ChartCanvas` hides them, nothing was migrated. Reframing one must keep the bands, because `save_trade_bundle` does not update `is_composed`.

Charts are assumed to have a white background: it is blended away, and inverted in dark mode.

The "Other" timeframe was removed; a stored one shows no label and is never the main chart.

## 2026-12-28 — Browser extension retired

Risknote no longer integrates with the Trading Journal Capture extension. Removed: "Paste session", messaging with the extension, and automatic symbol/timeframe/preset detection from its PNG metadata and file names. Charts are now imported manually and framed in the app; files exported by the extension are treated like any other image.

Kept: all stored captures, database columns and the re-composition code, because existing trades depend on them.

## 2026-12-28 — File tree kept

The tree already followed App Router conventions and domain folders, so nothing was moved. `trade-form.tsx` is large but was not split: its image state is tightly coupled and has no component tests. Add tests first if it needs to change substantially.

## 2026-11-22 — Recorded trades only

Missed opportunities can no longer be recorded. Historical rows stay in the database and are filtered out.

## 2026-11-21 — Simplified occurrences

One trade is one occurrence. Legacy columns and `study_entries` stay for data safety.
