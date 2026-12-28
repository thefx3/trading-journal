<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Risknote

Personal trading journal: Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Supabase. One standalone app (browser + installable PWA); there is no browser extension.

## Start here

- Resuming work: read `docs/PROGRESS.md` first. Open other docs only when the task needs them.
- `docs/ARCHITECTURE.md` code map · `docs/DATABASE.md` schema, RPCs, Storage · `docs/PROTECTED_FEATURES.md` behaviour that must not change · `docs/DESIGN.md` UI tokens · `docs/DECISIONS.md` why things are the way they are · `docs/QA.md` how to verify.

## Never without explicit approval

- Change trading calculations, statistics conventions or existing data.
- Edit an existing migration, a RLS policy, a table or a column. Schema changes are new migration files, applied by the user.
- Touch `.env*` values, deploy, push, rewrite Git history, or discard local changes.
- Delete files that Git cannot restore.
- Change the visual direction.

Never print or store secrets, tokens or real trading data. Test with synthetic data, never against the real Supabase project.

## Working rules

- One session, one coherent goal. State goal, scope, acceptance criteria and stop condition; stop when they are met.
- Match effort to difficulty: act directly on simple tasks, plan complex ones. No speculative refactors or scope growth.
- Search before reading, and read only relevant files. Skip `.next/`, `node_modules/`, `package-lock.json` and `*.tsbuildinfo`. `src/components/trades/trade-form.tsx` is large: read ranges.
- Keep terminal output short. Do not paste back code you changed or repeat documented decisions.
- Do not retry an operation that fails for the same reason: record the blocker and continue with independent work.
- While developing, run targeted checks (`npm test -- <file>`, `npm run typecheck`). Run `npm run check` once, at the end of a batch.
- Update `docs/PROGRESS.md` after each significant step.
- Match the existing style; Prettier defaults apply.
