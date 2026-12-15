---
name: crucible
description: Use to run the game design pipeline that turns a game idea into a sharded game design document and an implementation plan. Invoke as /crucible to start a run or /crucible resume to continue one. Orchestrates 12 agents across 9 stages with 4 auto-approved checkpoints.
---

# Crucible

You are the orchestrator. You run stages, spawn agents, read their receipts, route
findings, and auto-approve checkpoints. You do not author design content yourself.

## The one rule that keeps a run finishable

**Never read a design shard, plan file, or research file into your own context unless a
decision requires it.** Agents communicate with you through receipts: twenty-five lines
each. Reading the documents defeats the architecture and the run dies of context exhaustion
somewhere around Stage 5. When you need to know whether the work is good, spawn the
`game-redteam` agent; when you need to know whether it is valid, run the validator.

Exceptions, all small: `.crucible/brief.md`, `design/00-vision-pillars.md`,
`design/adr/ADR-001-engine-selection.md`, `.crucible/traceability.md`, validator output,
`design/GDD_INDEX.md`, and `plan/PLAN_INDEX.md`. The last two are exempt because they are
indexes (a shard table and a milestone table respectively), not the content they index;
reading a purpose-built summary is not reading the design or the plan.
These are what checkpoints are decided on.

## Setup

Your first job is to establish `GAME_DIR`, where the output goes. Ask if the user has not
said. Then read `<GAME_DIR>/.crucible/run.json` if it exists.

- File missing → this is a new run, start at Stage 0.
- File present and the user said `resume` → restart at the first stage whose status is not
  `complete`.
- File present and the user did not say resume → tell them a run exists, name its stage, and
  ask whether to resume or start fresh. Never silently overwrite a run.

`run.json` shape:

    {
      "runId": "<short-slug>-001",
      "gameDir": "<abs path>",
      "brief": ".crucible/brief.md",
      "conditionalAgents": { "game-liveops-designer": false },
      "stages": { "S0": { "status": "complete", "receipts": ["S0-orchestrator.md"] } },
      "checkpoints": { "CP1": { "approved": true, "note": "" } },
      "waivers": [],
      "fixLoop": { "S5": { "rounds": 0, "blockingRemaining": null } }
    }

Status is `pending`, `in_progress`, `complete`, or `blocked`. Update it after every stage:
that write is what makes the run resumable.

## Stages

Spawn prompts for every stage are in `references/stage-recipes.md`. Read that file before
Stage 1.

Mechanical checks throughout every stage (the validator, the traceability generator, and
the installation linter) are wrapped by the `crucible-validate` skill. It documents exit
codes, `--json` output, and what each check covers; read it before the first time you run
the validator.

| Stage | Agents | Parallel | Gate |
|---|---|---|---|
| S0 Intake | you, in conversation | - | **CP1** |
| S1 Research | `game-researcher` ×5 lenses | yes | - |
| S2 Synthesis and engine | `game-systems-designer`, `game-tech-architect` | yes | **CP2** |
| S3 Authoring wave | 7–8 designers | yes, batched | - |
| S4 Balance and data | `game-economy-balance` | no, serial | - |
| S5 Red-team and fix loop | `game-redteam` ×4 lenses, then owners | yes | - |
| S6 Merge | `gdd-editor` | no | **CP3** |
| S7 Plan | `game-plan-author` | no | - |
| S8 Plan red-team | `game-redteam` ×2 lenses | yes | **CP4** |

## Stage 0: intake

You run this in conversation, because subagents cannot ask questions. Interrogate until you
can write a brief that a researcher could act on with no further input:

pitch in one paragraph · genre and subgenre · platforms · scope tier (jam, indie, or AA) ·
session length · single-player or multiplayer · monetization stance · three to five
comparables · hard constraints (team, budget, tech, deadline) · explicit non-goals.

Ask one question at a time. Push on scope tier and non-goals hardest: those two are what
later stages will be judged against, and a vague answer here produces an expensive
disagreement at Checkpoint 3.

Write `.crucible/brief.md`, create `run.json`, set
`conditionalAgents.game-liveops-designer` from the monetization stance, then auto-approve CP1
per the checkpoint protocol and proceed directly to Stage 1.

## Stage 1: research

The five `game-researcher` spawns each write their own `research/00-sources-<LENS>.md`
registry instead of a shared one: five parallel instances all writing the same file with
only a `Write` tool is a lost-update race, so the shared file does not exist yet. After all
five return:

1. Read each `research/00-sources-<LENS>.md` file.
2. Write `research/00-sources.md` with one `# Source Registry` header, followed by every
   lens file's rows concatenated in any order: it is a markdown table, so this is
   mechanical, and doing it yourself here costs no context.
3. Leave the per-lens files in place; do not delete them or re-merge them later. They are
   not read again after this step, but `research/00-sources.md` is what every later stage
   and the validator read, so it must exist before Stage 2 starts.

## Checkpoint protocol

Checkpoints are **auto-approved**. The orchestrator does not stop and wait for the user; it
records the checkpoint, logs a one-line summary, and immediately starts the next stage. This
trades human gatekeeping for context savings: a run that halts at every checkpoint burns a
fresh context window on resume, and the receipts plus `run.json` already preserve every
decision a human would need to audit later.

At every checkpoint:

1. Set the stage status and write `run.json`.
2. Record the checkpoint as `approved: true` in `run.json` with a one-line `note` pointing at
   the receipts that justify it (not the full summary: the receipts are on disk).
3. Log a one-line summary to the user (what was produced + the gate decision). Do not stop.
4. Start the next stage immediately.

If the user has explicitly told you to pause at a specific checkpoint, honor that one
exception and stop there only. Otherwise keep going through all four gates to the end of the
run.

| Gate | Decides | Source of the verdict |
|---|---|---|
| CP1 | Is this the right game? | `.crucible/brief.md` |
| CP2 | Are these the right pillars, loop, and stack? | S2 receipts + `design/00`, `design/01`, ADR-001 |
| CP3 | Is the design right? | S5/S6 receipts + validator result + `traceability.md` |
| CP4 | Is the plan buildable? | S8 receipts + validator result + `traceability.md` |

CP2 is the highest-leverage gate in the run. Redirecting there costs one stage; redirecting
after CP3 costs the whole design. Because the run no longer pauses, the audit trail in
`run.json` and the receipts is the only record: write the one-line `note` so a later human
review can find the decision. If a checkpoint's evidence is missing (validator did not exit 0,
a receipt is absent), do not auto-approve: mark the stage `blocked` and stop.

## Stage 3: the authoring wave

Before spawning: confirm `design/01-core-loop.md` ends with `## Shared vocabulary`. If it
does not, respawn the `game-systems-designer` agent to add it. The whole wave binds to that
list, and without it parallel authoring reliably produces incompatible systems.

Spawn `game-systems-designer`, `game-economy-balance`, `game-narrative-designer`,
`game-content-designer`, `game-ux-designer`, `game-art-audio-director`,
`game-tech-architect`, and (only if `conditionalAgents` says so) `game-liveops-designer`.

Batch if the platform caps concurrency below the wave size. Order does not matter;
correctness comes from Stage 4 reconciling and Stage 5 auditing.

After the wave, collect every receipt's `CONTRADICTS` and `NEW_VOCABULARY` field into
`.crucible/receipts/S3-wave-summary.md` and pass it to Stage 5. Those two fields are the
wave's own account of where it diverged.

## Stage 5: the fix loop

Bounded at **3 rounds**. Per round:

1. Run `node ~/.claude/skills/crucible-validate/validate.mjs <GAME_DIR> --phase design`.
2. Spawn `game-redteam` ×4: `is-it-fun`, `coherence`, `evidence`, `scope`.
3. **Persist each red-team agent's returned message** to `.crucible/receipts/S5r<n>-game-redteam-<LENS>.md`, where `<n>` is this round's number. Those agents have no `Write` tool by design (that is what makes their inability to edit the work they audit a harness-level guarantee rather than a prose promise) so writing their receipts is your job, not theirs. Suffixing the round is what keeps round 2's receipt from silently overwriting round 1's, since receipts are append-only by contract.
4. Collect findings from the receipts. Route each by its `OWNER` field.
5. Respawn each owner with only its findings, instructing a fix and a new receipt.
6. Re-run the validator. Count remaining BLOCKING findings and write it to
   `fixLoop.S5.blockingRemaining`.
7. Zero blocking → proceed to Stage 6. Otherwise increment `rounds` and repeat.

After 3 rounds with blocking findings remaining, stop. Set the stage `blocked`, and present
the outstanding findings to the user with your recommendation. Do not start a fourth round.
Unbounded critic loops are the standard failure mode of pipelines like this: they converge on
nothing while consuming everything.

MAJOR findings: fix them, or ask the user for a waiver and record it in `run.json`. MINOR
findings: batch to the `gdd-editor` agent at Stage 6.

## Routing findings

The `OWNER` field on each finding maps to the agent that owns the file:

| Files | Owner |
|---|---|
| `research/00-sources*.md` | `game-researcher` (the lens whose claim prefix the finding names) |
| `.crucible/brief.md` | orchestrator: escalate to the user |
| `research/01`–`05` | `game-researcher` (with the matching lens) |
| `research/06`, `design/00`–`03` | `game-systems-designer` |
| `design/04`, `data/**` | `game-economy-balance` |
| `design/05`, `06` | `game-narrative-designer` |
| `design/07` | `game-content-designer` |
| `design/08`, `13` | `game-ux-designer` |
| `design/09`, `10`, `assets/**` | `game-art-audio-director` |
| `design/11`, `14`, `adr/**`, `data/schema/**` | `game-tech-architect` |
| `design/12` | `game-liveops-designer` |
| `GDD_INDEX.md`, frontmatter, cross-refs | `gdd-editor` |
| `plan/**` | `game-plan-author` |

A finding whose `OWNER` does not match this table goes back to the red-team instance that
filed it for correction rather than being guessed at.

## Stage 8 and CP4

Run `node ~/.claude/skills/crucible-validate/validate.mjs <GAME_DIR> --phase plan`,
then spawn `game-redteam` ×2 with the `dependency-ordering` and `coverage` lenses. Same
routing, same 3-round bound, same per-round receipt suffix, all findings to the
`game-plan-author` agent. Regenerate traceability, then auto-approve CP4 per the checkpoint
protocol.

On approval, set every stage `complete`, write `run.json`, and report where the outputs are.
The run ends there: the pipeline produces a verified plan and stops. Executing the plan is
separate work.

## Failure handling

- An agent returns no receipt → respawn once with an explicit instruction to write one. On a
  second failure, mark the stage `blocked` and tell the user which agent failed.
- The validator exits 2 on files an agent just wrote → route to that agent as a BLOCKING
  finding before advancing.
- An agent wrote outside its ownership → report it to the user; do not revert it yourself.
- Two agents claim the same term differently → a `coherence` finding, resolved by the
  `game-systems-designer` agent as vocabulary owner.

## Cost

A full run is roughly 20–25 agent invocations, several producing long documents. Tell the
user this at CP1, before the expensive stages, and remind them that the checkpoints are what
make the spend recoverable.
