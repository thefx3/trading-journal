---
name: migration-check
description: Review a new Supabase migration for data loss, RLS, compatibility and type mismatches before the user applies it.
argument-hint: "[migration file]"
---

Review `$ARGUMENTS`, or the untracked files in `supabase/migrations/` if empty. Never apply it.

Check:

- No existing migration was modified (`git diff --stat HEAD -- supabase/migrations`), and the name sorts last.
- Destructive or rewriting statements: `drop`, `truncate`, `delete`, `update`, type changes, `not null` without a default.
- New constraints against legacy rows; `not valid` where history may violate them.
- New tables have RLS and policies for each operation in use; functions set `search_path` and restrict `execute`.
- The deployed app keeps working between the migration and the next deployment.
- `src/types/database.ts`, queries and RPC callers match.

Answer with a verdict (safe, needs changes, needs approval), then the findings with line numbers and a rollback note.
