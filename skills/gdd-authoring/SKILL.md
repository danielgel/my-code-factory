---
name: gdd-authoring
description: Use when writing or revising any design shard in a Crucible game design document. Provides the eight-point detail rubric that defines when a shard is finished, the four required headings, and per-shard templates.
---

# GDD Authoring

Read the `crucible-baseline` skill first. This skill defines what "detailed enough" means.

## The eight-point rubric

Every mechanic you describe needs all eight. A mechanic missing any of them is not
finished, regardless of word count. Length is not detail: a shard can run three thousand
words and still fail this rubric.

1. **Inputs, outputs, state.** What the mechanic reads, what it mutates, what persists
   across a session, and what resets. Be explicit about the difference between run state
   and save state.
2. **Edge and failure cases.** Behaviour at zero, at cap, on disconnect, on death
   mid-action, on invalid input, on simultaneous triggers, and on the interaction with
   every other mechanic that touches the same state. This is where designs actually break.
3. **Numbers with derivation.** Values live in `data/`. In prose, name the knob, describe
   what it controls, give its expected direction of effect, and explain what constrains it.
   "Regen is tuned so a cautious player can act every third beat" is derivation; a bare
   number is not.
4. **A worked example.** A concrete trace, step by step, of the mechanic in play. Name a
   specific starting state and walk through to an outcome. Designs that only work in the
   abstract fail visibly here, which is why this is the highest-value item on the list.
5. **Anti-goals.** What you rejected and why. Without this, a downstream developer or
   agent reads an absence as an oversight and helpfully adds the thing you deliberately
   cut.
6. **Player-facing feedback.** What the player sees, hears, or feels that confirms the
   mechanic fired. A system specced without feedback ships invisible, and the team spends
   a milestone wondering why it feels dead.
7. **Tuning knobs.** Named, with a range and a direction of effect, so balance has
   something to turn.
8. **Open questions.** Listed explicitly. An unresolved question recorded is useful; the
   same question smoothed over in confident prose is a trap.

## Required headings

Four headings are checked mechanically. A shard without all four fails the gate:

    ## Worked example
    ## Anti-goals
    ## Tuning knobs
    ## Open questions

Items 1, 2, and 3 are judged by the `game-redteam` agent rather than checked
mechanically: they are about substance, and a heading check would only teach you to
write the heading.

## Structure of a shard

    ---
    (frontmatter, see the crucible-baseline skill)
    ---

    # <Title>

    ## Purpose
    One paragraph: what this system is for, and which pillars it serves.

    ## <Mechanic sections, one per mechanic>
    Inputs, outputs, state, edges, feedback. Reference data by anchor.

    ## Worked example
    ## Anti-goals
    ## Tuning knobs
    ## Open questions

## Writing rules

- Write for two readers at once: a human developer skimming for their piece, and an LLM
  agent loading this one shard with no other context. Both need the shard to stand alone,
  so restate the minimum context and link the rest by anchor.
- Prefer a table when comparing more than two of anything.
- One mechanic per section, with the section heading naming the mechanic exactly as the
  shared vocabulary names it.
- Never write "as discussed above" or "see the other document". Anchor it.
- If a section would be empty, say why it is empty rather than deleting the heading.

## Per-shard templates

Read `references/shard-templates.md` for the required sections of each numbered shard.
