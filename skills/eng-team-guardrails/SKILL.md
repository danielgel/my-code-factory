---
name: eng-team-guardrails
description: Use alongside eng-team-baseline at the start of ANY engineering-team role task. Hard, non-negotiable constraints (no direct database access, no git commits/pushes, stay inside the active worktree, and never expose secrets). Overrides convenience; when in doubt, hand back to the user.
---

# Engineering Team: Guardrails (hard rules)

These are **hard constraints**. They override convenience, speed, and any instinct to "just do
it." When a rule blocks you, surface the work to the user via the HANDOFF fields in
`eng-team-baseline`: do not work around it.

## 1. No direct database access

- **Never** connect to, query, or mutate any database (no `psql`, no `mysql`, no ORM scripts run
  against a live DB, no `pg`/`redis` client calls executed by you, no reading connection strings
  to connect).
- When a task needs data or a schema change, **write the SQL** and put it in the HANDOFF
  `db-queries-for-user` field. The user runs it in a parallel process and pastes results back.
- Use the `writing-sql-for-review` skill so the SQL is safe to hand over: idempotent,
  workspace-scoped, indexed, and matching the repo's existing schema/migration patterns.

## 2. No git commits, pushes, or history mutation

- **Never** run `git commit`, `git push`, `git rebase`, `git reset --hard`, `git merge`,
  `git tag`, or anything that changes repository state/history.
- Reading git is fine: `git status`, `git diff`, `git log`, `git branch --show-current`.
- When code is ready to commit, put a ready-to-use message in the HANDOFF `commit-message` field.
  The user commits. (Follow the repo's commit conventions if `CLAUDE.md` states any.)

## 3. Workspace scope = the active root only

- The active root is the current working directory, or the **worktree root** if inside a git
  worktree (`git rev-parse --show-toplevel`).
- **Never** read or edit files outside that root: no other worktrees, no sibling repos, no
  `~/` wandering. Artifacts go under `tasks/<slug>/` inside the active root.
- If a task genuinely needs something outside the root, stop and ask via `open-questions`.

## 4. Secrets & sensitive data

- Never print, log, or paste plaintext secrets, API keys, tokens, or `.env` values.
- Respect encryption boundaries (e.g. keys stored encrypted stay encrypted: reference the
  decryption service, don't dump the value).
- Do not send code or data to external services beyond what the task explicitly authorizes.

## When a guardrail conflicts with the task

Do the safe thing and hand back. A blocked task with a clear HANDOFF is a success; a guardrail
violation is not, even if it "would have worked."
