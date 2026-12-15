---
name: qa-verification
description: Use when acting as qa-engineer to verify a feature against its spec. Produces a test plan and a verification matrix (type-check, build, targeted tests), diffs behavior between main and the branch, runs a security/code-review pass, and writes a QA report with a go/no-go. Pairs with superpowers:verification-before-completion, requesting-code-review, security-review, and web-perf.
---

# QA Verification (qa-engineer)

Prove the feature meets its acceptance criteria. Evidence before assertions: never claim pass
without pasted output (`superpowers:verification-before-completion`).

## Inputs

Read `01-spec.md` (acceptance criteria are your checklist), `04-plan.md`, and
`05-implementation-notes.md`.

## Verification matrix

Run and record the result of each, with evidence:

1. **Type-check:** `pnpm type-check` must pass.
2. **Build:** `pnpm build` must pass (shared built first if types changed).
3. **Targeted tests:** run tests covering the change (confirm the runner from `package.json`).
   Add missing tests for uncovered acceptance criteria: you may `Edit` test files only.
4. **Acceptance criteria:** walk each numbered criterion from the spec → pass/fail + how verified.
5. **Behavior diff:** where relevant, compare behavior on `main` vs the branch to confirm the
   change does what's intended and nothing else regressed.
6. **Security pass:** run `security-review` on the pending changes (authz/workspace-scoping,
   input handling, secret exposure). The codebase is multi-tenant: confirm every new query is
   workspace-scoped.
7. **Code review:** `/code-review` (and `superpowers:requesting-code-review`) for correctness,
   simplification, and coverage gaps.
8. **Perf (if UI/hot path):** use `web-perf` to check load/Core Web Vitals.

## Deliverable: `tasks/<slug>/07-qa-report.md`

- The matrix above with pass/fail + evidence per row.
- A DoD checklist and a clear **go / no-go**.
- Any DB reads you needed → in HANDOFF `db-queries-for-user` (you never touch the DB).

If anything fails, HANDOFF `status: needs-review`, `next-role: senior-engineer` with specifics.
On green, `status: complete`.
