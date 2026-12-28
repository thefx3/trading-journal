# Decisions

Newest first. Add an entry only when the reason is not obvious from the code.

## 2026-12-28 — Browser extension retired

Risknote no longer integrates with the Trading Journal Capture extension. Removed: "Paste session", messaging with the extension, and automatic symbol/timeframe/preset detection from its PNG metadata and file names. Charts are now imported manually and framed in the app; files exported by the extension are treated like any other image.

Kept: all stored captures, database columns and the re-composition code, because existing trades depend on them.

## 2026-12-28 — File tree kept

The tree already followed App Router conventions and domain folders, so nothing was moved. `trade-form.tsx` is large but was not split: its image state is tightly coupled and has no component tests. Add tests first if it needs to change substantially.

## 2026-11-22 — Recorded trades only

Missed opportunities can no longer be recorded. Historical rows stay in the database and are filtered out.

## 2026-11-21 — Simplified occurrences

One trade is one occurrence. Legacy columns and `study_entries` stay for data safety.
