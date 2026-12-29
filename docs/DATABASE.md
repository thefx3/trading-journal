# Database (Supabase)

`supabase/migrations/` is the source of truth. This page is a map, not a copy.

| Table                                         | Purpose                                                       |
| --------------------------------------------- | ------------------------------------------------------------- |
| `profiles`                                    | Preferences: timezone, clock, theme, palette, compact profile |
| `instruments`                                 | Shared reference data (`seed.sql`)                            |
| `trades`                                      | Central object: one recorded occurrence                       |
| `trade_images`                                | Chart metadata; the file is in Storage                        |
| `image_contexts`                              | User-defined chart labels, archived rather than deleted       |
| `playbook_chapters` / `_sections` / `_slides` | Playbook content                                              |
| `study_entries`, `setups`                     | Legacy, no longer read or written by the app                  |

- **RLS** is enabled on every table; users reach only their own rows, and `instruments` is read-only.
- **Storage**: private buckets `trade-charts` (`{user_id}/{trade_id}/{uuid}.{ext}`) and `playbook-media`, read through 24-hour signed URLs, each reused for 12 hours at most. The browser writes to them through signed upload URLs; the buckets enforce the size and the type.
- **RPCs**: `save_trade_bundle` and `save_playbook_bundle` write atomically and check ownership; `get_trade_chart_storage_usage` returns bytes used.

## Legacy columns: keep

- `trades.trade_status` is always `taken` for new rows. Historical `missed` rows remain stored, and the app filters them out.
- `trades.entry_at`, `planned_rr`, `theoretical_r`, `setup_id` are written as `null`.
- `trade_images.capture_preset`, `is_composed`, `instrument_symbol` were introduced with the retired extension but are used for **every** chart.

## Changes

Add a new file named `YYYYMMDDNNNN_description.sql`; never edit an existing one. Update `src/types/database.ts` with it. The user reviews and applies migrations.
