---
name: writing-sql-for-review
description: Use whenever a task needs a database read, write, or schema change and you are an engineering-team role that must NOT touch the DB directly. Produces safe, idempotent, workspace-scoped, indexed SQL the user runs themselves, placed in the HANDOFF db-queries-for-user field. Enforces the no-DB-access guardrail.
---

# Writing SQL for Review (engineer / architect / devops)

You never run database queries (see `eng-team-guardrails`). Instead you write SQL the **user**
executes in a parallel process and pastes back. That SQL must be safe to hand over unattended.

## Rules for every query you emit

- **Idempotent DDL:** `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`,
  `ADD COLUMN IF NOT EXISTS`, `ON CONFLICT DO NOTHING/UPDATE`. Re-running must be safe.
- **Workspace-scoped:** every read/write/table includes the tenant/workspace key in the schema
  and in `WHERE`/`FK` constraints. This is a multi-tenant codebase: unscoped SQL is a bug.
- **Indexed:** add indexes matching the query patterns and the existing schema style
  (see the repo's schema file or latest migrations for conventions). New FKs get indexes.
- **Reversible:** for a migration, include the paired rollback (`DROP ... IF EXISTS`, etc.).
- **Least privilege / least blast radius:** `UPDATE`/`DELETE` always carry a precise `WHERE`
  (and, for lifecycle/ownership rows, scope to the owning instance/workspace, never a blanket
  UPDATE). Prefer a `SELECT` preview alongside any destructive statement so the user can eyeball
  the row count first.
- **Transaction-wrapped** where multiple statements must succeed together (`BEGIN; … COMMIT;`).
- **Never** connection strings, credentials, or "just run this against prod": the user decides
  where to run it.

## How to hand it over

Put the SQL in the HANDOFF `db-queries-for-user` field (fenced), with a one-line purpose and,
for reads, what result you need back. Example:

```
- db-queries-for-user: |
    -- purpose: confirm the new column exists before backfill; return the count
    SELECT COUNT(*) FROM contacts WHERE workspace_id = $1 AND pipeline_stage_id IS NULL;
```

Wait for the user's pasted result before proceeding on anything that depends on it.
