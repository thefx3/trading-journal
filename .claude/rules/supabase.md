---
paths:
  - "supabase/**"
---

# Migrations

- Existing migrations are immutable. Add a new `YYYYMMDDNNNN_description.sql` file.
- No destructive statement, RLS change or data rewrite without explicit approval.
- Never run `supabase db push` or `db reset`; the user applies migrations.
- Run `/migration-check` on a new migration.
