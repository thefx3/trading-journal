---
name: checkpoint
description: Save the current state to docs/PROGRESS.md so that another Claude Code or Codex session can resume. Use after a significant step, before a large operation, or to hand work off.
---

Update `docs/PROGRESS.md` from the actual state of the repository:

1. Run `git status --short` and `git diff --stat`.
2. Rewrite, do not append: goal, current task, done, remaining, changed files, checks with results, open issues, blockers, next action, resume prompt. Drop finished history that no longer matters.
3. Record only checks that really ran. Mark everything else as not tested.
4. Move lasting decisions to `docs/DECISIONS.md`.

Keep it under 80 lines, with no secrets or trading data. The resume prompt must work without the conversation. Do not commit unless asked.
