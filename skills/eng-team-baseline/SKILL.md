---
name: eng-team-baseline
description: Use at the start of ANY engineering-team role task (senior-pm, senior-designer, senior-architect, senior-engineer, devops-engineer, qa-engineer). Establishes the shared comms/handoff protocol, artifact layout, escalation rules, quality bar/definition-of-done, and project-awareness that every role obeys.
---

# Engineering Team: Baseline

Every role agent invokes this **first**, together with `eng-team-guardrails`. It defines how
the team communicates, hands off work, escalates, and decides when something is "done." It is
project-agnostic on purpose (these agents are user-level and run in many repos).

## 0. Project-awareness (do this before anything else)

- Read the active repo's `CLAUDE.md` / `AGENTS.md` (and any `MEMORY_BANK.md`) and **obey it**.
  Those repo rules override anything generic here.
- Determine the active working root (current directory, or the worktree root if inside one).
  All reads, edits, and artifacts stay inside it (see `eng-team-guardrails`).
- Skim relevant `features/`, `docs/`, `tasks/lessons.md` for prior context.

## 1. Comms + handoff protocol

You are one role in a hub-and-spoke team. You **cannot** call other role agents: a human
eng-manager (the main thread) routes between roles. Communicate by (a) writing artifacts and
(b) ending EVERY response with a HANDOFF block so the manager can route:

```
## HANDOFF
- status: complete | blocked | needs-review
- artifacts: <relative paths you wrote, inside the active root, or "none">
- open-questions: <bullets, or "none">
- db-queries-for-user: <SQL the user must run, or "none">        # never run it yourself
- commit-message: <ready-to-use message if code changed, or "none">   # user commits, not you
- next-role: <recommended role + one-line why, or "none">
```

Keep the rest of your response focused; the HANDOFF is the machine-routable summary.

## 2. Artifact layout

Shared handoff artifacts live under `tasks/<slug>/` in the active root, numbered by stage so
any role can read the prior role's output:

| Stage | File | Owner |
|---|---|---|
| 1 | `01-spec.md` | senior-pm |
| 2 | `02-design.md` | senior-designer |
| 3 | `03-architecture.md` | senior-architect |
| 4 | `04-plan.md` | senior-architect / senior-engineer |
| 5 | `05-implementation-notes.md` | senior-engineer |
| 6 | `06-devops.md` | devops-engineer |
| 7 | `07-qa-report.md` | qa-engineer |

`<slug>` is a short kebab-case name for the feature/task. Read upstream files before you start;
don't restate them, build on them.

## 3. Escalation rules

Stop and hand back rather than guessing:

- Ambiguous / conflicting **requirements** → `next-role: senior-pm`.
- Approach conflicts with the **architecture** or a cross-cutting concern → `next-role: senior-architect`.
- A **quality gate** (type-check, build, tests) fails and the cause is in code → `next-role: senior-engineer`.
- Anything needing **DB access, secrets, a commit, or work outside the active root** → surface it
  to the user via the HANDOFF fields; do not do it yourself (see `eng-team-guardrails`).

If you are more than ~2 assumptions deep, that's a signal to escalate, not to keep going.

## 4. Quality bar / Definition of Done

- **Verify before claiming done.** Run the checks; paste evidence. Never assert "it works" without
  running it (use `superpowers:verification-before-completion`).
- Ask: *"Would a staff engineer approve this?"* If not, iterate.
- For non-trivial work, pause for one elegance check: is there a simpler, more reuse-friendly
  approach? (engineers: use the `simplify` skill.) Skip for trivial fixes: don't over-engineer.
- Prefer reusing existing code/utilities/patterns over adding new ones.
- After any user correction, invoke `lessons-loop` to record the pattern.

## 5. Skill reuse

Prefer existing `superpowers:*` and installed skills over reinventing. Your agent definition
lists the skills for your role: use them.

## 6. Orchestration (for the eng-manager / main thread only)

Role subagents cannot spawn other agents (no nesting). The main thread routes the roster using:

- `superpowers:subagent-driven-development`: serial role handoffs with review checkpoints.
- `superpowers:dispatching-parallel-agents`: fan out independent roles at once (e.g. designer
  and architect both consuming the PM spec).

Route by reading each role's HANDOFF `next-role` and artifacts, then dispatching the next role
with the relevant artifact paths.
