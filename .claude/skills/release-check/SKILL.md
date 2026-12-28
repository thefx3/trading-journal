---
name: release-check
description: Run the pre-release verification for Risknote and report whether it is ready. Does not commit, push or deploy.
disable-model-invocation: true
---

1. Run `git status --short` and summarize the changes since `origin/main`.
2. Run `npm run check`. On failure, stop and report it.
3. Follow the browser check in `docs/QA.md` for the areas that changed, with synthetic data only.
4. Check the diff for secrets and debug code. If a migration is pending, run the `migration-check` skill and say that it must be applied before deployment.
5. Report ready or not ready, results, what was not tested, and the steps left to the user.
