---
name: game-impl-planning
description: Use when turning a finished game design document into an implementation plan (milestones, task files, and the execution guide). Defines task granularity, the task frontmatter contract, definition of done, and the vertical-slice milestone rule.
---

# Game Implementation Planning

Read the `crucible-baseline` skill first, then the design shards you are planning from.

Your output is consumed by two readers: a human developer picking up a milestone, and an
LLM dev agent handed exactly one task file and nothing else. The second reader is the
harder constraint and the one that sets granularity.

## Task granularity

One task is one PR-sized change with a single deliverable and a test that proves it.

A task is right-sized when all of these hold:

- It has one clear deliverable a reviewer could accept or reject on its own.
- It cites at most three design shards. More than three means it spans too much design.
- Its acceptance criteria are each independently testable.
- An agent could complete it holding only the task file and its cited anchors in context.

Split when: the deliverable is really two things, the test list splits cleanly into
unrelated groups, or the file list touches two subsystems that do not change together.

Do not split when: the pieces cannot be tested apart, or one piece is meaningless without
the other. Setup, config, scaffolding, and docs fold into the task whose deliverable needs
them: they are not tasks.

## Task frontmatter

Eight keys, all required, checked mechanically.

    ---
    id: T-0042
    title: Stamina resource and regen tick
    milestone: M2
    size: M
    depends_on: [T-0031, T-0038]
    design_refs: [design/02-combat.md#stamina, data/curves.json#stamina_regen]
    data_contracts: [data/schema/combat.schema.json]
    assets: []
    ---

- `id`: `T-NNNN`, matching the filename prefix. Never renumbered.
- `size`: `S`, `M`, or `L`. Not hours. An LLM dev agent has no hours, and hour estimates
  for unbuilt systems are fiction regardless of who writes them. `S` is one file and one
  test, `M` is a few files in one subsystem, `L` is a subsystem with several tests.
- `depends_on`: task IDs only, and the graph must be acyclic.
- `design_refs`: at least one, each resolving to a real heading or JSON path. A task with
  no design reference means the plan invented scope, and the plan red-team will reject it.
- `assets`: asset IDs from the manifest this task is responsible for generating.

## Task body

    ## Acceptance criteria
    - Given <state>, When <action>, Then <observable outcome>.
    (each one independently testable; three to seven is typical)

    ## Context
    Two to four sentences: what exists already, what this adds, and the one thing an agent
    is likely to get wrong here.

    ## Files
    create: <exact path>
    modify: <exact path>

    ## Test first
    <exact test file path>, cases: <named cases, including the edge cases from the shard>

    ## Verification
    <the exact command that must pass>

    ## Out of scope
    What a well-meaning agent might add that belongs to another task, with the task ID.

The `## Out of scope` section is not padding. An agent handed a narrow task will reliably
expand it unless told where the boundary is, and that expansion is what turns a clean
dependency graph into merge conflicts.

## Milestones are vertical slices

Milestones cut through the stack, not across it. `M2: combat feels good` is a milestone;
`M2: all systems layer` is not. Each milestone ends with something playable or observably
demonstrable, because a plan whose first playable moment is month four cannot be course
corrected.

Standard shape, adapted to the game:

- **M0 Foundations**: repo, build, CI, data loading, the shared type or contract root.
  Ends with an empty app that boots and loads data.
- **M1 First playable**: the core loop end to end at the lowest fidelity that proves it.
  Ends with a session someone can play badly.
- **M2..Mn Systems**: one milestone per pillar, each deepening the loop. Ends with that
  pillar's falsifiable test passing.
- **Content milestone**: the authored content volume from the content shard's budget.
- **Polish and accessibility**: the accessibility shard's targets, all testable.
- **Launch**: store, build pipeline, telemetry, live-ops readiness if in scope.

Write `M<n>-<slug>.md` per milestone with: goal, the falsifiable exit test, its task list
in dependency order, and what it explicitly defers.

## Coverage obligations

- Every design shard must be cited by at least one task, unless it is marked
  `out_of_scope: true`.
- Every asset manifest entry must be claimed by at least one task's `assets` list.
- Every accessibility target and every telemetry event needs a task, or the plan is
  promising something nobody is building.

## `PLAN_INDEX.md`

Milestone table with goal and exit test · the milestone dependency graph · what can run in
parallel · the task count and size mix per milestone · a link to `EXECUTION.md`.

## `EXECUTION.md`

Written for an agent with zero conversation history:

`## Read this first` (the three files to load before any task) · `## Repo bootstrap` (exact
commands to a green build) · `## How to execute one task` (load the task file, load its
cited anchors, write the test, implement, run the verification command) ·
`## Parallelization map` · `## Asset generation` (how to run a manifest batch) ·
`## When a task is wrong` (report it, do not improvise: the design is the authority)

## Definition of done

Task IDs sequential with no gaps and no reuse. Dependency graph acyclic. Every shard
covered or explicitly out of scope. Every asset claimed. Every task has a verification
command. `PLAN_INDEX.md` and `EXECUTION.md` written.
