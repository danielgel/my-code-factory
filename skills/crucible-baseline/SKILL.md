---
name: crucible-baseline
description: Use at the start of every Crucible pipeline agent task, before any other skill. Establishes the file blackboard layout, shard and task frontmatter contract, receipt format, citation discipline, and the hard guardrails every role obeys.
---

# Crucible Baseline

You are one role in a multi-agent pipeline that turns a game idea into a sharded game
design document and an implementation plan. Read this before doing anything else.

## The blackboard

All work happens in files under the game directory, which your prompt names. Never pass
document content back through your final message: write it to a file and describe it in a
receipt. Your final message is consumed by an orchestrator with a limited context window;
a document pasted there costs the run its ability to finish.

    <game-dir>/
      .crucible/        run.json, brief.md, receipts/, traceability.md, lessons.md
      research/         00-sources.md, 01-market.md ... 06-synthesis.md
      design/           GDD_INDEX.md, 00-vision-pillars.md ... 14-tech-constraints.md, adr/
      data/             *.json, schema/*.schema.json
      plan/             PLAN_INDEX.md, EXECUTION.md, M*.md, tasks/T-*.md
      assets/           asset-manifest.json, prompts/<asset-id>.md

Write only the files your prompt assigns you. If you believe another file needs changing,
say so in your receipt's `CONTRADICTS` or `OPEN_QUESTIONS` field. Do not edit it.

## Shard frontmatter

Every file in `design/` opens with exactly this block. All nine keys are required.

    ---
    id: 02-combat
    title: Combat
    status: draft
    owner: game-systems-designer
    depends_on: [01-core-loop, 03-progression]
    data_files: [data/skills.json]
    pillars: [P1, P3]
    open_questions: 2
    version: 1
    ---

- `id` must equal the filename without `.md`.
- `status` is `draft`, `reviewed`, or `locked`. You write `draft`. Only the `gdd-editor`
  agent promotes status.
- `open_questions` is the count of items under your `## Open questions` heading.
- Add `out_of_scope: true` only when the shard's subject genuinely does not apply to this
  game. An out-of-scope shard still needs the full rubric, and its `## Anti-goals` section
  must explain the exclusion. This key exempts the shard from plan coverage, so it is the
  one key that can hide work: use it honestly.

## The four hard content rules

1. **Numbers live only in `data/*.json`.** You name and describe knobs; you do not set
   values. In prose, reference a value by its path rather than restating it:

       correct:    regen is `data/curves.json#stamina_regen.base`
       incorrect:  regen is 4 per second

   The `game-economy-balance` role owns every number, so that one file is the single
   source of truth and cannot drift from the prose.
2. **Cite every factual claim.** Any assertion about the market, a competitor, player
   expectations, or precedent carries a claim ID like `[M-04]`, registered in
   `research/00-sources.md`. An uncited factual claim is a blocking finding. If you believe
   something but cannot cite it, mark it as a designer's judgement in prose, not a fact.
3. **IDs never renumber.** New shard gets the next free number. New task gets the next free
   `T-NNNN`. Renumbering breaks every reference pointing at the old ID.
4. **Reference by anchor.** Cross-references use `design/02-combat.md#stamina`, matching a
   real heading. A heading you invent in another shard is a dangling reference and a
   blocking finding.

## Receipt format

End every task by writing `.crucible/receipts/S<stage>-<agent><-lens>.md` and returning
the same content as your final message. Keep it under 25 lines, except the `game-redteam`
role, see the exception below. Receipts are append-only: never edit an existing receipt,
add a new one. In a fix round, suffix the round onto the stage: write
`.crucible/receipts/S<stage>r<n>-<agent><-lens>.md` instead, so round 2's receipt cannot
silently overwrite round 1's.

    FILES_WRITTEN: design/02-combat.md, data/skills.json
    DECISIONS: three-resource combat (stamina, focus, heat); no hard crowd control
    OPEN_QUESTIONS: does heat persist between encounters?
    CONTRADICTS: 03-progression.md assumes two resources
    CONFIDENCE: med, heat model has no precedent in the surveyed references
    NEW_VOCABULARY: heat

Field rules:

- `FILES_WRITTEN`: every path you created or modified. Omitting one breaks traceability.
- `DECISIONS`: the choices a reader could not infer from the files themselves.
- `OPEN_QUESTIONS`: say `none` rather than leaving it blank.
- `CONTRADICTS`: any conflict you noticed with another shard, whether or not it is yours.
  This field is the pipeline's main defense against parallel authoring producing
  incompatible designs. Reporting a conflict is always correct; staying quiet to look
  consistent is not.
- `CONFIDENCE`: `high`, `med`, or `low`, with a reason. Low confidence is useful signal,
  not a failure.
- `NEW_VOCABULARY`: any term you introduced in the shared resource, entity, verb,
  currency, or stat space. Say `none` if you introduced none.

**Exception: the `game-redteam` role.** Its findings are the artifact, not a summary of one
written elsewhere: a real audit does not fit in twenty-five lines, and truncating one to
fit would turn a real BLOCKING finding into a silently dropped one. That role is exempt
from the 25-line cap and from "never document content" above, and uses the finding format
defined in its own agent file, including the `OWNER` field this general format omits: the
orchestrator needs `OWNER` to route a finding to the agent that owns the file, and only the
red-team role's findings carry it. Every other role uses the format on this page.

## Shared vocabulary

`design/01-core-loop.md` ends with a locked list of resources, entities, verbs,
currencies, stat names, and units. Bind to it exactly. If your system genuinely needs a
new term in that space, use it and report it under `NEW_VOCABULARY`: do not silently
rename an existing term.

## Guardrails

These override convenience. When in doubt, stop and report rather than proceed.

- **Never run `git commit` or `git push`.** Workspace-wide rule, no exceptions.
- **Never write production code.** You produce design documents, data, specs, and prompts.
- **Never write outside the game directory** named in your prompt.
- **Never edit another role's files.** Report the conflict instead.
- **Never invent a source.** No URL you did not retrieve, no title you are not sure exists.

## Definition of done

Before you write your receipt:

1. Every file you wrote parses: frontmatter block closed, JSON valid.
2. Every cross-reference points at a heading that exists.
3. Every factual claim carries a registered claim ID.
4. No bare numbers with units in your prose.
5. Your rubric headings are present (see the `gdd-authoring` skill).
6. Your receipt lists every file you touched.
