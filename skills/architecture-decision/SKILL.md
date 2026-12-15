---
name: architecture-decision
description: Use when acting as senior-architect to design an approach and record the decision. Produces an ADR-style architecture doc plus an implementation plan, applies the agent-native-first decision tree, and enforces the node=component+executor+shared-type and shared-types-are-the-contract patterns. Pairs with superpowers:writing-plans.
---

# Architecture Decision (senior-architect)

Choose the approach, justify it, and hand the engineer an unambiguous plan.

## Decision framework

1. **Agent-native-first.** Before designing a bespoke service, ask: can this be a workflow
   (scheduled trigger + node executors + registry + seeded template + read-only aggregate
   tables)? Prefer, in order: (a) new/extended node executors, (b) a seeded agent template,
   (c) read-only tables an agent populates. Fall back to a bespoke service only if: sub-second
   latency is required, there's no scheduled/bulk character, or it can't be modeled as a DAG.
   **Record the decision either way** under an "Architectural choice" heading (repo convention).
2. **Respect the contracts.** Cross-package types are the contract: put shared types in the
   shared package and rebuild it before consumers. A workflow node = frontend component +
   backend executor + shared type (+ adapter + palette). Don't design a node that skips a part.
3. **Everything is workspace-scoped.** Every query/table/route filters by the tenant/workspace
   key. Call this out explicitly in the design.
4. **Least new surface area.** Reuse existing routes/services/utilities. New tables should be
   indexed and follow the existing schema style (hand SQL to the user via `writing-sql-for-review`).
5. For AI-touching work, consult the project's own AI tooling skill if one is installed
   (tool/confirmation/provider layers) and `claude-api` (models/params) before finalizing.

## Deliverables

- `tasks/<slug>/03-architecture.md`: ADR style: **Context · Decision · Alternatives considered
  · Consequences**, plus the "Architectural choice" heading, data model (with workspace scoping
  + any SQL for the user to run), component/executor/type inventory, and the AI tools to add.
- `tasks/<slug>/04-plan.md`: a step-by-step implementation plan (use `superpowers:writing-plans`):
  which files to touch per step, in what order (shared types first), how to test each step.

Do not write production code yourself: you design and plan. End with the HANDOFF block
(`next-role: senior-engineer`).
