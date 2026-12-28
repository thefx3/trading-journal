@AGENTS.md

## Claude Code

- Start sessions in this directory (the Git root), not its parent: project settings, hooks and agents are only read from here.
- Subagents (`.claude/agents/`) are optional. Skip them for trivial work, give each one a narrow mission with acceptance criteria, and never let two edit the same files. Default to Sonnet for development; reserve Opus for complex decisions and critical reviews.
- Use the built-in `/code-review` for reviews. Project skills: `/checkpoint`, `/migration-check`, `/release-check`.
