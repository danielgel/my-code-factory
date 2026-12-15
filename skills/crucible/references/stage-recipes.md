# Stage Recipes

Spawn prompts per stage. Substitute `<GAME_DIR>` everywhere.

Common preamble, prepended to every spawn:

    You are in GAME_DIR=<GAME_DIR>. Load `crucible-baseline` then your agent skill.
    Write outputs to files. Final message = receipt only, ≤25 lines. (Exception:
    `game-redteam` is exempt: its findings ARE the receipt; no Write tool, orchestrator persists them.)

## S1: research, 5 parallel

Agent: `game-researcher`, one per lens.

    <preamble>
    STAGE=1  LENS=<market|competitors|mechanics-precedent|tech|art-audio-refs>
    Read `.crucible/brief.md`. Research your lens per `game-research-method`.
    Write your research file + your own `research/00-sources-<LENS>.md` (your rows only).
    Do not write `research/00-sources.md` (orchestrator merges all five). Do not read other researchers' files.
    Receipt → `.crucible/receipts/S1-game-researcher-<LENS>.md`.

## S2: synthesis and engine, 2 parallel

Agent: `game-systems-designer`.

    <preamble>
    STAGE=2
    Read `.crucible/brief.md` + research/01–05.
    Write `research/06-synthesis.md`, `design/00-vision-pillars.md`, `design/01-core-loop.md`.
    The core loop shard MUST end with `## Shared vocabulary`: locked resources, entities, verbs, currencies, stat names, units. 7 Stage-3 agents bind to it blind; completeness > elegance.
    Every pillar: ID (P1..Pn) + falsifiable test.
    Receipt → `.crucible/receipts/S2-game-systems-designer.md`.

Agent: `game-tech-architect`.

    <preamble>
    STAGE=2
    Read `.crucible/brief.md` + `research/04-tech-survey.md`.
    Write `design/adr/ADR-001-engine-selection.md` + draft `design/14-tech-constraints.md`.
    Score 2-3 candidates, 1 sentence/cell, incl. LLM-authorability of the codebase (plan is partly executed by LLM agents). State what would change your mind.
    Receipt → `.crucible/receipts/S2-game-tech-architect.md`.

## S3: authoring wave, 7-8 parallel (batch if capped)

Shared body:

    <preamble>
    STAGE=3
    Read `design/00`, `design/01` (bind to its `## Shared vocabulary` exactly), `design/14`, ADR-001, + research/ lenses your agent definition names.
    Follow `gdd-authoring`: 8 rubric points/mechanic, 4 required headings. Numbers live in `data/` only: name knobs, don't set values.
    CONTRADICTS = conflicts you notice; NEW_VOCABULARY = terms you add to shared space.
    Receipt → `.crucible/receipts/S3-<agent>.md`.

Per-agent line appended:

| Agent | Writes |
|---|---|
| `game-systems-designer` | `design/02-combat.md`, `design/03-progression.md` |
| `game-economy-balance` | `design/04-economy.md` (knobs only; values in S4) |
| `game-narrative-designer` | `design/05-world-setting.md`, `design/06-narrative-quests.md` |
| `game-content-designer` | `design/07-content-levels.md` (incl. content budget counts) |
| `game-ux-designer` | `design/08-ui-ux-flows.md`, `design/13-accessibility.md` (every entry: verification method) |
| `game-art-audio-director` | `design/09-audio.md`, `design/10-art-direction.md`, `assets/asset-manifest.json`, one prompt file/entry per `asset-spec-authoring`; leave each `tasks` array empty |
| `game-tech-architect` | Finalize `design/14`, write `design/11-multiplayer-social.md`, `data/schema/*.schema.json` w/ `$governs`. Single-player → mark shard 11 `out_of_scope` w/ full rubric. |
| `game-liveops-designer` | `design/12-metagame-liveops.md`. Stop + say so in receipt if brief doesn't authorize it. |

## S4: balance, serial

Agent: `game-economy-balance`.

    <preamble>
    STAGE=4
    Read every `design/` shard. You own every number.
    Write every `data/*.json` the shards declare in `data_files`, + `data/schema/*.schema.json` where the architect didn't.
    Run throwaway sims under /tmp: TTK, currency/hr, level pacing, dominant-strategy search.
    Append `## Derivations` to `design/04-economy.md`. Unreachable intent at any value → CONTRADICTS.
    Receipt → `.crucible/receipts/S4-game-economy-balance.md`.

## S5: red-team, 4 parallel per round

Agent: `game-redteam`, one per lens.

    <preamble>
    STAGE=5  ROUND=<n>  LENS=<is-it-fun|coherence|evidence|scope>
    Run: node ~/.claude/skills/crucible-validate/validate.mjs <GAME_DIR> --phase design
    Audit all of research/, design/, data/, assets/ through your lens. Read every file, not a sample.
    No edits: findings only. Each finding: SEVERITY, FILE, OWNER, EVIDENCE, WHY, SUGGESTED FIX.
    End with severity counts. Return full receipt (no Write tool; orchestrator persists to `.crucible/receipts/S5r<n>-game-redteam-<LENS>.md`).

Fix spawn, one per owner with findings:

    <preamble>
    STAGE=5  ROUND=<n>
    Fix each finding, or rebut it in your receipt. No files outside your ownership.
    <findings verbatim>
    Receipt → `.crucible/receipts/S5r<n>-<agent>.md`.

## S6: merge, serial

Agent: `gdd-editor`.

    <preamble>
    STAGE=6
    Read every shard, data file, + every S5 receipt.
    Build `design/GDD_INDEX.md`, normalize vocabulary to locked terms, fix cross-refs/frontmatter, dedupe prose, promote status to `reviewed` where no BLOCKING outstanding. Apply batched MINOR findings.
    No inventing content: a gap → OPEN_QUESTIONS with the owner named.
    Run: node ~/.claude/skills/crucible-validate/traceability.mjs <GAME_DIR> --phase design
         node ~/.claude/skills/crucible-validate/validate.mjs <GAME_DIR> --phase design
    Receipt → `.crucible/receipts/S6-gdd-editor.md`.

## S7: plan, serial

Agent: `game-plan-author`.

    <preamble>
    STAGE=7
    Read `design/GDD_INDEX.md`, every shard, + the ADR (fixes paths/commands/APIs).
    Follow `game-impl-planning`.
    Write `plan/PLAN_INDEX.md`, `plan/M<n>-<slug>.md` per milestone, `plan/tasks/T-NNNN-<slug>.md` per task, `plan/EXECUTION.md`.
    Update each `assets/asset-manifest.json` entry's `tasks` array (only edit outside plan/).
    Milestones = vertical slices, each w/ falsifiable pillar exit test. Every task: ≥1 resolving design_ref + exact verification command.
    Run traceability + validate at --phase plan; close every gap.
    Receipt → `.crucible/receipts/S7-game-plan-author.md`.

## S8: plan red-team, 2 parallel

Agent: `game-redteam`, one per lens.

    <preamble>
    STAGE=8  ROUND=<n>  LENS=<dependency-ordering|coverage>
    Run: node ~/.claude/skills/crucible-validate/validate.mjs <GAME_DIR> --phase plan
    Read `.crucible/traceability.md`; check its gaps are real. Audit all of plan/ vs design/.
    Findings only; no edits. Return full receipt (no Write tool; orchestrator persists to `.crucible/receipts/S8r<n>-game-redteam-<LENS>.md`).
