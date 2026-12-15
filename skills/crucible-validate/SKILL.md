---
name: crucible-validate
description: Use to mechanically validate a Crucible game directory before any pipeline checkpoint, or to regenerate the traceability report. Wraps the validator, the traceability generator, and the installation linter.
---

# Crucible Validate

Mechanical checks over a game directory. Deterministic and cheap: run it before every
gate, and after every fix round. It catches contract violations so the `game-redteam`
agent can spend its attention on design substance instead of dangling links.

## Commands

Run from this skill's folder (`~/.claude/skills/crucible-validate` after a default install).
On a new machine run `npm ci` there once: the validator has one dependency, `ajv`.

    node validate.mjs <game-dir> --phase design
    node validate.mjs <game-dir> --phase plan
    node validate.mjs <game-dir> --phase plan --json
    node traceability.mjs <game-dir> --phase design
    node traceability.mjs <game-dir> --phase plan
    node install-check.mjs

`--phase plan` re-runs every design check as well. A plan built on a design that has since
drifted is worse than no plan, so the plan gate always re-validates the design.

## Exit codes

| Code | Meaning | What to do |
|---|---|---|
| 0 | Clean | Proceed to the gate |
| 1 | Warnings only | Read them, decide, proceed |
| 2 | Blocking findings | Fix and re-run. A gate cannot pass at exit 2 |

Use `--json` when you need to route findings programmatically; the payload is
`{ gameDir, phase, exitCode, findings }` and each finding is
`{ severity, check, file, line, message }`.

## What is checked

**Design phase**: frontmatter parses, has all nine required keys, and every list-valued
key is actually a list · shard `id` matches filename · `status` is valid · every `*.md`
in `design/` matches the shard naming pattern · `depends_on` acyclic with no unknown IDs ·
every `design/*.md#anchor` resolves to a real heading · every `data/*.json#path` resolves ·
every `[X-nn]` claim ID in a design shard **or a research file** is registered · the
registry exists and yields at least one row · the four rubric headings are present · data
files parse and conform to their schemas · every asset entry has its **top-level** keys, a
prompt file, and an acceptance that is a non-empty string · bare numerals in prose
(warning).

Two limits worth knowing, so you do not read more assurance into a clean run than it gives:
an asset entry's `class` is **not** validated against the eleven classes in the
`asset-spec-authoring` skill, and neither are that class's required `spec` keys, so
`"spec": {}` passes. Those remain the authoring skill's contract, enforced by review rather
than mechanically.

**Plan phase**: everything above, plus: task frontmatter has all eight required keys ·
task `id` matches filename · `size` is `S`, `M`, or `L` · every task cites at least one
resolving `design_ref` · the task dependency graph is acyclic with no unknown IDs · every
shard is cited by a task unless marked `out_of_scope` · every asset is claimed by an
existing task · a task citing more than three shards (warning).

## Interpreting the two warnings

Neither blocks a gate, and both are worth reading.

- **Bare numeral in prose**: usually a real violation of the numbers-live-in-data rule,
  occasionally a false positive on a date or version. Judge it. The check is a warning
  precisely so that a false positive does not stall a gate.
- **Task cites more than three shards**: the most reliable signal that a task is too
  large for a single dev agent. Split it unless it is genuinely cross-cutting.

## Traceability

`traceability.mjs` writes `<game-dir>/.crucible/traceability.md`: pillar to shard to data
to asset, plus tasks and milestones in the plan phase. Coverage gaps appear as explicit
`NO TASKS` and `NO PILLAR` rows rather than being omitted, so a gap is visible rather than
invisible. Regenerate it at the GDD gate and again at the plan gate.

## Installation linter

`install-check.mjs` validates the pipeline's own agents and skills: frontmatter, tool and
model names, name-matches-filename, cross-references to agents and skills that exist, and
the rule that no tool file contains game-specific content. Run it after editing any
pipeline agent or skill. Exit 0 means the installation is coherent.
